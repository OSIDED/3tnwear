import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Route-based code splitting is done with React.lazy in App.jsx.
//
// Phone testing:
//   - Same Wi-Fi:      npm run dev:lan      then open http://<your-PC-IP>:5173 on the phone
//   - VS Code tunnel:  npm run dev:tunnel   then open the forwarded https address (port visibility: Public)
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {   
    host: true, // listen on the network, not just localhost
    allowedHosts: true, // accept tunnel hostnames (*.devtunnels.ms etc.)
    // Through an https tunnel the live-reload socket must use wss on port 443.
    hmr: mode === "tunnel" ? { protocol: "wss", clientPort: 443 } : undefined,
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom", "react-router-dom"],
          motion: ["framer-motion", "gsap"],
          data: ["@supabase/supabase-js", "@tanstack/react-query"],
        },
      },
    },
  },
}));
