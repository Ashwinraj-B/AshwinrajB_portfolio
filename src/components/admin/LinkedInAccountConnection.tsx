import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, ExternalLink, Linkedin, RefreshCw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const IDENTITIES_QUERY_KEY = ["auth-identities"] as const;
const SUPABASE_LINKEDIN_CALLBACK = "https://xhumtcpvywqsyydlstok.supabase.co/auth/v1/callback";

export function LinkedInAccountConnection() {
  const [busy, setBusy] = useState(false);
  const identities = useQuery({
    queryKey: IDENTITIES_QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUserIdentities();
      if (error) throw error;
      return data.identities;
    },
    staleTime: 30_000,
  });
  const linkedIdentity = identities.data?.find(
    (identity) => identity.provider === "linkedin_oidc" || identity.provider === "linkedin",
  );

  async function connectAccount() {
    setBusy(true);
    try {
      const { error } = await supabase.auth.linkIdentity({
        provider: "linkedin_oidc",
        options: { redirectTo: `${window.location.origin}/admin?linkedin=connected` },
      });
      if (error) throw error;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start LinkedIn connection.");
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-border p-5" aria-labelledby="linkedin-account-connection">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id="linkedin-account-connection" className="flex items-center gap-2 font-semibold">
            <Linkedin className="h-4 w-4 text-link" /> LinkedIn account connection
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Link your LinkedIn account to the owner account used by this portfolio.
          </p>
        </div>
        {linkedIdentity ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-medium">
            <CheckCircle2 className="h-3.5 w-3.5 text-link" /> Connected
          </span>
        ) : null}
      </div>
      {identities.isLoading ? (
        <p className="text-sm text-muted-foreground" role="status">Checking linked accounts…</p>
      ) : identities.isError ? (
        <div className="space-y-2" role="alert">
          <p className="text-sm text-destructive">
            {identities.error instanceof Error ? identities.error.message : "Could not check linked accounts."}
          </p>
          <Button size="sm" variant="outline" onClick={() => void identities.refetch()}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      ) : linkedIdentity ? (
        <div className="rounded-xl bg-secondary/40 p-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <ShieldCheck className="h-4 w-4 text-link" /> LinkedIn account is attached to your signed-in owner account.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Provider: LinkedIn OpenID Connect. The account is linked in Supabase Auth; this is not an identity-verification badge and does not grant access to private LinkedIn data.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            No LinkedIn identity is linked to this owner account yet. Connect it once to associate your LinkedIn sign-in with the account that manages this portfolio.
          </p>
          <Button onClick={() => void connectAccount()} disabled={busy}>
            <Linkedin className="h-4 w-4" /> {busy ? "Connecting…" : "Connect LinkedIn account"}
          </Button>
        </div>
      )}
      <details className="rounded-xl border border-border/70 p-4">
        <summary className="cursor-pointer text-sm font-medium">One-time LinkedIn and Supabase setup</summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          <li>In LinkedIn Developer Portal, create or choose an app and request <strong className="text-foreground">Sign In with LinkedIn using OpenID Connect</strong>.</li>
          <li>In Supabase → Authentication → Sign In / Providers, enable <strong className="text-foreground">LinkedIn (OIDC)</strong>, add the app Client ID and Client Secret, and enable <strong className="text-foreground">Manual Linking</strong>.</li>
          <li>Add this callback URL to the LinkedIn app’s authorized redirect URLs:
            <code className="mt-1 block break-all rounded-md bg-secondary p-2 text-xs text-foreground">{SUPABASE_LINKEDIN_CALLBACK}</code>
          </li>
          <li>Add <code className="rounded bg-secondary px-1 text-xs text-foreground">https://ashwinraj-b.vercel.app/admin</code> to the Supabase Auth redirect URL allow list.</li>
        </ol>
        <a href="https://www.linkedin.com/developers/apps" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline">
          Open LinkedIn Developer Portal <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </details>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Important: OpenID Connect provides a limited identity profile (such as name and profile photo). LinkedIn does not automatically expose all experience, education, certifications, or member posts to ordinary apps. Keep using the reviewed LinkedIn data export below for those sections.
      </p>
    </section>
  );
}
