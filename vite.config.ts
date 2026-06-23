import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base ("./") keeps asset URLs working when the site is served from a
// GitHub Pages project subpath (e.g. https://you.github.io/quoter/).
export default defineConfig({
  base: "./",
  plugins: [react()],
  // Local-dev convenience: expose a plain GEMINI_API_KEY from the shell verbatim
  // as a build-time constant. GitHub Actions won't have this set, so the public
  // Pages build embeds an empty string — the deployed app uses the Settings key.
  define: {
    __GEMINI_KEY__: JSON.stringify(process.env.GEMINI_API_KEY ?? ""),
  },
});
