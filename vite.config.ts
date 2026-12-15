import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  // Let Rolldown build its dependency graph without manually grouping every
  // node_modules package into shared vendor chunks. The previous broad groups
  // produced circular imports between generated vendor chunks at runtime.
  plugins: [
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tailwindcss(),
    tanstackStart({
      // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
      server: { entry: "server" },
    }),
    // Nitro is the deployment adapter Vercel looks for to auto-detect and
    // build TanStack Start apps with zero extra config.
    nitro(),
    viteReact(),
  ],
});
