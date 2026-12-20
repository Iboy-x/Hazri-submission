import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-sidebar text-primary shadow-sm",
        className
      )}
    >
      <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
        <path
          d="M10 8v16M10 16h12M22 8v16"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    </span>
  );
}

export function Logo({
  className,
  on = "light",
}: {
  className?: string;
  on?: "light" | "dark";
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "text-[19px] font-extrabold tracking-tight",
          on === "dark" ? "text-white" : "text-foreground"
        )}
      >
        Haziri
      </span>
    </span>
  );
}
