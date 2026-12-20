import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  FormInput,
  QrCode,
  ScanLine,
  Users,
  BarChart3,
  Share2,
  CheckCircle2,
  GraduationCap,
  Code2,
  PenTool,
  Presentation,
  Music,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const FEATURES = [
  {
    icon: CalendarCheck,
    title: "Smart Event Registration",
    desc: "Publish an event and share one link. Attendees register in seconds — no forms to email around.",
  },
  {
    icon: FormInput,
    title: "Custom Registration Forms",
    desc: "Build the exact form you need with text, dropdowns, choices and more. Reorder and preview live.",
  },
  {
    icon: QrCode,
    title: "QR Digital Tickets",
    desc: "Every registrant gets a unique, secure QR ticket instantly — ready on their phone, no printing needed.",
  },
  {
    icon: ScanLine,
    title: "Instant Check-In",
    desc: "Scan tickets at the door with any camera. Duplicate check-ins are blocked automatically.",
  },
  {
    icon: Users,
    title: "Participant Management",
    desc: "Search, filter, sort and export your entire guest list. Check people in from the dashboard too.",
  },
  {
    icon: BarChart3,
    title: "Live Event Analytics",
    desc: "Watch registrations and attendance update in real time with clean, readable charts.",
  },
];

const STEPS = [
  { n: "1", title: "Create your event", desc: "Add details, a venue and a custom registration form with the wizard." },
  { n: "2", title: "Share your link", desc: "Publish and send one public link across WhatsApp, Instagram and email." },
  { n: "3", title: "They register & get a ticket", desc: "Participants fill the form and instantly receive a QR ticket." },
  { n: "4", title: "Scan & manage attendance", desc: "Check people in at the door and track who showed up, live." },
];

const AUDIENCES = [
  { icon: GraduationCap, label: "University societies" },
  { icon: Code2, label: "Hackathon organizers" },
  { icon: PenTool, label: "Workshops" },
  { icon: Presentation, label: "Conferences" },
  { icon: Users, label: "Community events" },
  { icon: Music, label: "Concerts" },
  { icon: Trophy, label: "Competitions" },
];

export default function Landing() {
  useEffect(() => {
    if (window.location.hash) {
      const el = document.querySelector(window.location.hash);
      el?.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="relative">
        <div className="absolute inset-0 -z-10 bg-grid opacity-60" />
        <div className="absolute inset-x-0 top-0 -z-10 h-80 bg-gradient-to-b from-primary/5 to-transparent" />
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-8 lg:py-24 lg:px-8">
          <div>
            <Badge variant="default" className="mb-5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Event platform for Pakistan
            </Badge>
            <h1 className="text-balance text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Your events.{" "}
              <span className="text-primary">Organized effortlessly.</span>
            </h1>
            <p className="mt-5 max-w-xl text-balance text-lg text-muted-foreground">
              From registration forms to QR check-ins, manage every part of your
              event in one simple platform. One event. One link. Zero
              spreadsheet chaos.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link to="/signup">
                  Create Your Event
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/explore">Explore Events</Link>
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {["No credit card", "Free for your first event", "Set up in minutes"].map(
                (t) => (
                  <span key={t} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    {t}
                  </span>
                )
              )}
            </div>
          </div>

          <HeroPreview />
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 border-t border-border bg-card/40">
        <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="outline" className="mb-3">
              Everything you need
            </Badge>
            <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              One platform, the whole event
            </h2>
            <p className="mt-3 text-muted-foreground">
              Replace the Google Form, the WhatsApp spreadsheet and the printed
              list with a single, professional workflow.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group rounded-xl border border-border bg-card p-6 shadow-card transition-shadow hover:shadow-card-hover"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-105">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="organizers" className="scroll-mt-20">
        <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="outline" className="mb-3">
              How it works
            </Badge>
            <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              From idea to doors open in four steps
            </h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.n} className="relative">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground">
                  {s.n}
                </div>
                {i < STEPS.length - 1 && (
                  <div className="absolute left-10 top-5 hidden h-px w-[calc(100%-2.5rem)] bg-border md:block" />
                )}
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Audience */}
      <section className="border-t border-border bg-sidebar">
        <div className="mx-auto w-full max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <h2 className="text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Built for every kind of gathering
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-400">
            Whether it's 30 people or 3,000, Haziri scales with you.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            {AUDIENCES.map((a) => (
              <span
                key={a.label}
                className="flex items-center gap-2 rounded-full border border-sidebar-border bg-sidebar-accent px-4 py-2.5 text-sm font-medium text-slate-200"
              >
                <a.icon className="h-4 w-4 text-primary" />
                {a.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary-dark px-6 py-14 text-center text-white sm:px-12">
          <div className="absolute inset-0 bg-dot-emerald opacity-20" />
          <div className="relative">
            <Share2 className="mx-auto h-8 w-8" />
            <h2 className="mt-4 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to run your next event the easy way?
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-white/90">
              Create your first event free. Share one link and let Haziri handle
              the rest.
            </p>
            <Button
              asChild
              size="lg"
              className="mt-7 bg-white text-primary-dark hover:bg-white/90"
            >
              <Link to="/signup">
                Create an Event
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

function HeroPreview() {
  return (
    <div className="relative">
      <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-tr from-primary/10 via-transparent to-primary/5 blur-2xl" />
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-pop">
        {/* window chrome */}
        <div className="flex items-center gap-1.5 border-b border-border bg-muted/60 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="ml-3 rounded-md bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
            haziri.app/dashboard
          </span>
        </div>
        <div className="p-4">
          <p className="text-xs text-muted-foreground">Good evening, Ayesha</p>
          <p className="text-sm font-semibold">Here's what's happening.</p>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {[
              { k: "Registrations", v: "445", c: "text-primary-dark" },
              { k: "Checked in", v: "72", c: "text-success" },
              { k: "Events", v: "3", c: "text-foreground" },
            ].map((s) => (
              <div key={s.k} className="rounded-lg border border-border bg-background p-2.5">
                <p className="text-[10px] text-muted-foreground">{s.k}</p>
                <p className={`text-lg font-bold ${s.c}`}>{s.v}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-2">
            {[
              { n: "CodeSprint Pakistan 2026", t: "Hackathon · Karachi", p: 60 },
              { n: "Designverse UI/UX Workshop", t: "Workshop · Lahore", p: 85 },
              { n: "TechConnect Summit", t: "Conference · Islamabad", p: 80 },
            ].map((e) => (
              <div
                key={e.n}
                className="flex items-center gap-3 rounded-lg border border-border bg-background p-2.5"
              >
                <div className="h-9 w-9 shrink-0 rounded-md bg-gradient-to-br from-emerald-500 to-slate-900" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">{e.n}</p>
                  <p className="truncate text-[10px] text-muted-foreground">{e.t}</p>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${e.p}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* floating ticket */}
      <div className="absolute -bottom-6 -right-3 hidden w-40 rotate-6 rounded-xl border border-border bg-card p-3 shadow-pop sm:block">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-primary-dark">HAZIRI</span>
          <QrCode className="h-4 w-4 text-foreground" />
        </div>
        <div className="mt-2 grid grid-cols-4 gap-0.5">
          {Array.from({ length: 16 }).map((_, i) => (
            <span
              key={i}
              className={`aspect-square rounded-[1px] ${
                [0, 1, 2, 4, 6, 8, 9, 11, 13, 14, 15].includes(i)
                  ? "bg-slate-900"
                  : "bg-transparent"
              }`}
            />
          ))}
        </div>
        <p className="mt-2 text-[9px] text-muted-foreground">HZR-4F2K-9A1Q</p>
      </div>
    </div>
  );
}
