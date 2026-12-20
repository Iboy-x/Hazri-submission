import { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Share2,
  Check,
  Copy,
  Ticket,
  CalendarX,
  ArrowLeft,
  Building2,
  Globe,
} from "lucide-react";
import { getStore } from "@/data/store";
import { useAsync } from "@/hooks/useAsync";
import type { Event, EventStats } from "@/lib/types";
import { EventCover } from "@/components/EventCover";
import { CategoryIcon } from "@/components/CategoryIcon";
import { PublicNav, PublicFooter } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "@/components/ui/sonner";
import {
  formatDate,
  formatTime,
  isPast,
} from "@/lib/datetime";
import { cn, pct } from "@/lib/utils";

interface RegState {
  open: boolean;
  tone: "open" | "closed" | "full" | "waitlist";
  label: string;
}

function registrationState(event: Event, stats?: EventStats): RegState {
  if (event.status !== "Published")
    return { open: false, tone: "closed", label: "Registration not open" };
  if (isPast(event.end_datetime))
    return { open: false, tone: "closed", label: "This event has ended" };
  if (event.registration_deadline && isPast(event.registration_deadline))
    return { open: false, tone: "closed", label: "Registration has closed" };
  if (stats && stats.remaining <= 0) {
    return event.allow_waitlist
      ? { open: true, tone: "waitlist", label: "Join the waitlist" }
      : { open: false, tone: "full", label: "Event is full" };
  }
  return { open: true, tone: "open", label: "Register Now" };
}

export default function EventPublic() {
  const { slug } = useParams<{ slug: string }>();
  const store = getStore();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const { data: event, loading } = useAsync(
    () => store.getEventBySlug(slug ?? ""),
    [slug]
  );
  const { data: stats } = useAsync(
    () => (event ? store.eventStats(event.id) : Promise.resolve(undefined)),
    [event?.id]
  );

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success("Event link copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link");
    }
  };

  const share = async () => {
    const data = {
      title: event?.name,
      text: `Register for ${event?.name} on Haziri`,
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch {
        /* user cancelled */
      }
    } else {
      copyLink();
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav />
      <main className="flex-1">
        {loading ? (
          <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="mt-6 h-8 w-2/3" />
            <Skeleton className="mt-3 h-4 w-1/2" />
          </div>
        ) : !event ? (
          <div className="mx-auto w-full max-w-2xl px-4 py-20">
            <EmptyState
              icon={CalendarX}
              title="Event not found"
              description="This event may have been removed or the link is incorrect."
              action={
                <Button asChild variant="outline">
                  <Link to="/explore">Browse events</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <EventDetail
            event={event}
            stats={stats}
            copied={copied}
            onCopy={copyLink}
            onShare={share}
            onRegister={() => navigate(`/events/${event.slug}/register`)}
          />
        )}
      </main>
      <PublicFooter />
    </div>
  );
}

function EventDetail({
  event,
  stats,
  copied,
  onCopy,
  onShare,
  onRegister,
}: {
  event: Event;
  stats?: EventStats;
  copied: boolean;
  onCopy: () => void;
  onShare: () => void;
  onRegister: () => void;
}) {
  const reg = registrationState(event, stats);
  const filled = stats ? pct(stats.registrations, event.capacity) : 0;

  return (
    <div>
      <div className="mx-auto w-full max-w-5xl px-4 pt-6 sm:px-6">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>
      </div>

      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
        <EventCover
          category={event.category}
          name={event.name}
          imageUrl={event.cover_image_url}
          className="h-56 w-full sm:h-72"
          rounded="rounded-2xl"
        />
      </div>

      <div className="mx-auto grid w-full max-w-5xl gap-8 px-4 pb-16 sm:px-6 lg:grid-cols-3">
        {/* Main */}
        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">
              <CategoryIcon category={event.category} className="h-3 w-3" />
              {event.category}
            </Badge>
            <Badge variant="outline">{event.event_type}</Badge>
          </div>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            {event.name}
          </h1>
          <p className="mt-2 flex items-center gap-2 text-muted-foreground">
            <Building2 className="h-4 w-4" />
            Organized by{" "}
            <span className="font-medium text-foreground">
              {event.organizer_label}
            </span>
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <InfoTile icon={CalendarDays} label="Date">
              {formatDate(event.start_datetime, event.timezone)}
            </InfoTile>
            <InfoTile icon={Clock} label="Time">
              {formatTime(event.start_datetime, event.timezone)} –{" "}
              {formatTime(event.end_datetime, event.timezone)} PKT
            </InfoTile>
            <InfoTile
              icon={event.event_type === "Online" ? Globe : MapPin}
              label="Venue"
            >
              <span className="font-medium">{event.venue_name}</span>
              {event.venue_address && (
                <span className="block text-sm text-muted-foreground">
                  {event.venue_address}
                </span>
              )}
            </InfoTile>
            <InfoTile icon={Users} label="Capacity">
              {event.capacity} participants
            </InfoTile>
          </div>

          <div className="mt-8">
            <h2 className="text-lg font-semibold">About this event</h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed text-muted-foreground">
              {event.description}
            </p>
          </div>

          {event.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {event.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar register card */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 rounded-2xl border border-border bg-card p-6 shadow-card">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold">Free</span>
              <span className="text-sm text-muted-foreground">entry</span>
            </div>

            {stats && (
              <div className="mt-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {stats.registrations} registered
                  </span>
                  <span className="font-medium">
                    {Math.max(0, stats.remaining)} seats left
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      filled >= 100 ? "bg-destructive" : "bg-primary"
                    )}
                    style={{ width: `${Math.min(100, filled)}%` }}
                  />
                </div>
              </div>
            )}

            <Button
              size="lg"
              className="mt-5 w-full"
              onClick={onRegister}
              disabled={!reg.open}
              variant={reg.tone === "waitlist" ? "secondary" : "default"}
            >
              <Ticket className="h-4 w-4" />
              {reg.label}
            </Button>

            {!reg.open && (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                Registration is currently unavailable for this event.
              </p>
            )}

            {event.registration_deadline && reg.open && (
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Registration closes{" "}
                {formatDate(event.registration_deadline, event.timezone)}
              </p>
            )}

            <div className="mt-5 flex gap-2 border-t border-border pt-5">
              <Button variant="outline" className="flex-1" onClick={onShare}>
                <Share2 className="h-4 w-4" />
                Share
              </Button>
              <Button variant="outline" className="flex-1" onClick={onCopy}>
                {copied ? (
                  <Check className="h-4 w-4 text-success" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied ? "Copied" : "Copy link"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoTile({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof MapPin;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <div className="mt-0.5 text-sm text-foreground">{children}</div>
      </div>
    </div>
  );
}
