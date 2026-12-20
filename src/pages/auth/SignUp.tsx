import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/hooks/useAuth";

export default function SignUp() {
  const { signUp, signInDemo, isDemo } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords don't match.");
      return;
    }
    setLoading(true);
    try {
      const { needsEmailConfirmation } = await signUp(email, password);
      if (isDemo) {
        toast.success("Account created. Let's set up your organization.");
        navigate("/onboarding", { replace: true });
      } else if (needsEmailConfirmation) {
        toast.success("Check your email and confirm the account before signing in.");
      } else {
        toast.success("Account created. Let's set up your organization.");
        navigate("/onboarding", { replace: true });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not sign up.");
    } finally {
      setLoading(false);
    }
  };

  const demo = async () => {
    setDemoLoading(true);
    try {
      await signInDemo();
      navigate("/dashboard", { replace: true });
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your organizer account"
      subtitle="Set up events and start collecting registrations in minutes."
      footer={
        <p className="text-muted-foreground">
          Already have an account?{" "}
          <Link to="/signin" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm">Confirm password</Label>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
        </div>
        <Button type="submit" className="w-full" loading={loading}>
          Create account
        </Button>
      </form>

      {isDemo && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            or
            <div className="h-px flex-1 bg-border" />
          </div>
          <Button
            variant="subtle"
            className="w-full"
            onClick={demo}
            loading={demoLoading}
          >
            <Sparkles className="h-4 w-4" />
            Skip & explore the demo organizer
          </Button>
        </>
      )}
    </AuthShell>
  );
}
