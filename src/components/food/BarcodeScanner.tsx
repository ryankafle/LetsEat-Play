"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, ScanLine, Plus, Upload } from "lucide-react";
import type { FoodSearchResult, MealType } from "@/lib/types";

interface BarcodeScannerProps {
  meal: MealType;
  date: string;
  onAdded: () => void;
}

function scaleTo(val: number | undefined, grams: number): number | undefined {
  if (val == null) return undefined;
  return Math.round((val * grams) / 100);
}

export default function BarcodeScanner({ meal, date, onAdded }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);
  const [scanning, setScanning] = useState(false);
  const [codeFound, setCodeFound] = useState("");
  const [product, setProduct] = useState<FoodSearchResult | null>(null);
  const [grams, setGrams] = useState(100);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => () => { controlsRef.current?.stop(); }, []);

  async function startCamera() {
    if (!videoRef.current) return;
    setScanning(true);
    setCodeFound("");
    setProduct(null);
    setLookupError("");
    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      const reader = new BrowserMultiFormatReader();
      const controls = await (reader as unknown as {
        decodeFromConstraints: (
          c: MediaStreamConstraints,
          v: HTMLVideoElement,
          cb: (r: { getText: () => string } | null, e: unknown) => void
        ) => Promise<{ stop: () => void }>;
      }).decodeFromConstraints(
        { video: { facingMode: "environment" } },
        videoRef.current,
        (result: { getText: () => string } | null) => {
          if (result) {
            const code = result.getText();
            controls.stop();
            controlsRef.current = null;
            setScanning(false);
            setCodeFound(code);
            lookupBarcode(code);
          }
        }
      );
      controlsRef.current = controls;
    } catch {
      setScanning(false);
      setLookupError("Camera not available — use file upload below.");
    }
  }

  function stopCamera() {
    controlsRef.current?.stop();
    controlsRef.current = null;
    setScanning(false);
  }

  async function lookupBarcode(code: string) {
    setLookupLoading(true);
    setLookupError("");
    try {
      const res = await fetch(`/api/barcode/${code}`);
      if (!res.ok) { setLookupError("Product not found in Open Food Facts."); return; }
      const data: FoodSearchResult = await res.json();
      setProduct(data);
      setGrams(data.serving_size_g ?? 100);
    } catch {
      setLookupError("Lookup failed. Try again.");
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLookupLoading(true);
    setLookupError("");
    const objectUrl = URL.createObjectURL(file);
    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      const reader = new BrowserMultiFormatReader();
      const result = await (reader as unknown as {
        decodeFromImageUrl: (url: string) => Promise<{ getText: () => string }>;
      }).decodeFromImageUrl(objectUrl);
      const code = result.getText();
      setCodeFound(code);
      await lookupBarcode(code);
    } catch {
      setLookupError("Could not read barcode from image. Try a clearer photo.");
      setLookupLoading(false);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async function logProduct() {
    if (!product) return;
    setSaving(true);
    try {
      const g = grams;
      await fetch("/api/food/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date, meal,
          food_name: product.name,
          brand: product.brand,
          quantity: g, unit: "g",
          calories: scaleTo(product.calories_per_100g, g),
          protein_g: scaleTo(product.protein_per_100g, g),
          carbs_g: scaleTo(product.carbs_per_100g, g),
          fat_g: scaleTo(product.fat_per_100g, g),
          fibre_g: scaleTo(product.fibre_per_100g, g),
          sodium_mg: scaleTo(product.sodium_per_100g, g),
          source: "openfoodfacts",
          source_id: product.id,
          is_estimate: false,
        }),
      });
      setProduct(null); setCodeFound("");
      onAdded();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {!product && (
        <>
          <div className="relative bg-black rounded-[10px] overflow-hidden" style={{ aspectRatio: "4/3" }}>
            <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
            {scanning && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="border-2 border-accent rounded-[4px] w-48 h-32" />
              </div>
            )}
            {!scanning && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                <button onClick={startCamera} className="btn-primary flex items-center gap-2">
                  <ScanLine size={16} /> Start scanning
                </button>
              </div>
            )}
          </div>
          {scanning && (
            <button onClick={stopCamera} className="btn-secondary w-full">Stop camera</button>
          )}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-[#E8E4DD]" />
            <span className="text-xs text-[#6B6560]">or upload barcode image</span>
            <div className="flex-1 h-px bg-[#E8E4DD]" />
          </div>
          <label className="btn-secondary w-full flex items-center justify-center gap-2 cursor-pointer">
            <Upload size={14} /> Upload image
            <input type="file" accept="image/*" onChange={handleFileInput} className="sr-only" />
          </label>
        </>
      )}

      {lookupLoading && (
        <div className="flex items-center justify-center gap-2 py-6 text-[#6B6560]">
          <Loader2 size={16} className="animate-spin" />
          <span className="text-sm">Looking up barcode…</span>
        </div>
      )}
      {lookupError && (
        <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-[8px] px-4 py-3">{lookupError}</p>
      )}

      {product && (
        <div className="space-y-4">
          <div className="card p-4 space-y-3">
            <div>
              <div className="text-sm font-medium text-[#1F1D1A]">{product.name}</div>
              {product.brand && <div className="text-xs text-[#6B6560]">{product.brand}</div>}
              {codeFound && <div className="text-xs text-[#6B6560] mt-1">Barcode: {codeFound}</div>}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <label className="label block mb-1">Quantity (g)</label>
                <input type="number" className="input" value={grams} min={1}
                  onChange={(e) => setGrams(Math.max(1, Number(e.target.value)))} />
              </div>
              {product.serving_size_g && (
                <button onClick={() => setGrams(product.serving_size_g!)}
                  className="btn-secondary mt-5 text-xs whitespace-nowrap">
                  1 serving ({product.serving_size_g}g)
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "kcal", val: scaleTo(product.calories_per_100g, grams) },
                { label: "Protein", val: scaleTo(product.protein_per_100g, grams) },
                { label: "Carbs", val: scaleTo(product.carbs_per_100g, grams) },
                { label: "Fat", val: scaleTo(product.fat_per_100g, grams) },
              ].map(({ label, val }) => (
                <div key={label} className="text-center bg-[#F7F5F1] rounded-[6px] py-2">
                  <div className="text-sm font-semibold text-[#1F1D1A]">{val ?? "—"}</div>
                  <div className="text-xs text-[#6B6560]">{label}</div>
                </div>
              ))}
            </div>
          </div>
          <button onClick={logProduct} disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            Add to {meal}
          </button>
          <button onClick={() => { setProduct(null); setCodeFound(""); }} className="btn-secondary w-full">Scan again</button>
        </div>
      )}
    </div>
  );
}
