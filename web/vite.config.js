import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

function escapeAttr(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function invitecraftOgDevPlugin() {
  return {
    name: "invitecraft-og-dev",
    transformIndexHtml: {
      order: "pre",
      async handler(html, ctx) {
        const reqUrl = ctx.originalUrl || "";
        if (!reqUrl.startsWith("/i/") && !reqUrl.startsWith("/e/")) return html;
        try {
          const apiOrigin = process.env.VITE_API_URL || "http://localhost:8081";
          const res = await fetch(
            `${apiOrigin}/api/v1/public/og-meta?path=${encodeURIComponent(reqUrl)}`,
            { signal: AbortSignal.timeout(300) }
          );
          if (!res.ok) return html;
          const { meta } = await res.json();
          if (!meta) return html;

          const safeTitle = escapeAttr(meta.title);
          const safeDesc = escapeAttr(meta.description);
          const safeImg = escapeAttr(meta.image || "/og-card.svg");
          const block = [
            `<meta property="og:type" content="website" />`,
            `<meta property="og:site_name" content="InviteCraft" />`,
            `<meta property="og:title" content="${safeTitle}" />`,
            `<meta property="og:description" content="${safeDesc}" />`,
            `<meta property="og:image" content="${safeImg}" />`,
            `<meta name="twitter:card" content="summary_large_image" />`,
            `<meta name="twitter:title" content="${safeTitle}" />`,
            `<meta name="twitter:description" content="${safeDesc}" />`,
          ].join("\n    ");

          return html
            .replace(/<title>.*?<\/title>/is, `<title>${safeTitle}</title>`)
            .replace(/<!--\s*OG_META_START\s*-->[\s\S]*?<!--\s*OG_META_END\s*-->/i, block);
        } catch {
          return html;
        }
      },
    },
  };
}

export default defineConfig({
  plugins: [invitecraftOgDevPlugin(), react(), tailwindcss()],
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
