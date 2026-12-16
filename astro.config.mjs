import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://rnit.co",
  output: "static",
  adapter: cloudflare({
    imageService: "passthrough",
  }),
  session: false,
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
