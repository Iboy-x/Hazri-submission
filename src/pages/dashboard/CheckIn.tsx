import { useRef, useState } from "react";
import {
  ScanLine,
  Play,
  Square,
  Keyboard,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Ban,
  Users,
  UserCheck,
  Percent,
} from "lucide-react";
import { getStore } from "@/data/store";
import { useAsync } from "@/hooks/useAsync";
import { useAuth } from "@/hooks/useAuth";
import { useEvent } from "./EventManageLayout";
import type { ScanOutcome, ScanResult } from "@/lib/types";
import { QrScanner } from "@/components/QrScanner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { formatDateTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";

const OUTCOME: Record<
  ScanOutcome,
  {
    title: string;
    icon: typeof CheckCircle2;
    bg: string;
    ring: string;
    text: string;
  }
> = {
  valid: {
    title: "VALID TICKET",
    icon: CheckCircle2,
    bg: "bg-success/10",
    ring: "ring-success/40",
    text: "text-success",
  },
  already_checked_in: {
    title: "ALREADY CHECKED IN",
    icon: AlertTriangle,
    bg: "bg-warning/10",
    ring: "ring-warning/40",
    text: "text-[hsl(26_83%_32%)]",
  },
  invalid: {
    title: "INVALID TICKET",
    icon: XCircle,
    bg: "bg-destructive/10",
    ring: "ring-destructive/40",
    text: "text-destructive",
  },
  wrong_event: {
    title: "WRONG EVENT",
    icon: Ban,
    bg: "bg-destructive/10",
    ring: "ring-destructive/40",
    text: "text-destructive",
  },
  cancelled: {
    title: "REGISTRATION CANCELLED",
    icon: Ban,
    bg: "bg-destructive/10",
    ring: "ring-destructive/40",
    text: "text-destructive",
  },
};

export default function CheckIn() {
  const { event } = useEvent();
  const store = getStore();
  const { user, profile } = useAuth();

  const stats = useAsync(() => store.eventStats(event.id), [event.id]);
  const [scanning, setScanning] = useState(false);
  const [manual, setManual] = useState(false);
  const [manualValue, setManualValue] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [confirming, setConfirming] = useState(false);
  const busyRef = useRef(false);

  const resolve = async (raw: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setScanning(false);
    try {
      const res = await store.resolveScan(event.id, raw);
      setResult(res);
      if (res.outcome !== "valid") {
        // Haptic-ish audio/vibration cue where supported
        navigator.vibrate?.(res.outcome === "already_checked_in" ? [40, 40] : 120);
      } else {
        navigator.vibrate?.(30);
      }
    } catch {
      toast.error("Could not read that ticket.");
    } finally {
      busyRef.current = false;
    }
  };

  const confirm = async () => {
    if (!result?.ticket) return;
    setConfirming(true);
    try {
      const res = await store.confirmCheckIn(
        result.ticket.id,
        event.id,
        user?.id ?? "staff",
        profile?.full_name ?? "Staff"
      );
      setResult(res);
      if (res.outcome === "valid") {
        toast.success(`${res.registration?.participant_name} checked in!`);
        stats.reload();
      } else if (res.outcome === "already_checked_in") {
        toast.info("Already checked in.");
        stats.reload();
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Check-in failed.");
    } finally {
      setConfirming(false);
    }
  };

  const reset = () => {
    setResult(null);
    setManualValue("");
    busyRef.current = false;
  };

  const scanAgain = () => {
    reset();
    if (!manual) setScanning(true);
  };

  const submitManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualValue.trim()) return;
    resolve(manualValue.trim());
  };

  const s = stats.data;

  return (
    <div className="space-y-6">
      {/* Live stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MiniStat icon={Users} label="Registered" value={s?.registrations ?? 0} />
        <MiniStat
          icon={UserCheck}
          label="Checked in"
          value={s?.checkIns ?? 0}
          tone="success"
        />
        <MiniStat
          icon={Users}
          label="Remaining"
          value={Math.max(0, (s?.registrations ?? 0) - (s?.checkIns ?? 0))}
        />
        <MiniStat
          icon={Percent}
          label="Attendance"
          value={`${s?.attendanceRate ?? 0}%`}
          tone="primary"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Scanner / input */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold">
              <ScanLine className="h-5 w-5 text-primary" />
              Scan tickets
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setManual((m) => !m);
                setScanning(false);
                reset();
              }}
            >
              <Keyboard className="h-4 w-4" />
              {manual ? "Use camera" : "Manual entry"}
            </Button>
          </div>

          {manual ? (
            <form onSubmit={submitManual} className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Enter the ticket ID printed on the attendee's pass.
              </p>
              <Input
                autoFocus
                value={manualValue}
                onChange={(e) => setManualValue(e.target.value)}
                placeholder="HZR-XXXX-XXXX"
                className="font-mono uppercase"
              />
              <Button type="submit" className="w-full" disabled={!manualValue.trim()}>
                <ScanLine className="h-4 w-4" />
                Verify ticket
              </Button>
            </form>
          ) : (
            <div className="space-y-3">
              {scanning ? (
                <QrScanner
                  active={scanning}
                  onScan={resolve}
                  onCameraError={() =>
                    toast.error("Camera unavailable — try manual entry.")
                  }
                />
              ) : (
                <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border bg-muted/30 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <ScanLine className="h-8 w-8" />
                  </span>
                  <div>
                    <p className="font-medium">Ready to scan</p>
                    <p className="text-sm text-muted-foreground">
                      Start the camera and point it at a ticket QR.
                    </p>
                  </div>
                </div>
              )}

              {scanning ? (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setScanning(false)}
                >
                  <Square className="h-4 w-4" />
                  Stop scanner
                </Button>
              ) : (
                <Button
                  className="w-full"
                  onClick={() => {
                    reset();
                    setScanning(true);
                  }}
                >
                  <Play className="h-4 w-4" />
                  Start scanner
                </Button>
              )}
            </div>
          )}
        </Card>

        {/* Result */}
        <Card className="flex flex-col p-5">
          <h2 className="mb-4 font-semibold">Result</h2>
          {!result ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border py-12 text-center text-muted-foreground">
              <ScanLine className="h-8 w-8 opacity-40" />
              <p className="text-sm">
                Scan a ticket to see validation here.
              </p>
            </div>
          ) : (
            <ResultPanel
              result={result}
              confirming={confirming}
              onConfirm={confirm}
              onScanAgain={scanAgain}
              timezone={event.timezone}
            />
          )}
        </Card>
      </div>
    </div>
  );
}

function ResultPanel({
  result,
  confirming,
  onConfirm,
  onScanAgain,
  timezone,
}: {
  result: ScanResult;
  confirming: boolean;
  onConfirm: () => void;
  onScanAgain: () => void;
  timezone: string;
}) {
  const cfg = OUTCOME[result.outcome];
  const Icon = cfg.icon;
  const reg = result.registration;
  // A freshly confirmed check-in returns outcome "valid" with a checkIn record.
  const justCheckedIn = result.outcome === "valid" && Boolean(result.checkIn);

  return (
    <div className="flex flex-1 flex-col">
      <div
        className={cn(
          "animate-scale-in rounded-2xl p-6 text-center ring-1",
          cfg.bg,
          cfg.ring
        )}
      >
        <div
          className={cn(
            "mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-card",
            cfg.text
          )}
        >
          <Icon className="h-9 w-9" />
        </div>
        <p className={cn("mt-4 text-xl font-bold tracking-tight", cfg.text)}>
          {justCheckedIn ? "CHECKED IN" : cfg.title}
        </p>
        {reg && (
          <div className="mt-3">
            <p className="text-lg font-semibold text-foreground">
              {reg.participant_name}
            </p>
            <p className="text-sm text-muted-foreground">
              {reg.participant_email}
            </p>
          </div>
        )}
        {result.ticket && (
          <p className="mt-2 font-mono text-sm text-muted-foreground">
            {result.ticket.ticket_code}
          </p>
        )}
        {result.outcome === "already_checked_in" && result.checkIn && (
          <p className="mt-3 text-sm font-medium text-[hsl(26_83%_32%)]">
            Checked in {formatDateTime(result.checkIn.checked_in_at, timezone)}
          </p>
        )}
        {justCheckedIn && result.checkIn && (
          <p className="mt-3 text-sm font-medium text-success">
            {formatDateTime(result.checkIn.checked_in_at, timezone)}
          </p>
        )}
        {(result.outcome === "invalid" ||
          result.outcome === "wrong_event" ||
          result.outcome === "cancelled") && (
          <p className="mt-3 text-sm text-muted-foreground">{result.message}</p>
        )}
      </div>

      <div className="mt-auto space-y-2 pt-5">
        {result.outcome === "valid" && !justCheckedIn && (
          <Button className="w-full" onClick={onConfirm} loading={confirming} size="lg">
            <CheckCircle2 className="h-5 w-5" />
            Confirm Check-In
          </Button>
        )}
        <Button variant="outline" className="w-full" onClick={onScanAgain}>
          <RotateCcw className="h-4 w-4" />
          Scan again
        </Button>
      </div>
    </div>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
  tone = "default",
}: {
  icon: typeof Users;
  label: string;
  value: number | string;
  tone?: "default" | "success" | "primary";
}) {
  const toneCls =
    tone === "success"
      ? "text-success"
      : tone === "primary"
      ? "text-primary-dark"
      : "text-foreground";
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="h-4 w-4" />
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className={cn("mt-1.5 text-2xl font-bold", toneCls)}>{value}</p>
    </Card>
  );
}
