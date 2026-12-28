import { fileURLToPath } from "node:url";

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Local preview against live data (dev server only):
//   DZ_DEV_PROXY=1 DATAZONE_HOST=https://<your-host> DATAZONE_API_KEY=… npx vite
// The key is added in this Node process and never reaches the browser or the bundle. Every request runs as you:
// never combine it with --host.
function devProxy() {
  if (process.env.DZ_DEV_PROXY !== "1") return undefined;
  return {
    "/api": {
      target: `${process.env.DATAZONE_HOST}/api/v1`,
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, ""),
      headers: { "x-api-key": process.env.DATAZONE_API_KEY || "" },
    },
  };
}

// Never set `base` here: the builder passes it, per app and per branch.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { proxy: devProxy() },
  preview: { proxy: {} }, // otherwise it inherits server.proxy
});
