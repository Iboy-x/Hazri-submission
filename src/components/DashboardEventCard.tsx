import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, MapPin, Users, ArrowRight } from "lucide-react";
import type { Event } from "@/lib/types";
import { getStore } from "@/data/store";
import { EventCover } from "@/components/EventCover";
import { CategoryIcon } from "@/components/CategoryIcon";
import { EventStatusBadge } from "@/components/StatusBadges";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatTime } from "@/lib/datetime";
import { cn, pct } from "@/lib/utils";

export function DashboardEventCard({ event }: { event: Event }) {
  const store = getStore();
  const [reg, setReg] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    store.eventStats(event.id).then((s) => {
      if (active) setReg(s.registrations);
    });
    return () => {
      active = false;
    };
  }, [event.id, store]);

  const filled = reg != null ? pct(reg, event.capacity) : 0;

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className="relative">
        <EventCover
          category={event.category}
          name={event.name}
          imageUrl={event.cover_image_url}
          className="h-36 w-full"
        />
        <div className="absolute right-3 top-3">
          <EventStatusBadge status={event.status} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2">
          <Badge variant="default">
            <CategoryIcon category={event.category} className="h-3 w-3" />
            {event.category}
          </Badge>
        </div>
        <h3 className="mt-2.5 line-clamp-1 font-semibold text-foreground">
          {event.name}
        </h3>
        <div className="mt-2 space-y-1.5 text-sm text-muted-foreground">
          <p className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0" />
            {formatDate(event.start_datetime, event.timezone)} ·{" "}
            {formatTime(event.start_datetime, event.timezone)}
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            <span className="truncate">{event.venue_name}</span>
          </p>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Users className="h-4 w-4" />
              {reg ?? "—"} / {event.capacity}
            </span>
            <span className="font-medium text-foreground">{filled}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                filled >= 100 ? "bg-destructive" : "bg-primary"
              )}
              style={{ width: `${Math.min(100, filled)}%` }}
            />
          </div>
        </div>

        <Button asChild variant="outline" className="mt-4 w-full">
          <Link to={`/dashboard/events/${event.id}`}>
            View dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
