import { useState } from "react";
import { User, Building2, RotateCcw, LogOut, Mail } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { resetDemoData } from "@/data/demoStore";
import { isDemoMode } from "@/lib/config";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/sonner";
import type { OrganizationType } from "@/lib/types";
import { initials } from "@/lib/utils";

const ORG_TYPES: OrganizationType[] = [
  "University Society",
  "Startup",
  "Community",
  "Company",
  "Individual Organizer",
  "Other",
];

export default function Settings() {
  const { profile, organization, user, updateProfile, updateOrganization, signOut } =
    useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [orgName, setOrgName] = useState(organization?.name ?? "");
  const [orgType, setOrgType] = useState<OrganizationType>(
    organization?.organization_type ?? "Community"
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingOrg, setSavingOrg] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      await updateProfile({ full_name: fullName.trim() });
      toast.success("Profile updated.");
    } catch {
      toast.error("Could not update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const saveOrg = async () => {
    setSavingOrg(true);
    try {
      await updateOrganization({
        name: orgName.trim(),
        organization_type: orgType,
      });
      toast.success("Organization updated.");
    } catch {
      toast.error("Could not update organization.");
    } finally {
      setSavingOrg(false);
    }
  };

  const doReset = () => {
    resetDemoData();
    toast.success("Demo data reset. Reloading…");
    setTimeout(() => window.location.reload(), 600);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your profile and organization."
      />

      {/* Profile */}
      <Card className="p-5">
        <div className="flex items-center gap-2">
          <User className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">Your profile</h2>
        </div>
        <div className="mt-5 flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-xl font-semibold text-primary-dark">
            {initials(profile?.full_name || "User")}
          </span>
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="name">Full name</Label>
            <Input
              id="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
          <Mail className="h-4 w-4" />
          {user?.email}
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={saveProfile} loading={savingProfile}>
            Save profile
          </Button>
        </div>
      </Card>

      {/* Organization */}
      <Card className="p-5">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">Organization</h2>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="org">Organization name</Label>
            <Input
              id="org"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Organization type</Label>
            <Select
              value={orgType}
              onValueChange={(v) => setOrgType(v as OrganizationType)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ORG_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={saveOrg} loading={savingOrg}>
            Save organization
          </Button>
        </div>
      </Card>

      {/* Account actions */}
      <Card className="p-5">
        <h2 className="font-semibold">Account</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Button
            variant="outline"
            onClick={async () => {
              await signOut();
              navigate("/");
            }}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
          {isDemoMode && (
            <Button
              variant="outline"
              className="border-destructive/40 text-destructive hover:bg-destructive/10"
              onClick={() => setResetOpen(true)}
            >
              <RotateCcw className="h-4 w-4" />
              Reset demo data
            </Button>
          )}
        </div>
        {isDemoMode && (
          <p className="mt-3 text-xs text-muted-foreground">
            Resetting restores the original seeded demo events, participants and
            check-ins, and clears anything you've created in this browser.
          </p>
        )}
      </Card>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset demo data?</DialogTitle>
            <DialogDescription>
              This clears all events, registrations and check-ins stored in this
              browser and restores the original demo seed. This can't be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={doReset}>
              <RotateCcw className="h-4 w-4" />
              Reset demo data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
