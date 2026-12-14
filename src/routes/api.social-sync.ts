import { createFileRoute } from "@tanstack/react-router";
import { handleSocialSyncApi } from "@/lib/social-sync.server";

export const Route = createFileRoute("/api/social-sync")({
  server: {
    handlers: {
      GET: async ({ request }) => handleSocialSyncApi(request),
      POST: async ({ request }) => handleSocialSyncApi(request),
    },
  },
});
