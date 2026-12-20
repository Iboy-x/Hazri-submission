import type {
  CheckIn,
  Event,
  EventStats,
  ParticipantRow,
  Registration,
  RegistrationStatus,
  ScanResult,
  Ticket,
} from "@/lib/types";
import { uuid, ticketCode, verificationToken } from "@/lib/ids";
import { slugify, pct, sleep } from "@/lib/utils";
import { buildSeed } from "./seed";
import type {
  ActivityItem,
  DataStore,
  EventInput,
  OrgStats,
  RecentRegistration,
  RegisterInput,
} from "./store";

const DB_KEY = "haziri.db.v1";

interface DB {
  events: Event[];
  registrations: Registration[];
  tickets: Ticket[];
  checkIns: CheckIn[];
}

function loadDB(): DB {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DB;
      if (parsed && Array.isArray(parsed.events)) return parsed;
    }
  } catch {
    /* fall through to reseed */
  }
  const seed = buildSeed();
  const db: DB = {
    events: seed.events,
    registrations: seed.registrations,
    tickets: seed.tickets,
    checkIns: seed.checkIns,
  };
  saveDB(db);
  return db;
}

function saveDB(db: DB) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

/** Reset the demo database back to the seeded state. Exposed via Settings. */
export function resetDemoData() {
  localStorage.removeItem(DB_KEY);
}

const READ_DELAY = 120;
const WRITE_DELAY = 260;

export class DemoStore implements DataStore {
  readonly mode = "demo" as const;

  private get db(): DB {
    return loadDB();
  }

  private commit(db: DB) {
    saveDB(db);
  }

  // --- Events --------------------------------------------------------------

  async listEventsByOrg(orgId: string): Promise<Event[]> {
    await sleep(READ_DELAY);
    return this.db.events
      .filter((e) => e.organization_id === orgId)
      .sort(
        (a, b) =>
          new Date(a.start_datetime).getTime() -
          new Date(b.start_datetime).getTime()
      );
  }

  async getEvent(id: string): Promise<Event | null> {
    await sleep(READ_DELAY);
    return this.db.events.find((e) => e.id === id) ?? null;
  }

  async getEventBySlug(slug: string): Promise<Event | null> {
    await sleep(READ_DELAY);
    return this.db.events.find((e) => e.slug === slug) ?? null;
  }

  async listPublishedEvents(): Promise<Event[]> {
    await sleep(READ_DELAY);
    return this.db.events
      .filter((e) => e.status === "Published")
      .sort(
        (a, b) =>
          new Date(a.start_datetime).getTime() -
          new Date(b.start_datetime).getTime()
      );
  }

  private uniqueSlug(db: DB, base: string, ignoreId?: string): string {
    let slug = slugify(base) || "event";
    let n = 1;
    while (
      db.events.some((e) => e.slug === slug && e.id !== ignoreId)
    ) {
      n += 1;
      slug = `${slugify(base)}-${n}`;
    }
    return slug;
  }

  async createEvent(input: EventInput): Promise<Event> {
    await sleep(WRITE_DELAY);
    const db = this.db;
    const now = new Date().toISOString();
    const event: Event = {
      id: uuid(),
      organization_id: input.organization_id,
      name: input.name,
      slug: this.uniqueSlug(db, input.name),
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
      created_by: input.created_by,
      created_at: now,
      updated_at: now,
      form_schema: input.form_schema,
    };
    db.events.push(event);
    this.commit(db);
    return event;
  }

  async updateEvent(id: string, patch: Partial<EventInput>): Promise<Event> {
    await sleep(WRITE_DELAY);
    const db = this.db;
    const idx = db.events.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error("Event not found");
    const current = db.events[idx];
    const next: Event = {
      ...current,
      ...patch,
      // keep a stable slug; only regenerate if the name changed meaningfully
      slug:
        patch.name && slugify(patch.name) !== current.slug
          ? this.uniqueSlug(db, patch.name, id)
          : current.slug,
      updated_at: new Date().toISOString(),
    };
    db.events[idx] = next;
    this.commit(db);
    return next;
  }

  async deleteEvent(id: string): Promise<void> {
    await sleep(WRITE_DELAY);
    const db = this.db;
    db.events = db.events.filter((e) => e.id !== id);
    const regIds = new Set(
      db.registrations.filter((r) => r.event_id === id).map((r) => r.id)
    );
    db.registrations = db.registrations.filter((r) => r.event_id !== id);
    db.tickets = db.tickets.filter((t) => !regIds.has(t.registration_id));
    db.checkIns = db.checkIns.filter((c) => c.event_id !== id);
    this.commit(db);
  }

  // --- Registrations -------------------------------------------------------

  async listRegistrations(eventId: string): Promise<Registration[]> {
    await sleep(READ_DELAY);
    return this.db.registrations
      .filter((r) => r.event_id === eventId)
      .sort(
        (a, b) =>
          new Date(b.registered_at).getTime() -
          new Date(a.registered_at).getTime()
      );
  }

  async getRegistrationByEmail(
    eventId: string,
    e: string
  ): Promise<Registration | null> {
    await sleep(READ_DELAY);
    const email = e.trim().toLowerCase();
    return (
      this.db.registrations.find(
        (r) =>
          r.event_id === eventId &&
          r.participant_email.toLowerCase() === email &&
          r.registration_status !== "Cancelled"
      ) ?? null
    );
  }

  async register(
    eventId: string,
    input: RegisterInput
  ): Promise<{ registration: Registration; ticket: Ticket; event: Event }> {
    await sleep(WRITE_DELAY);
    const db = this.db;
    const event = db.events.find((e) => e.id === eventId);
    if (!event) throw new Error("Event not found");
    if (event.status !== "Published")
      throw new Error("This event is not open for registration.");

    const email = input.participant_email.trim().toLowerCase();
    const existing = db.registrations.find(
      (r) =>
        r.event_id === eventId &&
        r.participant_email.toLowerCase() === email &&
        r.registration_status !== "Cancelled"
    );
    if (existing) {
      throw new DuplicateRegistrationError(
        "You're already registered for this event with this email."
      );
    }

    const activeCount = db.registrations.filter(
      (r) => r.event_id === eventId && r.registration_status === "Registered"
    ).length;

    let status: RegistrationStatus = "Registered";
    if (activeCount >= event.capacity) {
      if (event.allow_waitlist) {
        status = "Waitlisted";
      } else {
        throw new EventFullError("This event is full. Registration is closed.");
      }
    }

    const now = new Date().toISOString();
    const registration: Registration = {
      id: uuid(),
      event_id: eventId,
      participant_name: input.participant_name.trim(),
      participant_email: input.participant_email.trim(),
      participant_phone: input.participant_phone.trim(),
      form_responses: input.form_responses,
      registration_status: status,
      registered_at: now,
    };
    const ticket: Ticket = {
      id: uuid(),
      registration_id: registration.id,
      event_id: eventId,
      ticket_code: this.uniqueTicketCode(db),
      verification_token: verificationToken(),
      status: "Valid",
      created_at: now,
    };
    db.registrations.push(registration);
    db.tickets.push(ticket);
    this.commit(db);
    return { registration, ticket, event };
  }

  private uniqueTicketCode(db: DB): string {
    let code = ticketCode();
    while (db.tickets.some((t) => t.ticket_code === code)) code = ticketCode();
    return code;
  }

  async updateRegistrationStatus(
    registrationId: string,
    status: RegistrationStatus
  ): Promise<void> {
    await sleep(WRITE_DELAY);
    const db = this.db;
    const reg = db.registrations.find((r) => r.id === registrationId);
    if (!reg) throw new Error("Registration not found");
    reg.registration_status = status;
    if (status === "Cancelled") {
      const ticket = db.tickets.find((t) => t.registration_id === registrationId);
      if (ticket) ticket.status = "Cancelled";
    }
    this.commit(db);
  }

  // --- Tickets -------------------------------------------------------------

  async getTicketByToken(token: string) {
    await sleep(READ_DELAY);
    const db = this.db;
    const ticket = db.tickets.find((t) => t.verification_token === token);
    if (!ticket) return null;
    const registration = db.registrations.find(
      (r) => r.id === ticket.registration_id
    );
    const event = db.events.find((e) => e.id === ticket.event_id);
    if (!registration || !event) return null;
    const checkIn = db.checkIns.find((c) => c.ticket_id === ticket.id) ?? null;
    return { ticket, registration, event, checkIn };
  }

  // --- Check-in ------------------------------------------------------------

  private findTicketByRaw(db: DB, raw: string): Ticket | undefined {
    const value = raw.trim();
    // QR payload may be a full URL (…/t/<token>) or the bare token / code.
    let token = value;
    const m = value.match(/\/(?:t|ticket)\/([A-Za-z0-9]+)/);
    if (m) token = m[1];
    const byToken = db.tickets.find((t) => t.verification_token === token);
    if (byToken) return byToken;
    const code = value.toUpperCase().replace(/\s+/g, "");
    return db.tickets.find((t) => t.ticket_code.toUpperCase() === code);
  }

  async resolveScan(eventId: string, raw: string): Promise<ScanResult> {
    await sleep(READ_DELAY);
    const db = this.db;
    const ticket = this.findTicketByRaw(db, raw);
    if (!ticket) {
      return { outcome: "invalid", message: "No matching ticket found." };
    }
    const registration = db.registrations.find(
      (r) => r.id === ticket.registration_id
    );
    if (ticket.event_id !== eventId) {
      return {
        outcome: "wrong_event",
        ticket,
        registration,
        message: "This ticket belongs to a different event.",
      };
    }
    if (ticket.status === "Cancelled" || registration?.registration_status === "Cancelled") {
      return {
        outcome: "cancelled",
        ticket,
        registration,
        message: "This registration was cancelled.",
      };
    }
    const existing = db.checkIns.find((c) => c.ticket_id === ticket.id);
    if (existing) {
      return {
        outcome: "already_checked_in",
        ticket,
        registration,
        checkIn: existing,
        message: "This ticket has already been checked in.",
      };
    }
    return {
      outcome: "valid",
      ticket,
      registration,
      message: "Valid ticket. Ready to check in.",
    };
  }

  async confirmCheckIn(
    ticketId: string,
    eventId: string,
    staffId: string,
    staffName: string
  ): Promise<ScanResult> {
    await sleep(WRITE_DELAY);
    const db = this.db;
    const ticket = db.tickets.find((t) => t.id === ticketId);
    if (!ticket) return { outcome: "invalid", message: "Ticket not found." };
    const registration = db.registrations.find(
      (r) => r.id === ticket.registration_id
    );
    if (ticket.event_id !== eventId) {
      return { outcome: "wrong_event", ticket, registration, message: "Wrong event." };
    }
    if (ticket.status === "Cancelled" || registration?.registration_status === "Cancelled") {
      return { outcome: "cancelled", ticket, registration, message: "Cancelled registration." };
    }
    // Duplicate-safe: one check-in per ticket. Mirrors the DB unique constraint.
    const existing = db.checkIns.find((c) => c.ticket_id === ticketId);
    if (existing) {
      return {
        outcome: "already_checked_in",
        ticket,
        registration,
        checkIn: existing,
        message: "Already checked in.",
      };
    }
    const checkIn: CheckIn = {
      id: uuid(),
      ticket_id: ticketId,
      event_id: eventId,
      checked_in_by: staffId,
      checked_in_by_name: staffName,
      checked_in_at: new Date().toISOString(),
    };
    db.checkIns.push(checkIn);
    this.commit(db);
    return {
      outcome: "valid",
      ticket,
      registration,
      checkIn,
      message: "Checked in successfully.",
    };
  }

  // --- Participants --------------------------------------------------------

  async listParticipants(eventId: string): Promise<ParticipantRow[]> {
    await sleep(READ_DELAY);
    const db = this.db;
    return db.registrations
      .filter((r) => r.event_id === eventId)
      .sort(
        (a, b) =>
          new Date(b.registered_at).getTime() -
          new Date(a.registered_at).getTime()
      )
      .map((registration) => {
        const ticket =
          db.tickets.find((t) => t.registration_id === registration.id) ?? null;
        const checkIn = ticket
          ? db.checkIns.find((c) => c.ticket_id === ticket.id) ?? null
          : null;
        return { registration, ticket, checkIn };
      });
  }

  // --- Stats ---------------------------------------------------------------

  async eventStats(eventId: string): Promise<EventStats> {
    await sleep(READ_DELAY);
    const db = this.db;
    const regs = db.registrations.filter(
      (r) => r.event_id === eventId && r.registration_status === "Registered"
    );
    const event = db.events.find((e) => e.id === eventId);
    const checkIns = db.checkIns.filter((c) => c.event_id === eventId).length;
    const capacity = event?.capacity ?? 0;
    return {
      registrations: regs.length,
      checkIns,
      capacity,
      attendanceRate: pct(checkIns, regs.length),
      remaining: Math.max(0, capacity - regs.length),
    };
  }

  async orgStats(orgId: string): Promise<OrgStats> {
    await sleep(READ_DELAY);
    const db = this.db;
    const events = db.events.filter((e) => e.organization_id === orgId);
    const eventIds = new Set(events.map((e) => e.id));
    const regs = db.registrations.filter(
      (r) => eventIds.has(r.event_id) && r.registration_status === "Registered"
    );
    const checkIns = db.checkIns.filter((c) => eventIds.has(c.event_id));
    // Attendance rate is measured only over events that have started.
    const startedIds = new Set(
      events
        .filter((e) => new Date(e.start_datetime).getTime() <= Date.now())
        .map((e) => e.id)
    );
    const startedRegs = regs.filter((r) => startedIds.has(r.event_id)).length;
    return {
      totalEvents: events.length,
      totalRegistrations: regs.length,
      totalCheckIns: checkIns.length,
      attendanceRate: pct(checkIns.length, startedRegs || regs.length),
    };
  }

  async recentRegistrations(
    orgId: string,
    limit: number
  ): Promise<RecentRegistration[]> {
    await sleep(READ_DELAY);
    const db = this.db;
    const events = db.events.filter((e) => e.organization_id === orgId);
    const byId = new Map(events.map((e) => [e.id, e]));
    return db.registrations
      .filter((r) => byId.has(r.event_id))
      .sort(
        (a, b) =>
          new Date(b.registered_at).getTime() -
          new Date(a.registered_at).getTime()
      )
      .slice(0, limit)
      .map((registration) => ({
        registration,
        event: byId.get(registration.event_id)!,
        ticket:
          db.tickets.find((t) => t.registration_id === registration.id) ?? null,
      }));
  }

  async activityFeed(orgId: string, limit: number): Promise<ActivityItem[]> {
    await sleep(READ_DELAY);
    const db = this.db;
    const events = db.events.filter((e) => e.organization_id === orgId);
    const byId = new Map(events.map((e) => [e.id, e]));
    const items: ActivityItem[] = [];

    for (const c of db.checkIns) {
      if (!byId.has(c.event_id)) continue;
      const ticket = db.tickets.find((t) => t.id === c.ticket_id);
      const reg = ticket
        ? db.registrations.find((r) => r.id === ticket.registration_id)
        : null;
      items.push({
        id: `ci-${c.id}`,
        type: "check_in",
        message: `${reg?.participant_name ?? "A participant"} checked in to ${
          byId.get(c.event_id)!.name
        }`,
        at: c.checked_in_at,
        eventId: c.event_id,
      });
    }
    for (const r of db.registrations) {
      if (!byId.has(r.event_id)) continue;
      items.push({
        id: `rg-${r.id}`,
        type: "registration",
        message: `${r.participant_name} registered for ${
          byId.get(r.event_id)!.name
        }`,
        at: r.registered_at,
        eventId: r.event_id,
      });
    }
    for (const e of events) {
      if (e.status === "Published") {
        items.push({
          id: `pb-${e.id}`,
          type: "published",
          message: `${e.name} was published`,
          at: e.created_at,
          eventId: e.id,
        });
      }
    }

    return items
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      .slice(0, limit);
  }
}

export class DuplicateRegistrationError extends Error {}
export class EventFullError extends Error {}
