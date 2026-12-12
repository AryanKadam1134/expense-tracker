import { defineConfig, type PluginOption } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { visualizer } from "rollup-plugin-visualizer";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    visualizer({
      filename: "stats.html",
      open: true,
      gzipSize: true,
      brotliSize: true,
      template: "treemap",
    }) as PluginOption,
  ],
  server: {
    host: true,
    port: 5173,
    hmr: {
      // set this to the host IP (the address other clients will use)
      protocol: "ws",
    },
  },
});
