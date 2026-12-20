import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, CircleDashed, XCircle } from "lucide-react";
import type {
  CheckInStatus,
  EventStatus,
  RegistrationStatus,
} from "@/lib/types";

export function EventStatusBadge({ status }: { status: EventStatus }) {
  if (status === "Published")
    return (
      <Badge variant="success">
        <span className="h-1.5 w-1.5 rounded-full bg-success" />
        Published
      </Badge>
    );
  if (status === "Completed")
    return <Badge variant="neutral">Completed</Badge>;
  return <Badge variant="warning">Draft</Badge>;
}

export function RegistrationStatusBadge({
  status,
}: {
  status: RegistrationStatus;
}) {
  if (status === "Registered")
    return <Badge variant="default">Registered</Badge>;
  if (status === "Waitlisted")
    return (
      <Badge variant="warning">
        <Clock className="h-3 w-3" />
        Waitlisted
      </Badge>
    );
  return (
    <Badge variant="destructive">
      <XCircle className="h-3 w-3" />
      Cancelled
    </Badge>
  );
}

export function CheckInStatusBadge({ status }: { status: CheckInStatus }) {
  if (status === "Checked In")
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" />
        Checked In
      </Badge>
    );
  return (
    <Badge variant="neutral">
      <CircleDashed className="h-3 w-3" />
      Not checked in
    </Badge>
  );
}
