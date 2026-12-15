import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react-vendor",
              test: new RegExp(String.raw`node_modules[/\\](react|react-dom|scheduler)[/\\]`),
              priority: 30,
              minSize: 12_000,
            },
            {
              name: "ui-vendor",
              test: new RegExp(String.raw`node_modules[/\\](@radix-ui|lucide-react|sonner|vaul)[/\\]`),
              priority: 20,
              minSize: 20_000,
            },
            {
              name: "other-vendor",
              test: new RegExp(String.raw`node_modules[/\\]`),
              priority: 1,
              minSize: 25_000,
              maxSize: 220_000,
            },
          ],
        },
      },
    },
  },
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