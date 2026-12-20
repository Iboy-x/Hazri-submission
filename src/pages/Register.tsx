import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, MapPin, CalendarX } from "lucide-react";
import { getStore } from "@/data/store";
import { DuplicateRegistrationError, EventFullError } from "@/data/demoStore";
import { useAsync } from "@/hooks/useAsync";
import { EventCover } from "@/components/EventCover";
import { PublicNav, PublicFooter } from "@/components/layout/PublicLayout";
import {
  FormRenderer,
  validateForm,
  type FormValues,
} from "@/components/FormRenderer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "@/components/ui/sonner";
import { CategoryIcon } from "@/components/CategoryIcon";
import { formatDate } from "@/lib/datetime";
import type { Event } from "@/lib/types";

export default function Register() {
  const { slug } = useParams<{ slug: string }>();
  const store = getStore();
  const { data: event, loading } = useAsync(
    () => store.getEventBySlug(slug ?? ""),
    [slug]
  );

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav />
      <main className="flex-1 bg-muted/30">
        {loading ? (
          <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="mt-6 h-96 w-full rounded-2xl" />
          </div>
        ) : !event ? (
          <div className="mx-auto w-full max-w-2xl px-4 py-20">
            <EmptyState
              icon={CalendarX}
              title="Event not found"
              description="We couldn't find this event to register for."
              action={
                <Button asChild variant="outline">
                  <Link to="/explore">Browse events</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <RegisterForm event={event} />
        )}
      </main>
      <PublicFooter />
    </div>
  );
}

function RegisterForm({ event }: { event: Event }) {
  const store = getStore();
  const navigate = useNavigate();
  const [values, setValues] = useState<FormValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const systemIds = useMemo(
    () => new Set(event.form_schema.fields.filter((f) => f.system).map((f) => f.id)),
    [event]
  );

  const setValue = (id: string, value: string | string[]) => {
    setValues((v) => ({ ...v, [id]: value }));
    setErrors((e) => {
      if (!e[id]) return e;
      const next = { ...e };
      delete next[id];
      return next;
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateForm(event.form_schema, values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setSubmitting(true);
    try {
      const name = String(values["name"] ?? "").trim();
      const email = String(values["email"] ?? "").trim();
      const phone = String(values["phone"] ?? "").trim();
      const form_responses: FormValues = {};
      for (const f of event.form_schema.fields) {
        if (!systemIds.has(f.id)) form_responses[f.id] = values[f.id] ?? "";
      }

      const { ticket, registration } = await store.register(event.id, {
        participant_name: name,
        participant_email: email,
        participant_phone: phone,
        form_responses,
      });

      if (registration.registration_status === "Waitlisted") {
        toast.success("You're on the waitlist! Here's your ticket.");
      } else {
        toast.success("You're registered! Your ticket is ready.");
      }
      navigate(`/ticket/${ticket.verification_token}`, { replace: true });
    } catch (err) {
      if (err instanceof DuplicateRegistrationError) {
        toast.error(err.message);
      } else if (err instanceof EventFullError) {
        toast.error(err.message);
      } else {
        toast.error("Registration failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <Link
        to={`/events/${event.slug}`}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to event
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-5">
        {/* Event summary */}
        <aside className="lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
            <EventCover
              category={event.category}
              name={event.name}
              imageUrl={event.cover_image_url}
              className="h-32 w-full"
            />
            <div className="p-5">
              <Badge variant="default">
                <CategoryIcon category={event.category} className="h-3 w-3" />
                {event.category}
              </Badge>
              <h2 className="mt-3 font-semibold leading-snug">{event.name}</h2>
              <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                <p className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 shrink-0" />
                  {formatDate(event.start_datetime, event.timezone)}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span className="truncate">{event.venue_name}</span>
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Form */}
        <div className="lg:col-span-3">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-7">
            <h1 className="text-xl font-bold tracking-tight">Register</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Fill in the form below to secure your spot. Your QR ticket is
              generated instantly.
            </p>
            <form onSubmit={submit} className="mt-6">
              <FormRenderer
                schema={event.form_schema}
                values={values}
                onChange={setValue}
                errors={errors}
                disabled={submitting}
              />
              <Button
                type="submit"
                size="lg"
                className="mt-7 w-full"
                loading={submitting}
              >
                Complete registration
              </Button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                By registering you agree to receive event updates from the
                organizer.
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
