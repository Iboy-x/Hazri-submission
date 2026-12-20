import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/hooks/useAuth";

export default function SignIn() {
  const { signIn, signInDemo, resetPassword, isDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: string } };
  const from = location.state?.from || "/dashboard";

  const [email, setEmail] = useState(isDemo ? "demo@haziri.app" : "");
  const [password, setPassword] = useState(isDemo ? "haziri123" : "");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signIn(email, password);
      toast.success("Welcome back!");
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setLoading(false);
    }
  };

  const demo = async () => {
    setDemoLoading(true);
    try {
      await signInDemo();
      toast.success("Signed in as the demo organizer.");
      navigate("/dashboard", { replace: true });
    } finally {
      setDemoLoading(false);
    }
  };

  const forgot = async () => {
    if (!email) {
      toast.error("Enter your email first.");
      return;
    }
    await resetPassword(email);
    toast.success(
      isDemo
        ? "In demo mode there's no email backend — but your reset link would be sent here."
        : "Password reset link sent. Check your inbox."
    );
  };

  return (
    <AuthShell
      title="Sign in to Haziri"
      subtitle="Manage your events, participants and check-ins."
      footer={
        <p className="text-muted-foreground">
          New to Haziri?{" "}
          <Link to="/signup" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </p>
      }
    >
      {isDemo && (
        <Button
          variant="subtle"
          className="mb-5 w-full"
          onClick={demo}
          loading={demoLoading}
        >
          <Sparkles className="h-4 w-4" />
          Explore the demo organizer
        </Button>
      )}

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
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <button
              type="button"
              onClick={forgot}
              className="text-xs font-medium text-primary hover:underline"
            >
              Forgot password?
            </button>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" className="w-full" loading={loading}>
          Sign in
        </Button>
      </form>

      {isDemo && (
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Demo login: <span className="font-mono">demo@haziri.app</span> /{" "}
          <span className="font-mono">haziri123</span>
        </p>
      )}
    </AuthShell>
  );
}
