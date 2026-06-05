interface MacroBarProps {
  label: string;
  value: number;
  target: number;
  unit?: string;
  color?: string;
}

export default function MacroBar({ label, value, target, unit = "g", color = "#7C8B6F" }: MacroBarProps) {
  const pct = target > 0 ? Math.min((value / target) * 100, 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-baseline">
        <span className="text-xs font-medium text-[#6B6560]">{label}</span>
        <span className="text-xs text-[#6B6560]">
          <span className="font-medium text-[#1F1D1A]">{Math.round(value)}</span>
          {" / "}
          {target}{unit}
        </span>
      </div>
      <div className="h-1.5 bg-[#E8E4DD] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
