import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2 } from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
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
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/hooks/useAuth";
import type { OrganizationType } from "@/lib/types";

const ORG_TYPES: OrganizationType[] = [
  "University Society",
  "Startup",
  "Community",
  "Company",
  "Individual Organizer",
  "Other",
];

export default function Onboarding() {
  const { completeOnboarding, profile, organization, signOut } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [orgName, setOrgName] = useState(organization?.name ?? "");
  const [orgType, setOrgType] = useState<OrganizationType>(
    organization?.organization_type ?? "University Society"
  );
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !orgName.trim()) {
      toast.error("Please fill in your name and organization.");
      return;
    }
    setLoading(true);
    try {
      await completeOnboarding({
        full_name: fullName,
        organization_name: orgName,
        organization_type: orgType,
      });
      toast.success("You're all set!");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Set up your organization"
      subtitle="Tell us a little about who's organizing. You can change this later."
      footer={
        <button
          onClick={async () => {
            await signOut();
            navigate("/");
          }}
          className="text-muted-foreground hover:text-foreground"
        >
          Sign out
        </button>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="fullName">Your full name</Label>
          <Input
            id="fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Ayesha Khan"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="orgName">Organization name</Label>
          <div className="relative">
            <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="orgName"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="e.g. FAST Computing Society"
              className="pl-9"
              required
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="orgType">Organization type</Label>
          <Select
            value={orgType}
            onValueChange={(v) => setOrgType(v as OrganizationType)}
          >
            <SelectTrigger id="orgType">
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
        <Button type="submit" className="w-full" loading={loading}>
          Continue to dashboard
        </Button>
      </form>
    </AuthShell>
  );
}
