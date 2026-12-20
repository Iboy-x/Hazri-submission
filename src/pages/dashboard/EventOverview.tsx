import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Users,
  CheckCircle2,
  TicketIcon,
  TrendingUp,
  ScanLine,
  BarChart3,
  Rocket,
  Trash2,
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  Globe,
} from "lucide-react";
import { getStore } from "@/data/store";
import { useAsync } from "@/hooks/useAsync";
import { useAuth } from "@/hooks/useAuth";
import { useEvent } from "./EventManageLayout";
import { StatCard } from "@/components/StatCard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/sonner";
import { formatDate, formatTime } from "@/lib/datetime";
import { pct } from "@/lib/utils";

export default function EventOverview() {
  const { event, reload } = useEvent();
  const store = getStore();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const stats = useAsync(() => store.eventStats(event.id), [event.id]);
  const [publishing, setPublishing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filled = stats.data ? pct(stats.data.registrations, event.capacity) : 0;

  const publish = async () => {
    setPublishing(true);
    try {
      await store.updateEvent(event.id, { status: "Published" });
      toast.success("Event published! It's now live and open for registration.");
      reload();
    } catch {
      toast.error("Could not publish the event.");
    } finally {
      setPublishing(false);
    }
  };

  const del = async () => {
    setDeleting(true);
    try {
      await store.deleteEvent(event.id);
      toast.success("Event deleted.");
      navigate("/dashboard/events");
    } catch {
      toast.error("Could not delete the event.");
      setDeleting(false);
    }
  };

  const greet = profile?.full_name?.split(" ")[0];

  return (
    <div className="space-y-6">
      {event.status === "Draft" && (
        <Card className="flex flex-col gap-3 border-warning/40 bg-warning/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning/20 text-[hsl(26_83%_32%)]">
              <Rocket className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold">This event is a draft</p>
              <p className="text-sm text-muted-foreground">
                Publish it to get a public link{greet ? `, ${greet}` : ""} and
                start accepting registrations.
              </p>
            </div>
          </div>
          <Button onClick={publish} loading={publishing} className="shrink-0">
            <Rocket className="h-4 w-4" />
            Publish event
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Registrations"
          value={stats.data?.registrations ?? 0}
          icon={Users}
          tone="primary"
          loading={stats.loading}
        />
        <StatCard
          label="Checked In"
          value={stats.data?.checkIns ?? 0}
          icon={CheckCircle2}
          tone="success"
          loading={stats.loading}
        />
        <StatCard
          label="Seats Left"
          value={stats.data?.remaining ?? 0}
          icon={TicketIcon}
          tone="default"
          loading={stats.loading}
        />
        <StatCard
          label="Attendance"
          value={`${stats.data?.attendanceRate ?? 0}%`}
          icon={TrendingUp}
          tone="warning"
          loading={stats.loading}
          format={false}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Capacity */}
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Capacity</h2>
              <span className="text-sm text-muted-foreground">
                {stats.data?.registrations ?? 0} / {event.capacity}
              </span>
            </div>
            <Progress value={Math.min(100, filled)} className="mt-3" />
            <p className="mt-2 text-sm text-muted-foreground">
              {filled}% full · {Math.max(0, stats.data?.remaining ?? 0)} seats
              remaining
              {event.allow_waitlist ? " · waitlist enabled" : ""}
            </p>
          </Card>

          {/* Quick actions */}
          <div className="grid gap-4 sm:grid-cols-3">
            <QuickAction
              to="check-in"
              icon={ScanLine}
              title="Check-In"
              desc="Scan tickets at the door"
            />
            <QuickAction
              to="participants"
              icon={Users}
              title="Participants"
              desc="Search & export list"
            />
            <QuickAction
              to="analytics"
              icon={BarChart3}
              title="Analytics"
              desc="Attendance over time"
            />
          </div>

          {/* Details */}
          <Card className="p-5">
            <h2 className="font-semibold">Event details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Detail icon={CalendarDays} label="Starts">
                {formatDate(event.start_datetime, event.timezone)} ·{" "}
                {formatTime(event.start_datetime, event.timezone)}
              </Detail>
              <Detail icon={Clock} label="Ends">
                {formatDate(event.end_datetime, event.timezone)} ·{" "}
                {formatTime(event.end_datetime, event.timezone)}
              </Detail>
              <Detail
                icon={event.event_type === "Online" ? Globe : MapPin}
                label="Venue"
              >
                {event.venue_name}
                {event.venue_address && (
                  <span className="block text-sm text-muted-foreground">
                    {event.venue_address}
                  </span>
                )}
              </Detail>
              <Detail icon={TicketIcon} label="Registration closes">
                {event.registration_deadline
                  ? formatDate(event.registration_deadline, event.timezone)
                  : "No deadline"}
              </Detail>
            </div>
            {event.description && (
              <>
                <h3 className="mt-5 text-sm font-semibold">Description</h3>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {event.description}
                </p>
              </>
            )}
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="font-semibold">Registration form</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {event.form_schema.fields.length} field
              {event.form_schema.fields.length === 1 ? "" : "s"} collected
            </p>
            <ul className="mt-4 space-y-2">
              {event.form_schema.fields.map((f) => (
                <li
                  key={f.id}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <span className="truncate">{f.label}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {f.required ? "Required" : "Optional"}
                  </span>
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link to="edit">Edit form & details</Link>
            </Button>
          </Card>

          <Card className="border-destructive/30 p-5">
            <h2 className="font-semibold text-destructive">Danger zone</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Deleting an event removes all its registrations, tickets and
              check-ins. This can't be undone.
            </p>
            <Button
              variant="outline"
              className="mt-4 w-full border-destructive/40 text-destructive hover:bg-destructive/10"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete event
            </Button>
          </Card>
        </div>
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this event?</DialogTitle>
            <DialogDescription>
              "{event.name}" and all of its registrations, tickets and check-ins
              will be permanently deleted. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={del} loading={deleting}>
              <Trash2 className="h-4 w-4" />
              Delete event
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function QuickAction({
  to,
  icon: Icon,
  title,
  desc,
}: {
  to: string;
  icon: typeof Users;
  title: string;
  desc: string;
}) {
  return (
    <Link
      to={to}
      className="group rounded-xl border border-border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
    >
      <div className="flex items-center justify-between">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </span>
        <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </div>
      <p className="mt-3 font-semibold">{title}</p>
      <p className="text-sm text-muted-foreground">{desc}</p>
    </Link>
  );
}

function Detail({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Users;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </p>
      <p className="mt-1 text-sm text-foreground">{children}</p>
    </div>
  );
}
