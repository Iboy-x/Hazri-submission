import { Link } from "react-router-dom";
import {
  CalendarDays,
  Users,
  CheckCircle2,
  TrendingUp,
  Plus,
  UserPlus,
  ScanLine,
  Rocket,
  ArrowRight,
  Inbox,
} from "lucide-react";
import { getStore } from "@/data/store";
import { useAsync } from "@/hooks/useAsync";
import { useAuth } from "@/hooks/useAuth";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { DashboardEventCard } from "@/components/DashboardEventCard";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RegistrationStatusBadge } from "@/components/StatusBadges";
import { formatDate, timeAgo } from "@/lib/datetime";
import { isPast } from "@/lib/datetime";

function greeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Karachi",
      hour: "numeric",
      hour12: false,
    }).format(new Date())
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const ACTIVITY_ICON = {
  registration: UserPlus,
  check_in: ScanLine,
  published: Rocket,
  capacity: Users,
} as const;

export default function Overview() {
  const store = getStore();
  const { organization, profile } = useAuth();
  const orgId = organization?.id ?? "";

  const stats = useAsync(() => store.orgStats(orgId), [orgId]);
  const events = useAsync(() => store.listEventsByOrg(orgId), [orgId]);
  const recent = useAsync(() => store.recentRegistrations(orgId, 6), [orgId]);
  const activity = useAsync(() => store.activityFeed(orgId, 7), [orgId]);

  const upcoming = (events.data ?? [])
    .filter((e) => !isPast(e.end_datetime))
    .slice(0, 3);

  const firstName = profile?.full_name?.split(" ")[0] || "there";

  return (
    <div className="space-y-8">
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        description="Here's what's happening with your events."
        actions={
          <Button asChild>
            <Link to="/dashboard/events/create">
              <Plus className="h-4 w-4" />
              Create Event
            </Link>
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total Events"
          value={stats.data?.totalEvents ?? 0}
          icon={CalendarDays}
          tone="primary"
          loading={stats.loading}
        />
        <StatCard
          label="Total Registrations"
          value={stats.data?.totalRegistrations ?? 0}
          icon={Users}
          tone="default"
          loading={stats.loading}
        />
        <StatCard
          label="Total Check-Ins"
          value={stats.data?.totalCheckIns ?? 0}
          icon={CheckCircle2}
          tone="success"
          loading={stats.loading}
        />
        <StatCard
          label="Attendance Rate"
          value={`${stats.data?.attendanceRate ?? 0}%`}
          icon={TrendingUp}
          tone="warning"
          loading={stats.loading}
          format={false}
          hint="Checked in vs registered"
        />
      </div>

      {/* Upcoming events */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Upcoming events</h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/dashboard/events">
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
        {events.loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-72 w-full rounded-xl" />
            ))}
          </div>
        ) : upcoming.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No upcoming events"
            description="Create your first event and share the registration link to get started."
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
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((e) => (
              <DashboardEventCard key={e.id} event={e} />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent registrations */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border p-5">
            <h2 className="font-semibold">Recent registrations</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard/participants">View all</Link>
            </Button>
          </div>
          {recent.loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (recent.data ?? []).length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Inbox}
                title="No registrations yet"
                description="Registrations will appear here as people sign up."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Participant</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead>Ticket ID</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(recent.data ?? []).map((r) => (
                  <TableRow key={r.registration.id}>
                    <TableCell className="font-medium">
                      {r.registration.participant_name}
                    </TableCell>
                    <TableCell className="max-w-[160px] truncate text-muted-foreground">
                      {r.event.name}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDate(r.registration.registered_at)}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {r.ticket?.ticket_code ?? "—"}
                    </TableCell>
                    <TableCell>
                      <RegistrationStatusBadge
                        status={r.registration.registration_status}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        {/* Activity feed */}
        <Card>
          <div className="border-b border-border p-5">
            <h2 className="font-semibold">Activity</h2>
          </div>
          <div className="p-5">
            {activity.loading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : (activity.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No activity yet.</p>
            ) : (
              <ul className="space-y-4">
                {(activity.data ?? []).map((a) => {
                  const Icon = ACTIVITY_ICON[a.type];
                  return (
                    <li key={a.id} className="flex gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm leading-snug text-foreground">
                          {a.message}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {timeAgo(a.at)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
