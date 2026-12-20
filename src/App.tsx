import { Routes, Route, Navigate } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/hooks/useAuth";
import { RequireAuth } from "@/components/RequireAuth";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

import Landing from "@/pages/Landing";
import Explore from "@/pages/Explore";
import EventPublic from "@/pages/EventPublic";
import Register from "@/pages/Register";
import Ticket from "@/pages/Ticket";
import NotFound from "@/pages/NotFound";

import SignIn from "@/pages/auth/SignIn";
import SignUp from "@/pages/auth/SignUp";
import Onboarding from "@/pages/auth/Onboarding";

import Overview from "@/pages/dashboard/Overview";
import EventsList from "@/pages/dashboard/EventsList";
import CreateEvent from "@/pages/dashboard/CreateEvent";
import EventManageLayout from "@/pages/dashboard/EventManageLayout";
import EventOverview from "@/pages/dashboard/EventOverview";
import EventParticipants from "@/pages/dashboard/EventParticipants";
import CheckIn from "@/pages/dashboard/CheckIn";
import Analytics from "@/pages/dashboard/Analytics";
import EditEvent from "@/pages/dashboard/EditEvent";
import Settings from "@/pages/dashboard/Settings";
import EventHub from "@/pages/dashboard/EventHub";

export default function App() {
  return (
    <AuthProvider>
      <TooltipProvider delayDuration={200}>
        <Routes>
          {/* Public site */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/explore" element={<Explore />} />
          </Route>

          {/* Public, full-bleed (own nav/footer) */}
          <Route path="/events/:slug" element={<EventPublic />} />
          <Route path="/events/:slug/register" element={<Register />} />
          <Route path="/ticket/:token" element={<Ticket />} />

          {/* Auth */}
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          {/* Organizer dashboard (protected) */}
          <Route element={<RequireAuth />}>
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<Overview />} />
              <Route path="events" element={<EventsList />} />
              <Route path="events/create" element={<CreateEvent />} />
              <Route path="events/:eventId" element={<EventManageLayout />}>
                <Route index element={<EventOverview />} />
                <Route path="participants" element={<EventParticipants />} />
                <Route path="check-in" element={<CheckIn />} />
                <Route path="analytics" element={<Analytics />} />
                <Route path="edit" element={<EditEvent />} />
              </Route>
              <Route
                path="participants"
                element={<EventHub feature="participants" />}
              />
              <Route path="check-in" element={<EventHub feature="check-in" />} />
              <Route path="analytics" element={<EventHub feature="analytics" />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Route>

          <Route path="/404" element={<NotFound />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
        <Toaster />
      </TooltipProvider>
    </AuthProvider>
  );
}
