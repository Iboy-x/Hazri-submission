import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <Logo className="mb-8" />
      <p className="text-6xl font-extrabold tracking-tight text-primary">404</p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 max-w-sm text-muted-foreground">
        The page you're looking for doesn't exist or may have been moved.
      </p>
      <div className="mt-7 flex gap-3">
        <Button asChild>
          <Link to="/">Go home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/explore">
            <Compass className="h-4 w-4" />
            Explore events
          </Link>
        </Button>
      </div>
    </div>
  );
}
