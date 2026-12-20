import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import { DemoPill } from "@/components/DemoBadge";

const POINTS = [
  "Custom registration forms in minutes",
  "Automatic QR tickets for every attendee",
  "Fast camera check-in with duplicate protection",
  "Live attendance analytics as people arrive",
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-background">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-sidebar p-12 text-white lg:flex">
        <div className="absolute inset-0 bg-dot-emerald opacity-20" />
        <div className="relative">
          <Link to="/">
            <Logo on="dark" />
          </Link>
        </div>
        <div className="relative">
          <h2 className="max-w-md text-balance text-3xl font-bold leading-tight">
            Run your event like a product, not a spreadsheet.
          </h2>
          <ul className="mt-8 space-y-4">
            {POINTS.map((p) => (
              <li key={p} className="flex items-center gap-3 text-slate-200">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-slate-400">
          Trusted workflow for societies, hackathons & communities across
          Pakistan.
        </p>
      </div>

      {/* Form panel */}
      <div className="flex w-full flex-col items-center justify-center px-5 py-10 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <Logo />
            </Link>
            <DemoPill />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-sm">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
