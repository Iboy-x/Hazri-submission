import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, MapPin, CalendarDays, Ticket, Users, Frown } from "lucide-react";
import { getStore } from "@/data/store";
import { useAsync } from "@/hooks/useAsync";
import type { Event, EventCategory } from "@/lib/types";
import { EventCover } from "@/components/EventCover";
import { EmptyState } from "@/components/EmptyState";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CategoryIcon } from "@/components/CategoryIcon";
import { formatDate } from "@/lib/datetime";
import { cn } from "@/lib/utils";

const CATEGORIES: (EventCategory | "All")[] = [
  "All",
  "Hackathon",
  "Workshop",
  "Conference",
  "Seminar",
  "Concert",
  "Competition",
  "Meetup",
];

export default function Explore() {
  const store = getStore();
  const { data: events, loading } = useAsync(() => store.listPublishedEvents(), []);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<EventCategory | "All">("All");

  const filtered = useMemo(() => {
    const list = events ?? [];
    return list.filter((e) => {
      const matchesCat = cat === "All" || e.category === cat;
      const q = query.trim().toLowerCase();
      const matchesQ =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.venue_name.toLowerCase().includes(q) ||
        e.organizer_label.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [events, cat, query]);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight">Explore events</h1>
        <p className="mt-2 text-muted-foreground">
          Discover hackathons, workshops, conferences and meetups happening
          across Pakistan.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search events, venues or organizers"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                cat === c
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-xl border border-border bg-card">
                <Skeleton className="h-40 w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Frown}
            title="No events found"
            description="Try a different search or category — or be the first to create one."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((e) => (
              <PublicEventCard key={e.id} event={e} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function PublicEventCard({ event }: { event: Event }) {
  return (
    <Link
      to={`/events/${event.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
    >
      <EventCover
        category={event.category}
        name={event.name}
        imageUrl={event.cover_image_url}
        className="h-40 w-full"
      />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2">
          <Badge variant="default">
            <CategoryIcon category={event.category} className="h-3 w-3" />
            {event.category}
          </Badge>
          <span className="text-xs text-muted-foreground">{event.event_type}</span>
        </div>
        <h3 className="mt-3 line-clamp-2 text-base font-semibold leading-snug text-foreground group-hover:text-primary-dark">
          {event.name}
        </h3>
        <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
          <p className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0" />
            {formatDate(event.start_datetime, event.timezone)}
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            <span className="truncate">{event.venue_name}</span>
          </p>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-sm">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Users className="h-4 w-4" />
            {event.capacity} seats
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-primary-dark">
            <Ticket className="h-4 w-4" />
            Register
          </span>
        </div>
      </div>
    </Link>
  );
}
