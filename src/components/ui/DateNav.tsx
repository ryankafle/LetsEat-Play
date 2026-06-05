"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { format, parseISO, addDays, subDays } from "date-fns";

interface DateNavProps {
  date: string;
  onChange: (date: string) => void;
}

export default function DateNav({ date, onChange }: DateNavProps) {
  const today = format(new Date(), "yyyy-MM-dd");
  const isToday = date === today;

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onChange(format(subDays(parseISO(date), 1), "yyyy-MM-dd"))}
        className="p-1.5 rounded-[6px] text-[#6B6560] hover:bg-[#E8E4DD] transition-colors"
      >
        <ChevronLeft size={16} />
      </button>

      <button
        onClick={() => onChange(today)}
        className="text-sm font-medium text-[#1F1D1A] min-w-[140px] text-center"
      >
        {isToday ? "Today" : format(parseISO(date), "EEE, d MMM")}
      </button>

      <button
        onClick={() => onChange(format(addDays(parseISO(date), 1), "yyyy-MM-dd"))}
        disabled={isToday}
        className="p-1.5 rounded-[6px] text-[#6B6560] hover:bg-[#E8E4DD] transition-colors disabled:opacity-30"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
