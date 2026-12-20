import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin, Users, ScanLine, BarChart3, Plus } from "lucide-react";
import { getStore } from "@/data/store";
import { useAsync } from "@/hooks/useAsync";
import { useAuth } from "@/hooks/useAuth";
import { PageHeader } from "@/components/PageHeader";
import { EventCover } from "@/components/EventCover";
import { CategoryIcon } from "@/components/CategoryIcon";
import { EventStatusBadge } from "@/components/StatusBadges";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/datetime";

const FEATURES = {
  participants: {
    title: "Participants",
    description: "Pick an event to view and manage its participant list.",
    icon: Users,
    cta: "Manage participants",
  },
  "check-in": {
    title: "Check-In",
    description: "Pick an event to open its QR check-in scanner.",
    icon: ScanLine,
    cta: "Open scanner",
  },
  analytics: {
    title: "Analytics",
    description: "Pick an event to see its registration and attendance analytics.",
    icon: BarChart3,
    cta: "View analytics",
  },
} as const;

export default function EventHub({
  feature,
}: {
  feature: keyof typeof FEATURES;
}) {
  const store = getStore();
  const { organization } = useAuth();
  const orgId = organization?.id ?? "";
  const { data: events, loading } = useAsync(
    () => store.listEventsByOrg(orgId),
    [orgId]
  );
  const cfg = FEATURES[feature];

  return (
    <div className="space-y-6">
      <PageHeader title={cfg.title} description={cfg.description} />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : (events ?? []).length === 0 ? (
        <EmptyState
          icon={cfg.icon}
          title="No events yet"
          description="Create an event first, then come back here to manage it."
          action={
            <Button asChild>
              <Link to="/dashboard/events/create">
                <Plus className="h-4 w-4" />
                Create Event
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(events ?? []).map((e) => (
            <Link
              key={e.id}
              to={`/dashboard/events/${e.id}/${feature === "participants" ? "participants" : feature}`}
              className="group flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <EventCover
                category={e.category}
                imageUrl={e.cover_image_url}
                className="h-16 w-16 shrink-0"
                rounded="rounded-xl"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Badge variant="default">
                    <CategoryIcon category={e.category} className="h-3 w-3" />
                    {e.category}
                  </Badge>
                  <EventStatusBadge status={e.status} />
                </div>
                <p className="mt-1.5 truncate font-semibold">{e.name}</p>
                <p className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <CalendarDays className="h-3 w-3" />
                    {formatDate(e.start_datetime, e.timezone)}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {e.venue_name}
                  </span>
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
