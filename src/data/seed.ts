import type {
  CheckIn,
  Event,
  FormSchema,
  Organization,
  Profile,
  Registration,
  Ticket,
} from "@/lib/types";
import { ticketCode, verificationToken, uuid } from "@/lib/ids";

// ---------------------------------------------------------------------------
// Deterministic realistic Pakistani demo data. Generated once and persisted to
// localStorage by the DemoStore. A seeded PRNG keeps the data stable across
// reloads so screenshots and demos are reproducible.
// ---------------------------------------------------------------------------

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20260418);
const pick = <T>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const chance = (p: number) => rand() < p;

const FIRST_NAMES = [
  "Ayesha", "Hassan", "Fatima", "Ali", "Zainab", "Ahmed", "Maryam", "Usman",
  "Hira", "Bilal", "Sana", "Hamza", "Areeba", "Omar", "Noor", "Saad",
  "Iqra", "Faizan", "Mahnoor", "Taha", "Komal", "Shahzaib", "Rabia", "Daniyal",
  "Aliza", "Arsalan", "Eman", "Fahad", "Laiba", "Zohaib", "Mehwish", "Talha",
  "Amna", "Haris", "Kiran", "Salman", "Nimra", "Abdullah", "Dua", "Waleed",
  "Anusha", "Moiz", "Sidra", "Junaid", "Alishba", "Rehan", "Warda", "Zeeshan",
];

const LAST_NAMES = [
  "Khan", "Ahmed", "Malik", "Sheikh", "Butt", "Raza", "Qureshi", "Siddiqui",
  "Hussain", "Chaudhry", "Farooq", "Iqbal", "Javed", "Nawaz", "Shah", "Tariq",
  "Abbasi", "Baig", "Rizvi", "Ansari", "Memon", "Dar", "Awan", "Gondal",
];

const UNIVERSITIES = [
  "FAST-NUCES", "NED University", "IBA Karachi", "LUMS", "COMSATS",
  "UET Lahore", "GIKI", "NUST", "Habib University", "Bahria University",
];

const TSHIRT = ["S", "M", "L", "XL"];
const EXPERIENCE = ["Beginner", "Intermediate", "Advanced"];
const DESIGN_TOOLS = ["Figma", "Adobe XD", "Sketch", "Penpot"];
const INTERESTS = ["AI / ML", "Web Development", "Product", "Cybersecurity", "Startups"];
const HEARD = ["Instagram", "LinkedIn", "University Society", "Friend", "WhatsApp"];

function email(first: string, last: string, i: number): string {
  const domains = ["gmail.com", "outlook.com", "nu.edu.pk", "lums.edu.pk", "neduet.edu.pk"];
  const d = pick(domains);
  return `${first.toLowerCase()}.${last.toLowerCase()}${i % 3 === 0 ? i : ""}@${d}`;
}

function phone(): string {
  const n = Math.floor(3000000000 + rand() * 999999999)
    .toString()
    .slice(0, 9);
  return `+92 3${n.slice(0, 2)} ${n.slice(2, 9)}`;
}

const DEMO_USER_ID = "demo-user-0001";
const DEMO_ORG_ID = "demo-org-0001";

const hackathonForm: FormSchema = {
  fields: [
    { id: "name", type: "short_text", label: "Full Name", required: true, system: true },
    { id: "email", type: "email", label: "Email Address", required: true, system: true },
    { id: "phone", type: "phone", label: "Phone Number", required: true, system: true },
    { id: "f_univ", type: "dropdown", label: "University", required: true, options: UNIVERSITIES },
    { id: "f_team", type: "short_text", label: "Team Name", description: "Leave blank if joining solo", required: false },
    { id: "f_exp", type: "single_choice", label: "Coding Experience", required: true, options: EXPERIENCE },
    { id: "f_shirt", type: "dropdown", label: "T-Shirt Size", required: true, options: TSHIRT },
  ],
};

const workshopForm: FormSchema = {
  fields: [
    { id: "name", type: "short_text", label: "Full Name", required: true, system: true },
    { id: "email", type: "email", label: "Email Address", required: true, system: true },
    { id: "phone", type: "phone", label: "Phone Number", required: true, system: true },
    { id: "f_org", type: "short_text", label: "University / Organization", required: true },
    { id: "f_tool", type: "single_choice", label: "Primary Design Tool", required: true, options: DESIGN_TOOLS },
    { id: "f_portfolio", type: "short_text", label: "Portfolio / Behance URL", required: false },
  ],
};

const conferenceForm: FormSchema = {
  fields: [
    { id: "name", type: "short_text", label: "Full Name", required: true, system: true },
    { id: "email", type: "email", label: "Email Address", required: true, system: true },
    { id: "phone", type: "phone", label: "Phone Number", required: true, system: true },
    { id: "f_univ", type: "dropdown", label: "University", required: true, options: UNIVERSITIES },
    { id: "f_interest", type: "multiple_choice", label: "Tracks you're interested in", required: true, options: INTERESTS },
    { id: "f_heard", type: "dropdown", label: "How did you hear about us?", required: false, options: HEARD },
  ],
};

function daysFromNow(d: number, hour = 9, minute = 0): string {
  const base = new Date();
  base.setUTCHours(hour - 5, minute, 0, 0); // PKT is UTC+5
  base.setUTCDate(base.getUTCDate() + d);
  return base.toISOString();
}

interface SeedEventDef {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: Event["category"];
  city: string;
  venue_name: string;
  venue_address: string;
  organizer_label: string;
  capacity: number;
  registrations: number;
  checkIns: number;
  startOffsetDays: number;
  durationHours: number;
  status: Event["status"];
  form: FormSchema;
  tags: string[];
  cover: string | null;
}

const EVENT_DEFS: SeedEventDef[] = [
  {
    id: "evt-codesprint-2026",
    name: "CodeSprint Pakistan 2026",
    slug: "codesprint-pakistan-2026",
    description:
      "Pakistan's flagship 36-hour student hackathon is back. Build something real with the best engineering minds from across the country, mentored by industry engineers and competing for a PKR 500,000 prize pool. Food, swag and all-night energy included.",
    category: "Hackathon",
    city: "Karachi",
    venue_name: "FAST-NUCES Karachi Campus",
    venue_address: "Block B, Shah Latif Town, National Highway, Karachi",
    organizer_label: "FAST Computing Society",
    capacity: 200,
    registrations: 120,
    checkIns: 72,
    startOffsetDays: 0,
    durationHours: 36,
    status: "Published",
    form: hackathonForm,
    tags: ["hackathon", "students", "48h", "prizes"],
    cover: null,
  },
  {
    id: "evt-designverse-2026",
    name: "Designverse UI/UX Workshop",
    slug: "designverse-uiux-workshop",
    description:
      "A hands-on, full-day UI/UX design workshop for students and early-career designers. Learn real product design workflows in Figma — from research and wireframing to polished, developer-ready interfaces. Limited seats to keep it intimate.",
    category: "Workshop",
    city: "Lahore",
    venue_name: "Arfa Software Technology Park",
    venue_address: "346-B, Ferozepur Road, Lahore",
    organizer_label: "Designverse Collective",
    capacity: 100,
    registrations: 85,
    checkIns: 0,
    startOffsetDays: 6,
    durationHours: 8,
    status: "Published",
    form: workshopForm,
    tags: ["design", "figma", "workshop"],
    cover: null,
  },
  {
    id: "evt-techconnect-2026",
    name: "TechConnect University Summit",
    slug: "techconnect-university-summit",
    description:
      "The largest inter-university tech summit in the capital. Two days of keynotes, tracks on AI, product and startups, recruiter booths from top Pakistani tech companies, and a networking night. Your bridge from campus to career.",
    category: "Conference",
    city: "Islamabad",
    venue_name: "NUST Convention Centre",
    venue_address: "H-12, Islamabad Expressway, Islamabad",
    organizer_label: "TechConnect Pakistan",
    capacity: 300,
    registrations: 240,
    checkIns: 0,
    startOffsetDays: 16,
    durationHours: 16,
    status: "Published",
    form: conferenceForm,
    tags: ["conference", "networking", "careers", "ai"],
    cover: null,
  },
];

export interface Seed {
  profile: Profile;
  organization: Organization;
  events: Event[];
  registrations: Registration[];
  tickets: Ticket[];
  checkIns: CheckIn[];
}

export function buildSeed(): Seed {
  const now = new Date().toISOString();

  const profile: Profile = {
    id: DEMO_USER_ID,
    full_name: "Ayesha Khan",
    avatar_url: null,
    created_at: daysFromNow(-60),
  };

  const organization: Organization = {
    id: DEMO_ORG_ID,
    name: "EventHub Pakistan",
    slug: "eventhub-pakistan",
    organization_type: "Community",
    logo_url: null,
    owner_id: DEMO_USER_ID,
    created_at: daysFromNow(-60),
  };

  const events: Event[] = [];
  const registrations: Registration[] = [];
  const tickets: Ticket[] = [];
  const checkIns: CheckIn[] = [];

  for (const def of EVENT_DEFS) {
    const start = daysFromNow(def.startOffsetDays, 9, 0);
    const end = new Date(
      new Date(start).getTime() + def.durationHours * 3600_000
    ).toISOString();

    const event: Event = {
      id: def.id,
      organization_id: DEMO_ORG_ID,
      name: def.name,
      slug: def.slug,
      description: def.description,
      cover_image_url: def.cover,
      category: def.category,
      event_type: "Physical",
      start_datetime: start,
      end_datetime: end,
      timezone: "Asia/Karachi",
      venue_name: def.venue_name,
      venue_address: def.venue_address,
      registration_start: daysFromNow(def.startOffsetDays - 30),
      registration_deadline: daysFromNow(def.startOffsetDays - 1, 23, 59),
      capacity: def.capacity,
      allow_waitlist: true,
      require_email: true,
      status: def.status,
      tags: def.tags,
      organizer_label: def.organizer_label,
      created_by: DEMO_USER_ID,
      created_at: daysFromNow(def.startOffsetDays - 35),
      updated_at: now,
      form_schema: def.form,
    };
    events.push(event);

    const regWindowStart = def.startOffsetDays - 28;
    const regWindowEnd = def.startOffsetDays - 1;

    for (let i = 0; i < def.registrations; i++) {
      const first = pick(FIRST_NAMES);
      const last = pick(LAST_NAMES);
      const name = `${first} ${last}`;
      const mail = email(first, last, i);
      const univ = pick(UNIVERSITIES);

      // Spread registrations across the registration window (weighted toward
      // the deadline, as real sign-ups cluster near the end).
      const t = Math.pow(rand(), 0.6);
      const dayOffset = regWindowStart + t * (regWindowEnd - regWindowStart);
      const registeredAt = daysFromNow(
        Math.floor(dayOffset),
        8 + Math.floor(rand() * 14),
        Math.floor(rand() * 60)
      );

      const responses: Record<string, string | string[]> = {};
      for (const f of def.form.fields) {
        if (f.system) continue;
        switch (f.id) {
          case "f_univ":
            responses[f.id] = univ;
            break;
          case "f_team":
            responses[f.id] = chance(0.6) ? `Team ${pick(LAST_NAMES)}` : "";
            break;
          case "f_exp":
            responses[f.id] = pick(EXPERIENCE);
            break;
          case "f_shirt":
            responses[f.id] = pick(TSHIRT);
            break;
          case "f_org":
            responses[f.id] = univ;
            break;
          case "f_tool":
            responses[f.id] = pick(DESIGN_TOOLS);
            break;
          case "f_portfolio":
            responses[f.id] = chance(0.4)
              ? `behance.net/${first.toLowerCase()}${last.toLowerCase()}`
              : "";
            break;
          case "f_interest": {
            const n = 1 + Math.floor(rand() * 2);
            const set = new Set<string>();
            while (set.size < n) set.add(pick(INTERESTS));
            responses[f.id] = Array.from(set);
            break;
          }
          case "f_heard":
            responses[f.id] = pick(HEARD);
            break;
        }
      }

      const isWaitlisted = i >= def.capacity;
      const isCancelled = !isWaitlisted && chance(0.04);

      const reg: Registration = {
        id: uuid(),
        event_id: event.id,
        participant_name: name,
        participant_email: mail,
        participant_phone: phone(),
        form_responses: responses,
        registration_status: isWaitlisted
          ? "Waitlisted"
          : isCancelled
          ? "Cancelled"
          : "Registered",
        registered_at: registeredAt,
      };
      registrations.push(reg);

      const ticket: Ticket = {
        id: uuid(),
        registration_id: reg.id,
        event_id: event.id,
        ticket_code: ticketCode(),
        verification_token: verificationToken(),
        status: isCancelled ? "Cancelled" : "Valid",
        created_at: registeredAt,
      };
      tickets.push(ticket);
    }

    // Check-ins for events that have started.
    if (def.checkIns > 0) {
      const eligible = registrations.filter(
        (r) => r.event_id === event.id && r.registration_status === "Registered"
      );
      const toCheck = Math.min(def.checkIns, eligible.length);
      for (let i = 0; i < toCheck; i++) {
        const reg = eligible[i];
        const ticket = tickets.find((t) => t.registration_id === reg.id)!;
        // Checked in across the event's opening few hours.
        const startMs = new Date(start).getTime();
        const checkMs = startMs + rand() * 4 * 3600_000;
        checkIns.push({
          id: uuid(),
          ticket_id: ticket.id,
          event_id: event.id,
          checked_in_by: DEMO_USER_ID,
          checked_in_by_name: "Ayesha Khan",
          checked_in_at: new Date(checkMs).toISOString(),
        });
      }
    }
  }

  return { profile, organization, events, registrations, tickets, checkIns };
}

/** A known-good ticket token from the seed is handy to surface in the UI so a
 * demo user can jump straight to a sample ticket. Resolved lazily by DemoStore. */
export const DEMO_IDS = {
  userId: DEMO_USER_ID,
  orgId: DEMO_ORG_ID,
};
