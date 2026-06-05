"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Utensils, Dumbbell } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Today", icon: LayoutDashboard },
  { href: "/food", label: "Food", icon: Utensils },
  { href: "/workouts", label: "Workouts", icon: Dumbbell },
];

export default function Navigation() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop side nav */}
      <nav className="hidden lg:flex fixed left-0 top-0 bottom-0 w-56 bg-white border-r border-[#E8E4DD] flex-col pt-8 px-4 z-40">
        <div className="mb-10 px-2">
          <span className="text-base font-semibold text-[#1F1D1A] tracking-tight">LetsEat</span>
        </div>
        <div className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-[8px] text-sm font-medium transition-colors ${
                  active
                    ? "bg-accent-muted text-accent-dark"
                    : "text-[#6B6560] hover:text-[#1F1D1A] hover:bg-[#F7F5F1]"
                }`}
              >
                <Icon size={16} strokeWidth={active ? 2.5 : 2} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile bottom tab bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-[#E8E4DD] z-40">
        <div className="flex">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex-1 flex flex-col items-center gap-1 py-3 text-xs font-medium transition-colors ${
                  active ? "text-accent" : "text-[#6B6560]"
                }`}
              >
                <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
