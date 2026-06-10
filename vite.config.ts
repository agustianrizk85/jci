import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import hercules from "@usehercules/vite";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  server: {
    host: "0.0.0.0",
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
    allowedHosts: true,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), tailwindcss(), hercules()],
  resolve: {
    alias: {
      "convex/react": path.resolve(__dirname, "./src/lib/convex-react-shim.tsx"),
      "convex/values": path.resolve(__dirname, "./src/lib/convex-values-shim.ts"),
      "@/convex": path.resolve(__dirname, "./src/lib/convex-api-shim"),
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
  },
});
