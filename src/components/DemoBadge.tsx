import { useState } from "react";
import { FlaskConical, X } from "lucide-react";
import { isDemoMode } from "@/lib/config";
import { cn } from "@/lib/utils";

/** Small inline pill marking demo mode (used in the sidebar / headers). */
export function DemoPill({ className }: { className?: string }) {
  if (!isDemoMode) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-semibold text-[hsl(26_83%_30%)]",
        className
      )}
    >
      <FlaskConical className="h-3 w-3" />
      Demo
    </span>
  );
}

/** Dismissible banner explaining demo mode honestly (local storage, no backend). */
export function DemoBanner() {
  const [open, setOpen] = useState(true);
  if (!isDemoMode || !open) return null;
  return (
    <div className="flex items-start gap-3 border-b border-warning/30 bg-warning/10 px-4 py-2.5 text-sm text-[hsl(26_60%_24%)] sm:px-6">
      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="flex-1 leading-snug">
        <span className="font-semibold">Demo mode.</span> Supabase isn't
        connected, so everything you do is saved locally in this browser (not to
        a real backend). It's fully interactive — create events, register, scan
        tickets. Add Supabase keys in <code className="font-mono">.env</code> to
        go live.
      </p>
      <button
        onClick={() => setOpen(false)}
        className="rounded p-0.5 text-current/70 hover:bg-warning/20"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
