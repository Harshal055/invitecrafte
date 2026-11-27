import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    preserveSymlinks: true,
    alias: {
      "@shared-types": path.resolve(__dirname, "../packages/shared-types"),
      "@design-engine": path.resolve(__dirname, "../packages/design-engine"),
      "@api-client": path.resolve(__dirname, "../packages/api-client"),
    },
  },
  server: {
    host: true,
    port: 5173,
    fs: {
      allow: [".."],
    },
  },
});
