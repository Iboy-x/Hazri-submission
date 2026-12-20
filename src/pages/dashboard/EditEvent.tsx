import { EventWizard } from "@/components/EventWizard";
import { useEvent } from "./EventManageLayout";

export default function EditEvent() {
  const { event } = useEvent();
  return <EventWizard event={event} />;
}
