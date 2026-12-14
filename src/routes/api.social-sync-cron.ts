import { createFileRoute } from "@tanstack/react-router";
import { handleSocialSyncCron } from "@/lib/social-sync.server";

export const Route = createFileRoute("/api/social-sync-cron")({
  server: {
    handlers: {
      GET: async ({ request }) => handleSocialSyncCron(request),
    },
  },
});
