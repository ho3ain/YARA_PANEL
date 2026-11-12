import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const port = Number.parseInt(process.env.PORT || "", 10) || 3001;

// Vite replacement for the former CRA toolchain. The panel keeps its
// existing public contracts: port 3001, production files in `build/`,
// generated JS/CSS/media below `build/static/`, and production source maps.
// `REACT_APP_` remains an accepted environment prefix only as a migration
// alias for existing deployments; `VITE_API_URL` is the canonical setting.
export default defineConfig({
  plugins: [
    react({
      // A few pre-existing component modules use JSX with a `.js` suffix.
      include: /\.(?:js|jsx)$/,
    }),
  ],
  envPrefix: ["VITE_", "REACT_APP_"],
  // CRA/Babel accepted JSX in `.js` files (the entry point and a few existing
  // components use that convention). Teach Vite's production esbuild pass the
  // same source convention instead of renaming application modules.
  esbuild: {
    loader: "jsx",
    include: /src\/.*\.jsx?$/,
    exclude: [],
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        ".js": "jsx",
      },
    },
  },
  resolve: {
    extensions: [".mjs", ".js", ".jsx", ".json"],
  },
  server: {
    host: true,
    // Match the former dev-server behaviour behind local/reverse proxies.
    allowedHosts: true,
    port,
    strictPort: true,
    // Optional same-origin development proxy: browsers must never contact the
    // sandbox's loopback address. Production still requires its real origin.
    ...(process.env.DEV_API_PROXY_TARGET ? { proxy: { "/api": {
      target: process.env.DEV_API_PROXY_TARGET,
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, ""),
    } } } : {}),
  },
  preview: {
    host: true,
    allowedHosts: true,
    port,
    strictPort: true,
  },
  build: {
    outDir: "build",
    assetsDir: "static",
    sourcemap: true,
    // The CRA baseline was one 1.34 MB entry chunk. Hold the warning line
    // just above that established artifact instead of changing the app's
    // loading/chunking behaviour during a tooling-only migration.
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        entryFileNames: "static/js/main.[hash].js",
        chunkFileNames: "static/js/[name].[hash].js",
        assetFileNames: (assetInfo) => {
          const assetName = assetInfo.names?.[0] || assetInfo.name || "";
          return assetName.endsWith(".css")
            ? "static/css/main.[hash][extname]"
            : "static/media/[name].[hash][extname]";
        },
      },
    },
  },
});
