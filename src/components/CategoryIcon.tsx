import {
  Code2,
  PenTool,
  Presentation,
  GraduationCap,
  Music,
  Trophy,
  Users,
  CalendarDays,
  type LucideIcon,
} from "lucide-react";
import type { EventCategory } from "@/lib/types";

export const categoryIcons: Record<EventCategory, LucideIcon> = {
  Hackathon: Code2,
  Workshop: PenTool,
  Conference: Presentation,
  Seminar: GraduationCap,
  Concert: Music,
  Competition: Trophy,
  Meetup: Users,
  Other: CalendarDays,
};

export function CategoryIcon({
  category,
  className,
}: {
  category: EventCategory;
  className?: string;
}) {
  const Icon = categoryIcons[category] ?? CalendarDays;
  return <Icon className={className} />;
}

// Deterministic gradient per category — emerald-led, premium, never garish.
export const categoryGradients: Record<EventCategory, string> = {
  Hackathon: "from-emerald-500 via-teal-600 to-slate-900",
  Workshop: "from-teal-500 via-emerald-600 to-emerald-900",
  Conference: "from-emerald-600 via-green-700 to-slate-900",
  Seminar: "from-green-500 via-emerald-700 to-slate-900",
  Concert: "from-emerald-500 via-cyan-700 to-slate-900",
  Competition: "from-amber-500 via-emerald-700 to-slate-900",
  Meetup: "from-emerald-400 via-teal-600 to-slate-900",
  Other: "from-slate-600 via-emerald-800 to-slate-900",
};
