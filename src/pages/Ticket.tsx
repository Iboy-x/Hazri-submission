import { useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { QRCodeSVG, QRCodeCanvas } from "qrcode.react";
import {
  CalendarDays,
  Clock,
  MapPin,
  Download,
  Printer,
  ArrowLeft,
  CheckCircle2,
  Ticket as TicketIcon,
  CalendarX,
} from "lucide-react";
import { getStore } from "@/data/store";
import { useAsync } from "@/hooks/useAsync";
import type { CheckIn, Event, Registration, Ticket as TicketType } from "@/lib/types";
import { LogoMark } from "@/components/Logo";
import { CategoryIcon, categoryGradients } from "@/components/CategoryIcon";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/Loaders";
import { EmptyState } from "@/components/EmptyState";
import { RegistrationStatusBadge } from "@/components/StatusBadges";
import { toast } from "@/components/ui/sonner";
import { formatDate, formatTime, formatDateTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";

export default function Ticket() {
  const { token } = useParams<{ token: string }>();
  const store = getStore();
  const { data, loading } = useAsync(
    () => store.getTicketByToken(token ?? ""),
    [token]
  );

  if (loading)
    return (
      <div className="min-h-screen bg-muted/40">
        <PageLoader label="Loading your ticket…" />
      </div>
    );

  if (!data)
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
        <EmptyState
          icon={CalendarX}
          title="Ticket not found"
          description="This ticket link is invalid or the ticket has been removed."
          action={
            <Button asChild variant="outline">
              <Link to="/explore">Browse events</Link>
            </Button>
          }
        />
      </div>
    );

  return (
    <TicketView
      token={token ?? ""}
      event={data.event}
      registration={data.registration}
      ticket={data.ticket}
      checkIn={data.checkIn}
    />
  );
}

function TicketView({
  token,
  event,
  registration,
  ticket,
  checkIn,
}: {
  token: string;
  event: Event;
  registration: Registration;
  ticket: TicketType;
  checkIn: CheckIn | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const verifyUrl = `${window.location.origin}/ticket/${token}`;
  const checkedIn = Boolean(checkIn);

  const handlePrint = () => window.print();

  const handleDownload = () => {
    const qrCanvas = canvasRef.current;
    if (!qrCanvas) {
      toast.error("Couldn't prepare the download. Try Print instead.");
      return;
    }
    const W = 680;
    const H = 920;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    // Card background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    // Header strip
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, W, 120);
    ctx.fillStyle = "#10B981";
    ctx.font = "bold 34px Inter, sans-serif";
    ctx.fillText("HAZIRI", 48, 74);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 18px Inter, sans-serif";
    ctx.fillText("DIGITAL EVENT PASS", 48, 98);

    // Event name (wrapped)
    ctx.fillStyle = "#0F172A";
    ctx.font = "bold 30px Inter, sans-serif";
    wrapText(ctx, event.name, 48, 180, W - 96, 38);

    // Details
    ctx.font = "400 20px Inter, sans-serif";
    ctx.fillStyle = "#475569";
    const detailY = 260;
    ctx.fillText(`Attendee:  ${registration.participant_name}`, 48, detailY);
    ctx.fillText(`Date:  ${formatDate(event.start_datetime, event.timezone)}`, 48, detailY + 34);
    ctx.fillText(`Time:  ${formatTime(event.start_datetime, event.timezone)} PKT`, 48, detailY + 68);
    ctx.fillText(`Venue:  ${truncate(event.venue_name, 40)}`, 48, detailY + 102);

    // QR
    const qrSize = 360;
    const qrX = (W - qrSize) / 2;
    const qrY = 430;
    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

    // Ticket code
    ctx.fillStyle = "#0F172A";
    ctx.font = "bold 28px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText(ticket.ticket_code, W / 2, qrY + qrSize + 56);
    ctx.font = "400 16px Inter, sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("Present this QR code at the entrance", W / 2, qrY + qrSize + 84);
    ctx.textAlign = "left";

    const link = document.createElement("a");
    link.download = `haziri-ticket-${ticket.ticket_code}.png`;
    link.href = c.toDataURL("image/png");
    link.click();
    toast.success("Ticket downloaded");
  };

  return (
    <div className="min-h-screen bg-muted/40 py-8">
      {/* Hidden high-res canvas used only for download */}
      <div className="sr-only" aria-hidden>
        <QRCodeCanvas value={verifyUrl} size={360} level="M" ref={canvasRef} />
      </div>

      <div className="mx-auto w-full max-w-md px-4">
        <div className="no-print mb-4 flex items-center justify-between">
          <Button asChild variant="ghost" size="sm">
            <Link to={`/events/${event.slug}`}>
              <ArrowLeft className="h-4 w-4" />
              Back to event
            </Link>
          </Button>
          {registration.registration_status === "Registered" ? (
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" />
              Confirmed
            </Badge>
          ) : (
            <RegistrationStatusBadge status={registration.registration_status} />
          )}
        </div>

        {/* The pass */}
        <div className="print-area">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-pop">
            {/* Header */}
            <div
              className={cn(
                "relative bg-gradient-to-br px-6 py-5 text-white",
                categoryGradients[event.category]
              )}
            >
              <div className="absolute inset-0 bg-dot-emerald opacity-20" />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <LogoMark className="h-8 w-8 bg-white/15" />
                  <span className="text-lg font-extrabold tracking-tight">
                    Haziri
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold backdrop-blur">
                  <CategoryIcon category={event.category} className="h-3.5 w-3.5" />
                  {event.category}
                </span>
              </div>
              <h1 className="relative mt-4 text-balance text-xl font-bold leading-tight">
                {event.name}
              </h1>
              <p className="relative mt-1 text-sm text-white/80">
                {event.organizer_label}
              </p>
            </div>

            {/* Body */}
            <div className="space-y-4 p-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Attendee
                </p>
                <p className="text-lg font-semibold">
                  {registration.participant_name}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <Detail icon={CalendarDays} label="Date">
                  {formatDate(event.start_datetime, event.timezone)}
                </Detail>
                <Detail icon={Clock} label="Time">
                  {formatTime(event.start_datetime, event.timezone)} PKT
                </Detail>
                <Detail icon={MapPin} label="Venue" className="col-span-2">
                  {event.venue_name}
                </Detail>
              </div>

              {/* perforation */}
              <div className="relative my-2 flex items-center">
                <span className="absolute -left-9 h-6 w-6 rounded-full bg-muted/40" />
                <div className="flex-1 border-t-2 border-dashed border-border" />
                <span className="absolute -right-9 h-6 w-6 rounded-full bg-muted/40" />
              </div>

              {/* QR */}
              <div className="flex flex-col items-center">
                <div className="rounded-2xl border border-border bg-white p-4">
                  <QRCodeSVG
                    value={verifyUrl}
                    size={190}
                    level="M"
                    marginSize={0}
                    fgColor={checkedIn ? "#16A34A" : "#0F172A"}
                  />
                </div>
                <p className="mt-3 font-mono text-base font-bold tracking-wider">
                  {ticket.ticket_code}
                </p>
                {checkedIn ? (
                  <Badge variant="success" className="mt-2">
                    <CheckCircle2 className="h-3 w-3" />
                    Checked in · {formatDateTime(checkIn!.checked_in_at, event.timezone)}
                  </Badge>
                ) : (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <TicketIcon className="h-3.5 w-3.5" />
                    Present this QR code at the entrance
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="no-print mt-5 grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={handleDownload}>
            <Download className="h-4 w-4" />
            Download
          </Button>
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="h-4 w-4" />
            Print
          </Button>
        </div>
        <p className="no-print mt-4 text-center text-xs text-muted-foreground">
          Keep this ticket handy on your phone — you'll need the QR code to check
          in.
        </p>
      </div>
    </div>
  );
}

function Detail({
  icon: Icon,
  label,
  children,
  className,
}: {
  icon: typeof MapPin;
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </p>
      <p className="mt-0.5 font-medium text-foreground">{children}</p>
    </div>
  );
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(" ");
  let line = "";
  let cursorY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      line = word;
      cursorY += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, cursorY);
}

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}
