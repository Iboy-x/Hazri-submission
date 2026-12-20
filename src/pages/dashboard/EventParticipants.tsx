import { useMemo, useState } from "react";
import {
  Search,
  Download,
  Users,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Mail,
  Phone,
  Ticket as TicketIcon,
  Clock,
  UserCheck,
} from "lucide-react";
import { getStore } from "@/data/store";
import { useAsync } from "@/hooks/useAsync";
import { useAuth } from "@/hooks/useAuth";
import { useEvent } from "./EventManageLayout";
import type { ParticipantRow, RegistrationStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/EmptyState";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  RegistrationStatusBadge,
  CheckInStatusBadge,
} from "@/components/StatusBadges";
import { toast } from "@/components/ui/sonner";
import { formatDate, formatDateTime } from "@/lib/datetime";
import { initials } from "@/lib/utils";

const PAGE_SIZE = 10;

export default function EventParticipants() {
  const { event } = useEvent();
  const store = getStore();
  const { user, profile } = useAuth();
  const { data, loading, reload } = useAsync(
    () => store.listParticipants(event.id),
    [event.id]
  );

  const [query, setQuery] = useState("");
  const [regFilter, setRegFilter] = useState<RegistrationStatus | "All">("All");
  const [ciFilter, setCiFilter] = useState<"All" | "Checked In" | "Not Checked In">(
    "All"
  );
  const [sortDesc, setSortDesc] = useState(true);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<ParticipantRow | null>(null);
  const [checkingIn, setCheckingIn] = useState<string | null>(null);

  const rows = data ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter((r) => {
      const matchesQ =
        !q ||
        r.registration.participant_name.toLowerCase().includes(q) ||
        r.registration.participant_email.toLowerCase().includes(q) ||
        (r.ticket?.ticket_code.toLowerCase().includes(q) ?? false);
      const matchesReg =
        regFilter === "All" || r.registration.registration_status === regFilter;
      const isCheckedIn = Boolean(r.checkIn);
      const matchesCi =
        ciFilter === "All" ||
        (ciFilter === "Checked In" ? isCheckedIn : !isCheckedIn);
      return matchesQ && matchesReg && matchesCi;
    });
    list.sort((a, b) => {
      const diff =
        new Date(a.registration.registered_at).getTime() -
        new Date(b.registration.registered_at).getTime();
      return sortDesc ? -diff : diff;
    });
    return list;
  }, [rows, query, regFilter, ciFilter, sortDesc]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const allPageSelected =
    pageRows.length > 0 && pageRows.every((r) => selected.has(r.registration.id));

  const togglePage = () => {
    const next = new Set(selected);
    if (allPageSelected) pageRows.forEach((r) => next.delete(r.registration.id));
    else pageRows.forEach((r) => next.add(r.registration.id));
    setSelected(next);
  };

  const toggleOne = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const exportCsv = () => {
    const toExport =
      selected.size > 0
        ? filtered.filter((r) => selected.has(r.registration.id))
        : filtered;
    if (toExport.length === 0) {
      toast.error("Nothing to export.");
      return;
    }
    const headers = [
      "Name",
      "Email",
      "Phone",
      "Ticket ID",
      "Registration Status",
      "Check-In Status",
      "Registered At",
      "Checked In At",
    ];
    const lines = toExport.map((r) =>
      [
        r.registration.participant_name,
        r.registration.participant_email,
        r.registration.participant_phone,
        r.ticket?.ticket_code ?? "",
        r.registration.registration_status,
        r.checkIn ? "Checked In" : "Not Checked In",
        r.registration.registered_at,
        r.checkIn?.checked_in_at ?? "",
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${event.slug}-participants.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${toExport.length} participant(s).`);
  };

  const checkIn = async (row: ParticipantRow) => {
    if (!row.ticket) return;
    setCheckingIn(row.registration.id);
    try {
      const res = await store.confirmCheckIn(
        row.ticket.id,
        event.id,
        user?.id ?? "staff",
        profile?.full_name ?? "Staff"
      );
      if (res.outcome === "valid") {
        toast.success(`${row.registration.participant_name} checked in.`);
      } else if (res.outcome === "already_checked_in") {
        toast.info("Already checked in.");
      } else {
        toast.error(res.message);
      }
      reload();
      setDetail((d) =>
        d && d.registration.id === row.registration.id
          ? { ...d, checkIn: res.checkIn ?? d.checkIn }
          : d
      );
    } catch {
      toast.error("Check-in failed.");
    } finally {
      setCheckingIn(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative lg:w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search name, email or ticket ID"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={regFilter}
            onValueChange={(v) => {
              setRegFilter(v as RegistrationStatus | "All");
              setPage(0);
            }}
          >
            <SelectTrigger className="h-9 w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All statuses</SelectItem>
              <SelectItem value="Registered">Registered</SelectItem>
              <SelectItem value="Waitlisted">Waitlisted</SelectItem>
              <SelectItem value="Cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={ciFilter}
            onValueChange={(v) => {
              setCiFilter(v as typeof ciFilter);
              setPage(0);
            }}
          >
            <SelectTrigger className="h-9 w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All check-ins</SelectItem>
              <SelectItem value="Checked In">Checked in</SelectItem>
              <SelectItem value="Not Checked In">Not checked in</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={exportCsv} className="h-9">
            <Download className="h-4 w-4" />
            Export CSV
            {selected.size > 0 && (
              <span className="ml-1 rounded-full bg-primary/15 px-1.5 text-xs text-primary-dark">
                {selected.size}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No participants yet"
              description="Once people register, they'll show up here. Share your event link to get started."
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Search}
              title="No matches"
              description="Try adjusting your search or filters."
            />
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      checked={allPageSelected}
                      onCheckedChange={togglePage}
                      aria-label="Select page"
                    />
                  </TableHead>
                  <TableHead>Participant</TableHead>
                  <TableHead className="hidden md:table-cell">Phone</TableHead>
                  <TableHead className="hidden sm:table-cell">Ticket ID</TableHead>
                  <TableHead>
                    <button
                      className="inline-flex items-center gap-1 hover:text-foreground"
                      onClick={() => setSortDesc((d) => !d)}
                    >
                      Registered
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Check-in</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.map((r) => {
                  const checkedIn = Boolean(r.checkIn);
                  return (
                    <TableRow
                      key={r.registration.id}
                      data-state={
                        selected.has(r.registration.id) ? "selected" : undefined
                      }
                      className="cursor-pointer"
                      onClick={() => setDetail(r)}
                    >
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selected.has(r.registration.id)}
                          onCheckedChange={() => toggleOne(r.registration.id)}
                          aria-label="Select row"
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary-dark">
                            {initials(r.registration.participant_name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {r.registration.participant_name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {r.registration.participant_email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">
                        {r.registration.participant_phone}
                      </TableCell>
                      <TableCell className="hidden font-mono text-xs text-muted-foreground sm:table-cell">
                        {r.ticket?.ticket_code ?? "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(r.registration.registered_at)}
                      </TableCell>
                      <TableCell>
                        <RegistrationStatusBadge
                          status={r.registration.registration_status}
                        />
                      </TableCell>
                      <TableCell>
                        <CheckInStatusBadge
                          status={checkedIn ? "Checked In" : "Not Checked In"}
                        />
                      </TableCell>
                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {checkedIn ? (
                          <span className="inline-flex items-center gap-1 text-xs text-success">
                            <CheckCircle2 className="h-4 w-4" />
                            Done
                          </span>
                        ) : r.registration.registration_status === "Cancelled" ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            loading={checkingIn === r.registration.id}
                            onClick={() => checkIn(r)}
                          >
                            <UserCheck className="h-4 w-4" />
                            Check in
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
              <p className="text-muted-foreground">
                {filtered.length} participant{filtered.length === 1 ? "" : "s"}
                {selected.size > 0 && ` · ${selected.size} selected`}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">
                  Page {safePage + 1} of {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setPage(Math.max(0, safePage - 1))}
                  disabled={safePage === 0}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setPage(Math.min(pageCount - 1, safePage + 1))}
                  disabled={safePage >= pageCount - 1}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Detail drawer */}
      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent side="right">
          {detail && (
            <ParticipantDetail
              row={detail}
              onCheckIn={() => checkIn(detail)}
              checkingIn={checkingIn === detail.registration.id}
              formLabels={Object.fromEntries(
                event.form_schema.fields.map((f) => [f.id, f.label])
              )}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function ParticipantDetail({
  row,
  onCheckIn,
  checkingIn,
  formLabels,
}: {
  row: ParticipantRow;
  onCheckIn: () => void;
  checkingIn: boolean;
  formLabels: Record<string, string>;
}) {
  const { registration, ticket, checkIn } = row;
  const responses = Object.entries(registration.form_responses).filter(
    ([, v]) => (Array.isArray(v) ? v.length : String(v).trim())
  );
  return (
    <>
      <SheetHeader className="border-b border-border">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-base font-semibold text-primary-dark">
            {initials(registration.participant_name)}
          </span>
          <div>
            <SheetTitle>{registration.participant_name}</SheetTitle>
            <div className="mt-1 flex gap-2">
              <RegistrationStatusBadge status={registration.registration_status} />
              <CheckInStatusBadge
                status={checkIn ? "Checked In" : "Not Checked In"}
              />
            </div>
          </div>
        </div>
      </SheetHeader>

      <div className="flex-1 space-y-6 overflow-y-auto p-5">
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Contact
          </h3>
          <InfoLine icon={Mail} value={registration.participant_email} />
          <InfoLine icon={Phone} value={registration.participant_phone} />
          <InfoLine
            icon={TicketIcon}
            value={ticket?.ticket_code ?? "—"}
            mono
          />
        </section>

        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Timeline
          </h3>
          <InfoLine
            icon={Clock}
            label="Registered"
            value={formatDateTime(registration.registered_at)}
          />
          {checkIn && (
            <InfoLine
              icon={CheckCircle2}
              label="Checked in"
              value={`${formatDateTime(checkIn.checked_in_at)} · by ${
                checkIn.checked_in_by_name
              }`}
            />
          )}
        </section>

        {responses.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Form responses
            </h3>
            <dl className="space-y-3">
              {responses.map(([key, value]) => (
                <div key={key}>
                  <dt className="text-sm text-muted-foreground">
                    {formLabels[key] ?? key}
                  </dt>
                  <dd className="text-sm font-medium">
                    {Array.isArray(value) ? value.join(", ") : String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>

      <div className="border-t border-border p-5">
        {checkIn ? (
          <div className="flex items-center justify-center gap-2 rounded-lg bg-success/10 py-2.5 text-sm font-medium text-success">
            <CheckCircle2 className="h-4 w-4" />
            Checked in
          </div>
        ) : registration.registration_status === "Cancelled" ? (
          <p className="text-center text-sm text-muted-foreground">
            This registration was cancelled.
          </p>
        ) : (
          <Button className="w-full" onClick={onCheckIn} loading={checkingIn}>
            <UserCheck className="h-4 w-4" />
            Check in participant
          </Button>
        )}
      </div>
    </>
  );
}

function InfoLine({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: typeof Mail;
  label?: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        {label && <p className="text-xs text-muted-foreground">{label}</p>}
        <p className={mono ? "font-mono text-sm" : "text-sm font-medium"}>
          {value}
        </p>
      </div>
    </div>
  );
}
