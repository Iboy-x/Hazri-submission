import type {
  Event,
  EventStats,
  ParticipantRow,
  Registration,
  RegistrationStatus,
  ScanResult,
  Ticket,
  FormSchema,
  EventCategory,
  EventType,
  EventStatus,
} from "@/lib/types";
import { isDemoMode } from "@/lib/config";
import { DemoStore } from "./demoStore";
import { SupabaseStore } from "./supabaseStore";

// Input shape for creating / updating an event. Dates are ISO strings.
export interface EventInput {
  organization_id: string;
  organizer_label: string;
  name: string;
  description: string;
  cover_image_url: string | null;
  category: EventCategory;
  event_type: EventType;
  start_datetime: string;
  end_datetime: string;
  timezone: string;
  venue_name: string;
  venue_address: string;
  registration_start: string | null;
  registration_deadline: string | null;
  capacity: number;
  allow_waitlist: boolean;
  require_email: boolean;
  tags: string[];
  status: EventStatus;
  form_schema: FormSchema;
  created_by: string;
}

export interface RegisterInput {
  participant_name: string;
  participant_email: string;
  participant_phone: string;
  form_responses: Record<string, string | string[]>;
}

export interface OrgStats {
  totalEvents: number;
  totalRegistrations: number;
  totalCheckIns: number;
  attendanceRate: number;
}

export interface ActivityItem {
  id: string;
  type: "registration" | "check_in" | "published" | "capacity";
  message: string;
  at: string; // ISO
  eventId: string;
}

export interface RecentRegistration {
  registration: Registration;
  event: Event;
  ticket: Ticket | null;
}

/**
 * Storage-agnostic data access used by the whole app. Implemented twice:
 * DemoStore (localStorage) and SupabaseStore (real Postgres via supabase-js).
 */
export interface DataStore {
  readonly mode: "demo" | "supabase";

  // Events ------------------------------------------------------------------
  listEventsByOrg(orgId: string): Promise<Event[]>;
  getEvent(id: string): Promise<Event | null>;
  getEventBySlug(slug: string): Promise<Event | null>;
  listPublishedEvents(): Promise<Event[]>;
  createEvent(input: EventInput): Promise<Event>;
  updateEvent(id: string, patch: Partial<EventInput>): Promise<Event>;
  deleteEvent(id: string): Promise<void>;

  // Registrations -----------------------------------------------------------
  listRegistrations(eventId: string): Promise<Registration[]>;
  getRegistrationByEmail(
    eventId: string,
    email: string
  ): Promise<Registration | null>;
  register(
    eventId: string,
    input: RegisterInput
  ): Promise<{ registration: Registration; ticket: Ticket; event: Event }>;
  updateRegistrationStatus(
    registrationId: string,
    status: RegistrationStatus
  ): Promise<void>;

  // Tickets -----------------------------------------------------------------
  getTicketByToken(token: string): Promise<{
    ticket: Ticket;
    registration: Registration;
    event: Event;
    checkIn: import("@/lib/types").CheckIn | null;
  } | null>;

  // Check-in ----------------------------------------------------------------
  /** Validate a scanned token / ticket code against an event. Read-only. */
  resolveScan(eventId: string, raw: string): Promise<ScanResult>;
  /** Perform the check-in write. Safe against duplicate / simultaneous scans. */
  confirmCheckIn(
    ticketId: string,
    eventId: string,
    staffId: string,
    staffName: string
  ): Promise<ScanResult>;

  // Participant management --------------------------------------------------
  listParticipants(eventId: string): Promise<ParticipantRow[]>;

  // Stats / dashboards ------------------------------------------------------
  eventStats(eventId: string): Promise<EventStats>;
  orgStats(orgId: string): Promise<OrgStats>;
  recentRegistrations(orgId: string, limit: number): Promise<RecentRegistration[]>;
  activityFeed(orgId: string, limit: number): Promise<ActivityItem[]>;
}

// --- Adapter selection -------------------------------------------------------
// The correct adapter is chosen once at runtime based on whether Supabase
// credentials are configured. Demo seeding only runs when the DemoStore is
// first constructed.

let _store: DataStore | null = null;

export function getStore(): DataStore {
  if (_store) return _store;
  _store = isDemoMode ? new DemoStore() : new SupabaseStore();
  return _store;
}
