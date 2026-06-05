"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import SearchFood from "./SearchFood";
import BarcodeScanner from "./BarcodeScanner";
import NaturalLanguageFood from "./NaturalLanguageFood";
import PhotoFood from "./PhotoFood";
import type { MealType } from "@/lib/types";
import { MEAL_LABELS } from "@/lib/utils";

interface AddFoodModalProps {
  open: boolean;
  meal: MealType;
  date: string;
  onClose: () => void;
  onAdded: () => void;
}

const TABS = [
  { key: "search", label: "Search" },
  { key: "barcode", label: "Barcode" },
  { key: "ai", label: "AI Text" },
  { key: "photo", label: "Photo" },
] as const;

type Tab = (typeof TABS)[number]["key"];

export default function AddFoodModal({ open, meal, date, onClose, onAdded }: AddFoodModalProps) {
  const [tab, setTab] = useState<Tab>("search");

  function handleAdded() {
    onAdded();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={`Add food — ${MEAL_LABELS[meal]}`} wide>
      {/* Tabs */}
      <div className="flex gap-1 mb-5 -mx-1 p-1 bg-[#F7F5F1] rounded-[8px]">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 py-1.5 text-xs font-medium rounded-[6px] transition-colors ${
              tab === key ? "bg-white text-[#1F1D1A] shadow-sm" : "text-[#6B6560] hover:text-[#1F1D1A]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "search" && <SearchFood meal={meal} date={date} onAdded={handleAdded} />}
      {tab === "barcode" && <BarcodeScanner meal={meal} date={date} onAdded={handleAdded} />}
      {tab === "ai" && <NaturalLanguageFood meal={meal} date={date} onAdded={handleAdded} />}
      {tab === "photo" && <PhotoFood meal={meal} date={date} onAdded={handleAdded} />}
    </Modal>
  );
}
