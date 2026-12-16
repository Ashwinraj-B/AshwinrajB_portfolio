import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/useAuth";

export const Route = createFileRoute("/auth")({
  // Keep this page server-rendered so the sign-in form remains visible even
  // when a browser-side bundle fails before hydration.
  head: () => ({
    meta: [
      { title: "Sign in — Ashwinraj B Portfolio" },
      { name: "description", content: "Sign in to manage the portfolio content." },
      { property: "og:title", content: "Sign in — Ashwinraj B Portfolio" },
      { property: "og:description", content: "Admin sign in for the portfolio site." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "forgot" | "recovery";

function AuthPage() {
  const navigate = useNavigate();
  const { session, loading: sessionLoading } = useSession();
  // Use a deterministic initial state for server rendering and hydration.
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [clearingSession, setClearingSession] = useState(false);
  const sessionCheckStarted = useRef(false);

  // Detect recovery links after hydration and listen for Supabase recovery sessions.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("reset")) {
      setMode("recovery");
    }

    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setMode("recovery");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Opening the local sign-in page is an explicit request to authenticate.
  // Clear only this browser's previously persisted session so a saved session
  // cannot silently take the user into the Admin dashboard before credentials
  // are entered. Password-recovery sessions must remain active.
  useEffect(() => {
    if (sessionLoading || sessionCheckStarted.current) return;
    sessionCheckStarted.current = true;

    const isRecovery = new URLSearchParams(window.location.search).has("reset");
    if (isRecovery || !session) return;

    setClearingSession(true);
    void supabase.auth
      .signOut({ scope: "local" })
      .then(({ error }) => {
        if (error) {
          toast.error(
            "The previous browser session could not be cleared. Please sign in again with your email and password.",
          );
        }
      })
      .catch(() => {
        toast.error(
          "The previous browser session could not be cleared. Please try signing in again.",
        );
      })
      .finally(() => setClearingSession(false));
  }, [session, sessionLoading]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/admin", replace: true });
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth?reset=1`,
        });
        if (error) throw error;
        // Same message whether or not the email has an account.
        toast.success("If that email has an account, a reset link is on its way.");
        setMode("signin");
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        toast.success("Password updated. You're signed in.");
        setPassword("");
        window.history.replaceState(null, "", "/auth");
        navigate({ to: "/admin", replace: true });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const title =
    mode === "signin" ? "Sign in" : mode === "forgot" ? "Reset password" : "Choose a new password";
  const blurb =
    mode === "signin"
      ? "Only the owner account can edit this site. Everyone else has view-only access."
      : mode === "forgot"
        ? "Enter your email and we'll send you a link to set a new password."
        : "Enter a new password for your account.";
  const preparingSession = sessionLoading || clearingSession;

  return (
    <div className="hero-surface flex min-h-screen items-center justify-center px-6">
      <div className="card-surface w-full max-w-sm rounded-2xl p-8">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{blurb}</p>

        {preparingSession ? (
          <p className="mt-3 text-xs text-muted-foreground" role="status">
            Preparing a fresh sign-in for this browser…
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" autoComplete="on">
          {mode !== "recovery" ? (
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={email}
                autoComplete="username"
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          ) : null}
          {mode !== "forgot" ? (
            <div className="space-y-2">
              <Label htmlFor="password">{mode === "recovery" ? "New password" : "Password"}</Label>
              <Input
                id="password"
                name="password"
                type="password"
                value={password}
                autoComplete={mode === "recovery" ? "new-password" : "current-password"}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={mode === "recovery" ? 8 : undefined}
              />
            </div>
          ) : null}
          <Button type="submit" className="w-full" disabled={busy || preparingSession}>
            {preparingSession
              ? "Preparing sign-in…"
              : busy
                ? "Please wait…"
                : mode === "signin"
                  ? "Sign in"
                  : mode === "forgot"
                    ? "Send reset link"
                    : "Update password"}
          </Button>
        </form>

        {mode === "signin" ? (
          <button
            type="button"
            className="mt-5 w-full text-sm text-muted-foreground hover:text-foreground"
            onClick={() => setMode("forgot")}
          >
            Forgot password?
          </button>
        ) : mode === "forgot" ? (
          <button
            type="button"
            className="mt-5 w-full text-sm text-muted-foreground hover:text-foreground"
            onClick={() => setMode("signin")}
          >
            Back to sign in
          </button>
        ) : null}

        <Link to="/" className="mt-4 block text-center text-sm text-primary hover:underline">
          Back to portfolio
        </Link>
      </div>
    </div>
  );
}
