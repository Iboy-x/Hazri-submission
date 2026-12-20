// ---------------------------------------------------------------------------
// Domain types for Haziri. These mirror the Supabase schema in supabase/schema.sql
// and are shared across the demo (localStorage) and Supabase data adapters.
// ---------------------------------------------------------------------------

export type OrganizationType =
  | "University Society"
  | "Startup"
  | "Community"
  | "Company"
  | "Individual Organizer"
  | "Other";

export type EventCategory =
  | "Hackathon"
  | "Workshop"
  | "Conference"
  | "Seminar"
  | "Concert"
  | "Competition"
  | "Meetup"
  | "Other";

export type EventType = "Physical" | "Online" | "Hybrid";

export type EventStatus = "Draft" | "Published" | "Completed";

export type RegistrationStatus = "Registered" | "Cancelled" | "Waitlisted";

export type CheckInStatus = "Not Checked In" | "Checked In";

export type TicketStatus = "Valid" | "Cancelled";

export type MemberRole = "Owner" | "Admin" | "Staff";

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  organization_type: OrganizationType;
  logo_url: string | null;
  owner_id: string;
  created_at: string;
}

export interface OrganizationMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: MemberRole;
  created_at: string;
}

// --- Registration form schema (stored as JSONB) -----------------------------

export type FormFieldType =
  | "short_text"
  | "long_text"
  | "email"
  | "phone"
  | "dropdown"
  | "single_choice"
  | "multiple_choice"
  | "checkbox"
  | "number";

export interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  description?: string;
  required: boolean;
  options?: string[];
  /** System fields (full name / email / phone) can't be removed. */
  system?: boolean;
}

export interface FormSchema {
  fields: FormField[];
}

export interface Event {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  description: string;
  cover_image_url: string | null;
  category: EventCategory;
  event_type: EventType;
  start_datetime: string; // ISO
  end_datetime: string; // ISO
  timezone: string; // e.g. "Asia/Karachi"
  venue_name: string;
  venue_address: string;
  registration_start: string | null; // ISO
  registration_deadline: string | null; // ISO
  capacity: number;
  allow_waitlist: boolean;
  require_email: boolean;
  status: EventStatus;
  tags: string[];
  organizer_label: string; // display name of the organizer / team
  created_by: string;
  created_at: string;
  updated_at: string;
  form_schema: FormSchema;
}

export interface Registration {
  id: string;
  event_id: string;
  participant_name: string;
  participant_email: string;
  participant_phone: string;
  form_responses: Record<string, string | string[]>;
  registration_status: RegistrationStatus;
  registered_at: string; // ISO
}

export interface Ticket {
  id: string;
  registration_id: string;
  event_id: string;
  ticket_code: string; // human-readable, unique (e.g. HZR-7F3K-2A9Q)
  verification_token: string; // opaque, unpredictable
  status: TicketStatus;
  created_at: string;
}

export interface CheckIn {
  id: string;
  ticket_id: string;
  event_id: string;
  checked_in_by: string; // user id / staff label
  checked_in_by_name: string;
  checked_in_at: string; // ISO
}

// --- Composite / view models -------------------------------------------------

export interface ParticipantRow {
  registration: Registration;
  ticket: Ticket | null;
  checkIn: CheckIn | null;
}

export interface EventStats {
  registrations: number;
  checkIns: number;
  capacity: number;
  attendanceRate: number; // 0-100 (checked-in / registered)
  remaining: number; // capacity - registrations
}

export type ScanOutcome =
  | "valid"
  | "already_checked_in"
  | "invalid"
  | "wrong_event"
  | "cancelled";

export interface ScanResult {
  outcome: ScanOutcome;
  ticket?: Ticket;
  registration?: Registration;
  checkIn?: CheckIn;
  message: string;
}
