import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  CalendarClock,
  MapPin,
  Settings2,
  FileText,
  Rocket,
  Save,
  ImageIcon,
  Eye,
} from "lucide-react";
import type {
  Event,
  EventCategory,
  EventType,
  FormSchema,
} from "@/lib/types";
import type { EventInput } from "@/data/store";
import { getStore } from "@/data/store";
import { useAuth } from "@/hooks/useAuth";
import { FormBuilder, defaultFormSchema } from "@/components/FormBuilder";
import { FormRenderer, type FormValues } from "@/components/FormRenderer";
import { EventCover } from "@/components/EventCover";
import { CategoryIcon } from "@/components/CategoryIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/sonner";
import {
  DEFAULT_TIMEZONE,
  pktDateTimeToISO,
  isoToPktParts,
  formatDate,
} from "@/lib/datetime";
import { cn } from "@/lib/utils";

const CATEGORIES: EventCategory[] = [
  "Hackathon",
  "Workshop",
  "Conference",
  "Seminar",
  "Concert",
  "Competition",
  "Meetup",
  "Other",
];

const EVENT_TYPES: EventType[] = ["Physical", "Online", "Hybrid"];

interface WizardState {
  name: string;
  description: string;
  cover_image_url: string;
  category: EventCategory;
  organizer_label: string;
  tagsInput: string;
  event_type: EventType;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  venue_name: string;
  venue_address: string;
  regStartDate: string;
  regDeadlineDate: string;
  regDeadlineTime: string;
  capacity: string;
  allow_waitlist: boolean;
  require_email: boolean;
  form_schema: FormSchema;
}

const STEPS = [
  { label: "Basics", icon: Info },
  { label: "Date & Venue", icon: CalendarClock },
  { label: "Registration", icon: Settings2 },
  { label: "Form", icon: FileText },
  { label: "Review", icon: Rocket },
];

function initialState(org: string, event?: Event): WizardState {
  if (event) {
    const s = isoToPktParts(event.start_datetime);
    const e = isoToPktParts(event.end_datetime);
    const rd = isoToPktParts(event.registration_deadline);
    const rs = isoToPktParts(event.registration_start);
    return {
      name: event.name,
      description: event.description,
      cover_image_url: event.cover_image_url ?? "",
      category: event.category,
      organizer_label: event.organizer_label,
      tagsInput: event.tags.join(", "),
      event_type: event.event_type,
      startDate: s.date,
      startTime: s.time,
      endDate: e.date,
      endTime: e.time,
      venue_name: event.venue_name,
      venue_address: event.venue_address,
      regStartDate: rs.date,
      regDeadlineDate: rd.date,
      regDeadlineTime: rd.time || "23:59",
      capacity: String(event.capacity),
      allow_waitlist: event.allow_waitlist,
      require_email: event.require_email,
      form_schema: event.form_schema,
    };
  }
  return {
    name: "",
    description: "",
    cover_image_url: "",
    category: "Hackathon",
    organizer_label: org,
    tagsInput: "",
    event_type: "Physical",
    startDate: "",
    startTime: "09:00",
    endDate: "",
    endTime: "17:00",
    venue_name: "",
    venue_address: "",
    regStartDate: "",
    regDeadlineDate: "",
    regDeadlineTime: "23:59",
    capacity: "100",
    allow_waitlist: true,
    require_email: true,
    form_schema: defaultFormSchema(),
  };
}

export function EventWizard({ event }: { event?: Event }) {
  const store = getStore();
  const navigate = useNavigate();
  const { organization, user } = useAuth();
  const isEdit = Boolean(event);

  const [step, setStep] = useState(0);
  const [state, setState] = useState<WizardState>(() =>
    initialState(organization?.name ?? "", event)
  );
  const [saving, setSaving] = useState<null | "draft" | "publish">(null);

  const set = <K extends keyof WizardState>(key: K, value: WizardState[K]) =>
    setState((s) => ({ ...s, [key]: value }));

  const stepError = (i: number): string | null => {
    if (i === 0) {
      if (!state.name.trim()) return "Give your event a name.";
      if (!state.organizer_label.trim()) return "Add an organizer name.";
    }
    if (i === 1) {
      if (!state.startDate) return "Pick a start date.";
      if (!state.endDate) return "Pick an end date.";
      const startISO = pktDateTimeToISO(state.startDate, state.startTime);
      const endISO = pktDateTimeToISO(state.endDate, state.endTime);
      if (startISO && endISO && new Date(endISO) < new Date(startISO))
        return "The event can't end before it starts.";
      if (state.event_type !== "Online" && !state.venue_name.trim())
        return "Add a venue name.";
    }
    if (i === 2) {
      const cap = Number(state.capacity);
      if (!cap || cap < 1) return "Capacity must be at least 1.";
    }
    return null;
  };

  const next = () => {
    const err = stepError(step);
    if (err) {
      toast.error(err);
      return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const back = () => {
    setStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const buildInput = (status: "Draft" | "Published"): EventInput => ({
    organization_id: organization?.id ?? "",
    organizer_label: state.organizer_label.trim(),
    name: state.name.trim(),
    description: state.description.trim(),
    cover_image_url: state.cover_image_url.trim() || null,
    category: state.category,
    event_type: state.event_type,
    start_datetime: pktDateTimeToISO(state.startDate, state.startTime),
    end_datetime: pktDateTimeToISO(state.endDate, state.endTime),
    timezone: DEFAULT_TIMEZONE,
    venue_name: state.venue_name.trim(),
    venue_address: state.venue_address.trim(),
    registration_start: state.regStartDate
      ? pktDateTimeToISO(state.regStartDate, "00:00")
      : null,
    registration_deadline: state.regDeadlineDate
      ? pktDateTimeToISO(state.regDeadlineDate, state.regDeadlineTime)
      : null,
    capacity: Number(state.capacity),
    allow_waitlist: state.allow_waitlist,
    require_email: state.require_email,
    tags: state.tagsInput
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean),
    status,
    form_schema: state.form_schema,
    created_by: user?.id ?? "",
  });

  const save = async (status: "Draft" | "Published") => {
    for (let i = 0; i <= 2; i++) {
      const err = stepError(i);
      if (err) {
        toast.error(err);
        setStep(i);
        return;
      }
    }
    setSaving(status === "Published" ? "publish" : "draft");
    try {
      if (isEdit && event) {
        await store.updateEvent(event.id, buildInput(status));
        toast.success(
          status === "Published" ? "Event published!" : "Changes saved."
        );
        navigate(`/dashboard/events/${event.id}`);
      } else {
        const created = await store.createEvent(buildInput(status));
        toast.success(
          status === "Published"
            ? "Event published! Share your link to start registrations."
            : "Draft saved."
        );
        navigate(`/dashboard/events/${created.id}`);
      }
    } catch {
      toast.error("Could not save the event. Please try again.");
      setSaving(null);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">
          {isEdit ? "Edit event" : "Create a new event"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isEdit
            ? "Update your event details, form and settings."
            : "Set up your event in five quick steps."}
        </p>
      </div>

      <Stepper step={step} onJump={(i) => i < step && setStep(i)} />

      <Card className="mt-6 p-5 sm:p-6">
        {step === 0 && <StepBasics state={state} set={set} />}
        {step === 1 && <StepDateVenue state={state} set={set} />}
        {step === 2 && <StepRegistration state={state} set={set} />}
        {step === 3 && (
          <StepForm
            schema={state.form_schema}
            onChange={(s) => set("form_schema", s)}
          />
        )}
        {step === 4 && <StepReview state={state} />}
      </Card>

      <div className="mt-5 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={back}
          disabled={step === 0 || saving != null}
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </Button>

        {step < STEPS.length - 1 ? (
          <Button onClick={next}>
            Continue
            <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => save("Draft")}
              loading={saving === "draft"}
              disabled={saving != null}
            >
              <Save className="h-4 w-4" />
              Save as draft
            </Button>
            <Button
              onClick={() => save("Published")}
              loading={saving === "publish"}
              disabled={saving != null}
            >
              <Rocket className="h-4 w-4" />
              {isEdit ? "Save & publish" : "Publish event"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function Stepper({
  step,
  onJump,
}: {
  step: number;
  onJump: (i: number) => void;
}) {
  return (
    <div className="flex items-center">
      {STEPS.map((s, i) => {
        const done = i < step;
        const active = i === step;
        return (
          <div key={s.label} className="flex flex-1 items-center last:flex-none">
            <button
              onClick={() => onJump(i)}
              disabled={i >= step}
              className="flex items-center gap-2"
            >
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors",
                  done && "border-primary bg-primary text-primary-foreground",
                  active && "border-primary text-primary",
                  !done && !active && "border-border text-muted-foreground"
                )}
              >
                {done ? <Check className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
              </span>
              <span
                className={cn(
                  "hidden text-sm font-medium sm:inline",
                  active ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {s.label}
              </span>
            </button>
            {i < STEPS.length - 1 && (
              <div
                className={cn(
                  "mx-2 h-0.5 flex-1 rounded-full transition-colors",
                  done ? "bg-primary" : "bg-border"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

type SetFn = <K extends keyof WizardState>(k: K, v: WizardState[K]) => void;

function StepBasics({ state, set }: { state: WizardState; set: SetFn }) {
  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="name">Event name</Label>
        <Input
          id="name"
          value={state.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="e.g. CodeSprint Pakistan 2026"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="desc">Description</Label>
        <Textarea
          id="desc"
          value={state.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="What is your event about? What can attendees expect?"
          className="min-h-[120px]"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Category</Label>
          <Select
            value={state.category}
            onValueChange={(v) => set("category", v as EventCategory)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="org">Organizer / team name</Label>
          <Input
            id="org"
            value={state.organizer_label}
            onChange={(e) => set("organizer_label", e.target.value)}
            placeholder="e.g. FAST Computing Society"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tags">Tags</Label>
        <Input
          id="tags"
          value={state.tagsInput}
          onChange={(e) => set("tagsInput", e.target.value)}
          placeholder="Comma separated, e.g. students, 48h, prizes"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="cover" className="flex items-center gap-1.5">
          <ImageIcon className="h-4 w-4" />
          Cover image URL (optional)
        </Label>
        <Input
          id="cover"
          value={state.cover_image_url}
          onChange={(e) => set("cover_image_url", e.target.value)}
          placeholder="https://… — leave blank for a themed cover"
        />
        <div className="mt-2 overflow-hidden rounded-xl border border-border">
          <EventCover
            category={state.category}
            name={state.name || "Your event name"}
            imageUrl={state.cover_image_url || null}
            overlay
            className="h-40 w-full"
          />
        </div>
      </div>
    </div>
  );
}

function StepDateVenue({ state, set }: { state: WizardState; set: SetFn }) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label>Event format</Label>
        <div className="grid grid-cols-3 gap-2">
          {EVENT_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => set("event_type", t)}
              className={cn(
                "rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
                state.event_type === t
                  ? "border-primary bg-accent text-foreground"
                  : "border-border hover:bg-muted"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="sd">Start date</Label>
          <Input
            id="sd"
            type="date"
            value={state.startDate}
            onChange={(e) => set("startDate", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="st">Start time (PKT)</Label>
          <Input
            id="st"
            type="time"
            value={state.startTime}
            onChange={(e) => set("startTime", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ed">End date</Label>
          <Input
            id="ed"
            type="date"
            value={state.endDate}
            onChange={(e) => set("endDate", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="et">End time (PKT)</Label>
          <Input
            id="et"
            type="time"
            value={state.endTime}
            onChange={(e) => set("endTime", e.target.value)}
          />
        </div>
      </div>

      {state.event_type !== "Online" && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="vn" className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              Venue name
            </Label>
            <Input
              id="vn"
              value={state.venue_name}
              onChange={(e) => set("venue_name", e.target.value)}
              placeholder="e.g. FAST-NUCES Karachi Campus"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="va">Full venue address</Label>
            <Input
              id="va"
              value={state.venue_address}
              onChange={(e) => set("venue_address", e.target.value)}
              placeholder="Street, area, city"
            />
          </div>
        </>
      )}

      {state.event_type === "Online" && (
        <div className="space-y-1.5">
          <Label htmlFor="vn">Meeting platform / link</Label>
          <Input
            id="vn"
            value={state.venue_name}
            onChange={(e) => set("venue_name", e.target.value)}
            placeholder="e.g. Zoom / Google Meet"
          />
        </div>
      )}

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Info className="h-3.5 w-3.5" />
        Times are in Pakistan Standard Time (Asia/Karachi).
      </p>
    </div>
  );
}

function StepRegistration({ state, set }: { state: WizardState; set: SetFn }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="rs">Registration opens (optional)</Label>
          <Input
            id="rs"
            type="date"
            value={state.regStartDate}
            onChange={(e) => set("regStartDate", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rd">Registration deadline (optional)</Label>
          <Input
            id="rd"
            type="date"
            value={state.regDeadlineDate}
            onChange={(e) => set("regDeadlineDate", e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cap">Maximum participants</Label>
        <Input
          id="cap"
          type="number"
          min={1}
          value={state.capacity}
          onChange={(e) => set("capacity", e.target.value)}
        />
      </div>

      <div className="rounded-xl border border-border bg-muted/30 p-4">
        <p className="text-sm font-medium">Registration type</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Free registration — the focus for this release. Paid ticketing is on
          the roadmap.
        </p>
        <span className="mt-2 inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary-dark">
          Free
        </span>
      </div>

      <ToggleRow
        label="Allow waitlist"
        desc="Keep accepting sign-ups after capacity is reached."
        checked={state.allow_waitlist}
        onChange={(c) => set("allow_waitlist", c)}
      />
      <ToggleRow
        label="Require email confirmation"
        desc="Participants must provide a valid email to register."
        checked={state.require_email}
        onChange={(c) => set("require_email", c)}
      />
    </div>
  );
}

function ToggleRow({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (c: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-4 rounded-xl border border-border p-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

function StepForm({
  schema,
  onChange,
}: {
  schema: FormSchema;
  onChange: (s: FormSchema) => void;
}) {
  const [preview, setPreview] = useState(false);
  const previewValues: FormValues = useMemo(() => ({}), []);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-semibold">Registration form</h2>
          <p className="text-sm text-muted-foreground">
            Customize what you collect from participants.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setPreview((p) => !p)}>
          <Eye className="h-4 w-4" />
          {preview ? "Edit form" : "Preview"}
        </Button>
      </div>
      {preview ? (
        <div className="rounded-xl border border-border bg-muted/20 p-5">
          <p className="mb-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Live preview
          </p>
          <FormRenderer
            schema={schema}
            values={previewValues}
            onChange={() => {}}
            preview
          />
        </div>
      ) : (
        <FormBuilder schema={schema} onChange={onChange} />
      )}
    </div>
  );
}

function StepReview({ state }: { state: WizardState }) {
  const startISO = pktDateTimeToISO(state.startDate, state.startTime);
  const rows: { label: string; value: string }[] = [
    { label: "Name", value: state.name || "—" },
    { label: "Category", value: state.category },
    { label: "Format", value: state.event_type },
    { label: "Organizer", value: state.organizer_label || "—" },
    {
      label: "When",
      value: startISO ? formatDate(startISO) : "—",
    },
    {
      label: "Venue",
      value: state.venue_name || (state.event_type === "Online" ? "Online" : "—"),
    },
    { label: "Capacity", value: state.capacity },
    { label: "Waitlist", value: state.allow_waitlist ? "Enabled" : "Disabled" },
    {
      label: "Form fields",
      value: `${state.form_schema.fields.length} fields`,
    },
  ];
  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-xl border border-border">
        <EventCover
          category={state.category}
          name={state.name || "Your event"}
          imageUrl={state.cover_image_url || null}
          overlay
          className="h-40 w-full"
        />
      </div>

      <div className="rounded-xl border border-border">
        <dl className="divide-y divide-border">
          {rows.map((r) => (
            <div
              key={r.label}
              className="flex items-start justify-between gap-4 px-4 py-3"
            >
              <dt className="text-sm text-muted-foreground">{r.label}</dt>
              <dd className="max-w-[60%] text-right text-sm font-medium">
                {r.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl bg-accent/60 p-4 text-sm">
        <CategoryIcon
          category={state.category}
          className="mt-0.5 h-4 w-4 shrink-0 text-primary-dark"
        />
        <p className="text-foreground">
          Publishing makes your event public and generates a shareable link.
          Save as a draft to keep editing privately.
        </p>
      </div>
    </div>
  );
}
