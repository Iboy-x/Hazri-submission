import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Users,
  CheckCircle2,
  TrendingUp,
  Ticket as TicketIcon,
  Download,
  BarChart3,
} from "lucide-react";
import { getStore } from "@/data/store";
import { useAsync } from "@/hooks/useAsync";
import { useEvent } from "./EventManageLayout";
import { StatCard } from "@/components/StatCard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/EmptyState";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/sonner";
import { pktDayKey, dayLabel } from "@/lib/datetime";
import { pct } from "@/lib/utils";

type Range = "7" | "14" | "30" | "all";

export default function Analytics() {
  const { event } = useEvent();
  const store = getStore();
  const { data: participants, loading } = useAsync(
    () => store.listParticipants(event.id),
    [event.id]
  );
  const [range, setRange] = useState<Range>("30");

  const metrics = useMemo(() => {
    const rows = participants ?? [];
    const registered = rows.filter(
      (r) => r.registration.registration_status === "Registered"
    );
    const checkedIn = rows.filter((r) => r.checkIn);
    const waitlisted = rows.filter(
      (r) => r.registration.registration_status === "Waitlisted"
    );
    return {
      total: rows.length,
      registered: registered.length,
      checkedIn: checkedIn.length,
      waitlisted: waitlisted.length,
      attendance: pct(checkedIn.length, registered.length),
      remaining: Math.max(0, event.capacity - registered.length),
    };
  }, [participants, event.capacity]);

  const series = useMemo(() => {
    const rows = participants ?? [];
    if (rows.length === 0) return [];
    const regByDay = new Map<string, number>();
    const ciByDay = new Map<string, number>();
    for (const r of rows) {
      const d = pktDayKey(r.registration.registered_at);
      regByDay.set(d, (regByDay.get(d) ?? 0) + 1);
      if (r.checkIn) {
        const cd = pktDayKey(r.checkIn.checked_in_at);
        ciByDay.set(cd, (ciByDay.get(cd) ?? 0) + 1);
      }
    }
    const allDays = Array.from(
      new Set([...regByDay.keys(), ...ciByDay.keys()])
    ).sort();
    let days = allDays;
    if (range !== "all") {
      const cutoff = allDays.slice(-Number(range));
      days = cutoff;
    }
    let cumulative = 0;
    // include registrations before the window in the cumulative baseline
    const windowStart = days[0];
    for (const d of allDays) {
      if (windowStart && d < windowStart) cumulative += regByDay.get(d) ?? 0;
    }
    return days.map((d) => {
      cumulative += regByDay.get(d) ?? 0;
      return {
        day: dayLabel(d),
        registrations: regByDay.get(d) ?? 0,
        cumulative,
        checkIns: ciByDay.get(d) ?? 0,
      };
    });
  }, [participants, range]);

  const donut = [
    { name: "Checked in", value: metrics.checkedIn, color: "#16A34A" },
    {
      name: "Not checked in",
      value: Math.max(0, metrics.registered - metrics.checkedIn),
      color: "#E2E8F0",
    },
  ];

  const exportAnalytics = () => {
    if (series.length === 0) {
      toast.error("No data to export yet.");
      return;
    }
    const headers = ["Day", "Registrations", "Cumulative", "Check-ins"];
    const lines = series.map((s) =>
      [s.day, s.registrations, s.cumulative, s.checkIns].join(",")
    );
    const summary = [
      "",
      "Summary",
      `Total registrations,${metrics.registered}`,
      `Total check-ins,${metrics.checkedIn}`,
      `Attendance rate,${metrics.attendance}%`,
      `Capacity,${event.capacity}`,
    ];
    const csv = [headers.join(","), ...lines, ...summary].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${event.slug}-analytics.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Analytics exported.");
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  const hasData = (participants ?? []).length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Live analytics for{" "}
          <span className="font-medium text-foreground">{event.name}</span>
        </p>
        <div className="flex items-center gap-2">
          <Select value={range} onValueChange={(v) => setRange(v as Range)}>
            <SelectTrigger className="h-9 w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="14">Last 14 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="all">All time</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="h-9" onClick={exportAnalytics}>
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Registrations" value={metrics.registered} icon={Users} tone="primary" />
        <StatCard label="Check-ins" value={metrics.checkedIn} icon={CheckCircle2} tone="success" />
        <StatCard
          label="Attendance"
          value={`${metrics.attendance}%`}
          icon={TrendingUp}
          tone="warning"
          format={false}
        />
        <StatCard label="Seats left" value={metrics.remaining} icon={TicketIcon} />
      </div>

      {!hasData ? (
        <EmptyState
          icon={BarChart3}
          title="No analytics yet"
          description="Charts will populate as registrations and check-ins come in."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Registrations over time */}
          <Card className="p-5 lg:col-span-2">
            <h2 className="font-semibold">Registrations over time</h2>
            <p className="text-sm text-muted-foreground">
              Daily sign-ups with cumulative total
            </p>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ left: -18, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="reg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 12, fill: "#64748B" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: "#64748B" }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="cumulative"
                    name="Total registered"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    fill="url(#reg)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Attendance distribution */}
          <Card className="p-5">
            <h2 className="font-semibold">Attendance</h2>
            <p className="text-sm text-muted-foreground">Checked in vs registered</p>
            <div className="relative mt-4 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donut}
                    dataKey="value"
                    innerRadius={62}
                    outerRadius={84}
                    paddingAngle={2}
                    startAngle={90}
                    endAngle={-270}
                    stroke="none"
                  >
                    {donut.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold">{metrics.attendance}%</span>
                <span className="text-xs text-muted-foreground">attendance</span>
              </div>
            </div>
            <div className="mt-2 space-y-2">
              {donut.map((d) => (
                <div key={d.name} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: d.color }}
                    />
                    {d.name}
                  </span>
                  <span className="font-medium">{d.value}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Check-ins over time */}
          <Card className="p-5 lg:col-span-3">
            <h2 className="font-semibold">Check-ins over time</h2>
            <p className="text-sm text-muted-foreground">
              Arrivals per day
            </p>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ left: -18, right: 8, top: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 12, fill: "#64748B" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: "#64748B" }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "#F1F5F9" }} />
                  <Bar dataKey="checkIns" name="Check-ins" fill="#16A34A" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

interface TooltipPayload {
  name: string;
  value: number;
  color?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm shadow-pop">
      {label && <p className="mb-1 font-medium">{label}</p>}
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-muted-foreground">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: p.color ?? "#10B981" }}
          />
          {p.name}: <span className="font-semibold text-foreground">{p.value}</span>
        </p>
      ))}
    </div>
  );
}
