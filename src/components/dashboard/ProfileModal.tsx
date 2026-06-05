"use client";

import { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import { Loader2 } from "lucide-react";
import type { Profile } from "@/lib/types";

interface ProfileModalProps {
  open: boolean;
  profile: Profile;
  onClose: () => void;
  onSaved: () => void;
}

export default function ProfileModal({ open, profile, onClose, onSaved }: ProfileModalProps) {
  const [form, setForm] = useState({ ...profile });
  const [saving, setSaving] = useState(false);

  useEffect(() => { setForm({ ...profile }); }, [profile]);

  async function save() {
    setSaving(true);
    try {
      await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  const fields: { key: keyof Profile; label: string; step?: number }[] = [
    { key: "bodyweight_kg", label: "Bodyweight (kg)", step: 0.1 },
    { key: "calorie_target", label: "Daily calorie target (kcal)" },
    { key: "protein_target_g", label: "Protein target (g)" },
    { key: "carbs_target_g", label: "Carbs target (g)" },
    { key: "fat_target_g", label: "Fat target (g)" },
    { key: "fibre_target_g", label: "Fibre target (g)" },
  ];

  return (
    <Modal open={open} onClose={onClose} title="Profile & targets">
      <div className="space-y-4">
        {fields.map(({ key, label, step }) => (
          <div key={key}>
            <label className="label block mb-1">{label}</label>
            <input
              type="number"
              step={step ?? 1}
              className="input"
              value={(form as unknown as Record<string, number>)[key]}
              onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })}
            />
          </div>
        ))}
        <p className="text-xs text-[#6B6560]">
          Calorie burn estimates for workouts use your bodyweight. Setting accurate targets helps the progress rings on the dashboard.
        </p>
        <div className="flex gap-3 pt-1">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button onClick={save} disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2">
            {saving ? <Loader2 size={14} className="animate-spin" /> : null}
            Save
          </button>
        </div>
      </div>
    </Modal>
  );
}
