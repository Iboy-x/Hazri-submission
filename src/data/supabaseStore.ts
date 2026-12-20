import type {
  CheckIn,
  Event,
  EventStats,
  FormSchema,
  ParticipantRow,
  Registration,
  RegistrationStatus,
  ScanResult,
  Ticket,
} from "@/lib/types";
import { pct } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import type {
  ActivityItem,
  DataStore,
  EventInput,
  OrgStats,
  RecentRegistration,
  RegisterInput,
} from "./store";
import { DuplicateRegistrationError, EventFullError } from "./demoStore";

// ---------------------------------------------------------------------------
// Real Supabase/Postgres adapter. Write paths that must be tamper-proof
// (registration, ticket issuance, check-in) go through SECURITY DEFINER
// Postgres functions defined in supabase/schema.sql, so the anon/auth client
// never needs elevated rights and the service-role key stays server-side.
//
// NOTE: This adapter is exercised only when VITE_SUPABASE_URL +
// VITE_SUPABASE_ANON_KEY are set. Run supabase/schema.sql first.
// ---------------------------------------------------------------------------

function sb() {
  if (!supabase) throw new Error("Supabase client is not configured.");
  return supabase;
}

const EVENT_COLUMNS =
  "id, organization_id, name, slug, description, cover_image_url, category, event_type, start_datetime, end_datetime, timezone, venue_name, venue_address, registration_start, registration_deadline, capacity, allow_waitlist, require_email, status, tags, organizer_label, created_by, created_at, updated_at";

interface EventRow {
  [k: string]: unknown;
  registration_forms?: { form_schema: FormSchema }[] | { form_schema: FormSchema } | null;
}

function mapEvent(row: EventRow): Event {
  const forms = row.registration_forms;
  let form_schema: FormSchema = { fields: [] };
  if (Array.isArray(forms)) form_schema = forms[0]?.form_schema ?? { fields: [] };
  else if (forms && "form_schema" in forms) form_schema = forms.form_schema;
  return {
    id: row.id as string,
    organization_id: row.organization_id as string,
    name: row.name as string,
    slug: row.slug as string,
    description: (row.description as string) ?? "",
    cover_image_url: (row.cover_image_url as string) ?? null,
    category: row.category as Event["category"],
    event_type: row.event_type as Event["event_type"],
    start_datetime: row.start_datetime as string,
    end_datetime: row.end_datetime as string,
    timezone: (row.timezone as string) ?? "Asia/Karachi",
    venue_name: (row.venue_name as string) ?? "",
    venue_address: (row.venue_address as string) ?? "",
    registration_start: (row.registration_start as string) ?? null,
    registration_deadline: (row.registration_deadline as string) ?? null,
    capacity: (row.capacity as number) ?? 0,
    allow_waitlist: Boolean(row.allow_waitlist),
    require_email: Boolean(row.require_email),
    status: row.status as Event["status"],
    tags: (row.tags as string[]) ?? [],
    organizer_label: (row.organizer_label as string) ?? "",
    created_by: row.created_by as string,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
    form_schema,
  };
}

function mapRegistration(row: Record<string, unknown>): Registration {
  return {
    id: row.id as string,
    event_id: row.event_id as string,
    participant_name: row.participant_name as string,
    participant_email: row.participant_email as string,
    participant_phone: (row.participant_phone as string) ?? "",
    form_responses: (row.form_responses as Registration["form_responses"]) ?? {},
    registration_status: row.registration_status as RegistrationStatus,
    registered_at: row.registered_at as string,
  };
}

function mapTicket(row: Record<string, unknown>): Ticket {
  return {
    id: row.id as string,
    registration_id: row.registration_id as string,
    event_id: row.event_id as string,
    ticket_code: row.ticket_code as string,
    verification_token: row.verification_token as string,
    status: row.status as Ticket["status"],
    created_at: row.created_at as string,
  };
}

function mapCheckIn(row: Record<string, unknown>): CheckIn {
  return {
    id: row.id as string,
    ticket_id: row.ticket_id as string,
    event_id: row.event_id as string,
    checked_in_by: (row.checked_in_by as string) ?? "",
    checked_in_by_name: (row.checked_in_by_name as string) ?? "Staff",
    checked_in_at: row.checked_in_at as string,
  };
}

export class SupabaseStore implements DataStore {
  readonly mode = "supabase" as const;

  async listEventsByOrg(orgId: string): Promise<Event[]> {
    const { data, error } = await sb()
      .from("events")
      .select(`${EVENT_COLUMNS}, registration_forms(form_schema)`)
      .eq("organization_id", orgId)
      .order("start_datetime", { ascending: true });
    if (error) throw error;
    return (data ?? []).map((r) => mapEvent(r as EventRow));
  }

  async getEvent(id: string): Promise<Event | null> {
    const { data, error } = await sb()
      .from("events")
      .select(`${EVENT_COLUMNS}, registration_forms(form_schema)`)
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data ? mapEvent(data as EventRow) : null;
  }

  async getEventBySlug(slug: string): Promise<Event | null> {
    const { data, error } = await sb()
      .from("events")
      .select(`${EVENT_COLUMNS}, registration_forms(form_schema)`)
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    return data ? mapEvent(data as EventRow) : null;
  }

  async listPublishedEvents(): Promise<Event[]> {
    const { data, error } = await sb()
      .from("events")
      .select(`${EVENT_COLUMNS}, registration_forms(form_schema)`)
      .eq("status", "Published")
      .order("start_datetime", { ascending: true });
    if (error) throw error;
    return (data ?? []).map((r) => mapEvent(r as EventRow));
  }

  async createEvent(input: EventInput): Promise<Event> {
    const { data, error } = await sb()
      .rpc("create_event_with_form", {
        p_organization_id: input.organization_id,
        p_payload: {
          name: input.name,
          description: input.description,
          cover_image_url: input.cover_image_url,
          category: input.category,
          event_type: input.event_type,
          start_datetime: input.start_datetime,
          end_datetime: input.end_datetime,
          timezone: input.timezone,
          venue_name: input.venue_name,
          venue_address: input.venue_address,
          registration_start: input.registration_start,
          registration_deadline: input.registration_deadline,
          capacity: input.capacity,
          allow_waitlist: input.allow_waitlist,
          require_email: input.require_email,
          status: input.status,
          tags: input.tags,
          organizer_label: input.organizer_label,
        },
        p_form_schema: input.form_schema,
      });
    if (error) throw error;
    const id = (data as { event_id: string }).event_id;
    const event = await this.getEvent(id);
    if (!event) throw new Error("Event created but could not be loaded.");
    return event;
  }

  async updateEvent(id: string, patch: Partial<EventInput>): Promise<Event> {
    const { form_schema, ...rest } = patch;
    const { error } = await sb()
      .from("events")
      .update({ ...rest, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
    if (form_schema) {
      const { error: fErr } = await sb()
        .from("registration_forms")
        .update({ form_schema, updated_at: new Date().toISOString() })
        .eq("event_id", id);
      if (fErr) throw fErr;
    }
    const event = await this.getEvent(id);
    if (!event) throw new Error("Event not found after update.");
    return event;
  }

  async deleteEvent(id: string): Promise<void> {
    const { error } = await sb().from("events").delete().eq("id", id);
    if (error) throw error;
  }

  async listRegistrations(eventId: string): Promise<Registration[]> {
    const { data, error } = await sb()
      .from("registrations")
      .select("*")
      .eq("event_id", eventId)
      .order("registered_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapRegistration);
  }

  async getRegistrationByEmail(
    eventId: string,
    email: string
  ): Promise<Registration | null> {
    const { data, error } = await sb()
      .from("registrations")
      .select("*")
      .eq("event_id", eventId)
      .ilike("participant_email", email.trim())
      .neq("registration_status", "Cancelled")
      .maybeSingle();
    if (error) throw error;
    return data ? mapRegistration(data) : null;
  }

  async register(
    eventId: string,
    input: RegisterInput
  ): Promise<{ registration: Registration; ticket: Ticket; event: Event }> {
    const { data, error } = await sb().rpc("register_for_event", {
      p_event_id: eventId,
      p_name: input.participant_name.trim(),
      p_email: input.participant_email.trim(),
      p_phone: input.participant_phone.trim(),
      p_responses: input.form_responses,
    });
    if (error) {
      const msg = error.message || "";
      if (msg.includes("DUPLICATE_REGISTRATION"))
        throw new DuplicateRegistrationError(
          "You're already registered for this event with this email."
        );
      if (msg.includes("EVENT_FULL"))
        throw new EventFullError("This event is full. Registration is closed.");
      throw error;
    }
    const result = data as {
      registration: Record<string, unknown>;
      ticket: Record<string, unknown>;
    };
    const event = await this.getEvent(eventId);
    if (!event) throw new Error("Event not found.");
    return {
      registration: mapRegistration(result.registration),
      ticket: mapTicket(result.ticket),
      event,
    };
  }

  async updateRegistrationStatus(
    registrationId: string,
    status: RegistrationStatus
  ): Promise<void> {
    const { error } = await sb()
      .from("registrations")
      .update({ registration_status: status })
      .eq("id", registrationId);
    if (error) throw error;
  }

  async getTicketByToken(token: string) {
    // Public path: resolved via a SECURITY DEFINER RPC so tickets can't be
    // enumerated and participant data isn't exposed through blanket RLS.
    const { data, error } = await sb().rpc("get_ticket_by_token", {
      p_token: token,
    });
    if (error) throw error;
    if (!data) return null;
    const payload = data as {
      ticket: Record<string, unknown>;
      registration: Record<string, unknown>;
      event: EventRow;
      check_in: Record<string, unknown> | null;
    };
    return {
      ticket: mapTicket(payload.ticket),
      registration: mapRegistration(payload.registration),
      event: mapEvent({ ...payload.event, registration_forms: null }),
      checkIn: payload.check_in ? mapCheckIn(payload.check_in) : null,
    };
  }

  async resolveScan(eventId: string, raw: string): Promise<ScanResult> {
    const value = raw.trim();
    let token = value;
    const m = value.match(/\/(?:t|ticket)\/([A-Za-z0-9]+)/);
    if (m) token = m[1];
    const code = value.toUpperCase().replace(/\s+/g, "");

    const { data: ticketRows, error } = await sb()
      .from("tickets")
      .select("*")
      .or(`verification_token.eq.${token},ticket_code.eq.${code}`)
      .limit(1);
    if (error) throw error;
    const row = ticketRows?.[0];
    if (!row) return { outcome: "invalid", message: "No matching ticket found." };
    const ticket = mapTicket(row);

    const { data: regRow } = await sb()
      .from("registrations")
      .select("*")
      .eq("id", ticket.registration_id)
      .maybeSingle();
    const registration = regRow ? mapRegistration(regRow) : undefined;

    if (ticket.event_id !== eventId)
      return { outcome: "wrong_event", ticket, registration, message: "This ticket belongs to a different event." };
    if (ticket.status === "Cancelled" || registration?.registration_status === "Cancelled")
      return { outcome: "cancelled", ticket, registration, message: "This registration was cancelled." };

    const { data: ciRow } = await sb()
      .from("check_ins")
      .select("*")
      .eq("ticket_id", ticket.id)
      .maybeSingle();
    if (ciRow)
      return {
        outcome: "already_checked_in",
        ticket,
        registration,
        checkIn: mapCheckIn(ciRow),
        message: "This ticket has already been checked in.",
      };

    return { outcome: "valid", ticket, registration, message: "Valid ticket. Ready to check in." };
  }

  async confirmCheckIn(
    ticketId: string,
    eventId: string,
    _staffId: string,
    _staffName: string
  ): Promise<ScanResult> {
    const { data, error } = await sb().rpc("confirm_check_in", {
      p_ticket_id: ticketId,
      p_event_id: eventId,
    });
    if (error) throw error;
    const res = data as {
      outcome: ScanResult["outcome"];
      check_in?: Record<string, unknown>;
    };
    const resolved = await this.resolveScan(eventId, ticketId);
    return {
      outcome: res.outcome,
      ticket: resolved.ticket,
      registration: resolved.registration,
      checkIn: res.check_in ? mapCheckIn(res.check_in) : resolved.checkIn,
      message:
        res.outcome === "valid"
          ? "Checked in successfully."
          : res.outcome === "already_checked_in"
          ? "Already checked in."
          : "Check-in failed.",
    };
  }

  async listParticipants(eventId: string): Promise<ParticipantRow[]> {
    const [regs, { data: tickets }, { data: checkIns }] = await Promise.all([
      this.listRegistrations(eventId),
      sb().from("tickets").select("*").eq("event_id", eventId),
      sb().from("check_ins").select("*").eq("event_id", eventId),
    ]);
    const ticketByReg = new Map(
      (tickets ?? []).map((t) => [t.registration_id as string, mapTicket(t)])
    );
    const ciByTicket = new Map(
      (checkIns ?? []).map((c) => [c.ticket_id as string, mapCheckIn(c)])
    );
    return regs.map((registration) => {
      const ticket = ticketByReg.get(registration.id) ?? null;
      const checkIn = ticket ? ciByTicket.get(ticket.id) ?? null : null;
      return { registration, ticket, checkIn };
    });
  }

  async eventStats(eventId: string): Promise<EventStats> {
    const event = await this.getEvent(eventId);
    const [{ count: regCount }, { count: ciCount }] = await Promise.all([
      sb()
        .from("registrations")
        .select("*", { count: "exact", head: true })
        .eq("event_id", eventId)
        .eq("registration_status", "Registered"),
      sb()
        .from("check_ins")
        .select("*", { count: "exact", head: true })
        .eq("event_id", eventId),
    ]);
    const registrations = regCount ?? 0;
    const checkIns = ciCount ?? 0;
    const capacity = event?.capacity ?? 0;
    return {
      registrations,
      checkIns,
      capacity,
      attendanceRate: pct(checkIns, registrations),
      remaining: Math.max(0, capacity - registrations),
    };
  }

  async orgStats(orgId: string): Promise<OrgStats> {
    const events = await this.listEventsByOrg(orgId);
    const eventIds = events.map((e) => e.id);
    if (eventIds.length === 0)
      return { totalEvents: 0, totalRegistrations: 0, totalCheckIns: 0, attendanceRate: 0 };
    const [{ count: regCount }, { count: ciCount }] = await Promise.all([
      sb()
        .from("registrations")
        .select("*", { count: "exact", head: true })
        .in("event_id", eventIds)
        .eq("registration_status", "Registered"),
      sb().from("check_ins").select("*", { count: "exact", head: true }).in("event_id", eventIds),
    ]);
    const regs = regCount ?? 0;
    const checkIns = ciCount ?? 0;
    return {
      totalEvents: events.length,
      totalRegistrations: regs,
      totalCheckIns: checkIns,
      attendanceRate: pct(checkIns, regs),
    };
  }

  async recentRegistrations(orgId: string, limit: number): Promise<RecentRegistration[]> {
    const events = await this.listEventsByOrg(orgId);
    const byId = new Map(events.map((e) => [e.id, e]));
    const ids = events.map((e) => e.id);
    if (ids.length === 0) return [];
    const { data, error } = await sb()
      .from("registrations")
      .select("*")
      .in("event_id", ids)
      .order("registered_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    const regs = (data ?? []).map(mapRegistration);
    const { data: tickets } = await sb()
      .from("tickets")
      .select("*")
      .in(
        "registration_id",
        regs.map((r) => r.id)
      );
    const ticketByReg = new Map(
      (tickets ?? []).map((t) => [t.registration_id as string, mapTicket(t)])
    );
    return regs.map((registration) => ({
      registration,
      event: byId.get(registration.event_id)!,
      ticket: ticketByReg.get(registration.id) ?? null,
    }));
  }

  async activityFeed(orgId: string, limit: number): Promise<ActivityItem[]> {
    const recent = await this.recentRegistrations(orgId, limit);
    return recent.map((r) => ({
      id: `rg-${r.registration.id}`,
      type: "registration" as const,
      message: `${r.registration.participant_name} registered for ${r.event.name}`,
      at: r.registration.registered_at,
      eventId: r.event.id,
    }));
  }
}
