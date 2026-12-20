import {
  NavLink,
  Outlet,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router-dom";
import { useState } from "react";
import {
  ArrowLeft,
  ExternalLink,
  Copy,
  Check,
  CalendarX,
  LayoutList,
  Users,
  ScanLine,
  BarChart3,
  Pencil,
} from "lucide-react";
import { getStore } from "@/data/store";
import { useAsync } from "@/hooks/useAsync";
import type { Event } from "@/lib/types";
import { CategoryIcon } from "@/components/CategoryIcon";
import { EventStatusBadge } from "@/components/StatusBadges";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/Loaders";
import { toast } from "@/components/ui/sonner";
import { formatDate } from "@/lib/datetime";
import { cn } from "@/lib/utils";

export interface EventContext {
  event: Event;
  reload: () => void;
}

export function useEvent() {
  return useOutletContext<EventContext>();
}

const TABS = [
  { to: "", label: "Overview", icon: LayoutList, end: true },
  { to: "participants", label: "Participants", icon: Users },
  { to: "check-in", label: "Check-In", icon: ScanLine },
  { to: "analytics", label: "Analytics", icon: BarChart3 },
  { to: "edit", label: "Edit", icon: Pencil },
];

export default function EventManageLayout() {
  const { eventId } = useParams<{ eventId: string }>();
  const store = getStore();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const { data: event, loading, reload } = useAsync(
    () => store.getEvent(eventId ?? ""),
    [eventId]
  );

  if (loading) return <PageLoader label="Loading event…" />;

  if (!event) {
    return (
      <EmptyState
        icon={CalendarX}
        title="Event not found"
        description="This event may have been deleted."
        action={
          <Button variant="outline" onClick={() => navigate("/dashboard/events")}>
            Back to events
          </Button>
        }
      />
    );
  }

  const publicUrl = `${window.location.origin}/events/${event.slug}`;
  const copyLink = async () => {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success("Public link copied");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <button
          onClick={() => navigate("/dashboard/events")}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          All events
        </button>

        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary-dark">
                <CategoryIcon category={event.category} className="h-3 w-3" />
                {event.category}
              </span>
              <EventStatusBadge status={event.status} />
            </div>
            <h1 className="mt-2 text-balance text-2xl font-bold tracking-tight">
              {event.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatDate(event.start_datetime, event.timezone)} ·{" "}
              {event.venue_name}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button variant="outline" size="sm" onClick={copyLink}>
              {copied ? (
                <Check className="h-4 w-4 text-success" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              Copy link
            </Button>
            {event.status === "Published" && (
              <Button asChild variant="outline" size="sm">
                <a href={publicUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  <span className="hidden sm:inline">View page</span>
                </a>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="no-scrollbar -mx-1 overflow-x-auto border-b border-border px-1">
        <nav className="flex min-w-max gap-1">
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )
              }
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <Outlet context={{ event, reload } satisfies EventContext} />
    </div>
  );
}
