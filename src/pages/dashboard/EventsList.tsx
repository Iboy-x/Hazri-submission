import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, CalendarDays } from "lucide-react";
import { getStore } from "@/data/store";
import { useAsync } from "@/hooks/useAsync";
import { useAuth } from "@/hooks/useAuth";
import type { EventStatus } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { DashboardEventCard } from "@/components/DashboardEventCard";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Filter = "All" | EventStatus;

export default function EventsList() {
  const store = getStore();
  const { organization } = useAuth();
  const orgId = organization?.id ?? "";
  const { data: events, loading } = useAsync(
    () => store.listEventsByOrg(orgId),
    [orgId]
  );
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return (events ?? []).filter((e) => {
      const matchesFilter = filter === "All" || e.status === filter;
      const q = query.trim().toLowerCase();
      const matchesQ = !q || e.name.toLowerCase().includes(q);
      return matchesFilter && matchesQ;
    });
  }, [events, filter, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Events"
        description="Create, manage and track all your events in one place."
        actions={
          <Button asChild>
            <Link to="/dashboard/events/create">
              <Plus className="h-4 w-4" />
              Create Event
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList>
            <TabsTrigger value="All">All</TabsTrigger>
            <TabsTrigger value="Published">Published</TabsTrigger>
            <TabsTrigger value="Draft">Draft</TabsTrigger>
            <TabsTrigger value="Completed">Completed</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search events"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-72 w-full rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={query || filter !== "All" ? "No matching events" : "No events yet"}
          description={
            query || filter !== "All"
              ? "Try a different filter or search term."
              : "Create your first event to start collecting registrations."
          }
          action={
            !query && filter === "All" ? (
              <Button asChild>
                <Link to="/dashboard/events/create">
                  <Plus className="h-4 w-4" />
                  Create Event
                </Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((e) => (
            <DashboardEventCard key={e.id} event={e} />
          ))}
        </div>
      )}
    </div>
  );
}
