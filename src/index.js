import React from "react";
import ReactDOM from "react-dom/client";

import AppRouter from "./router";
import { AuthProvider } from "./context/AuthContext";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./app/queryClient";
import DesignSystemProvider from "./app/DesignSystemProvider";

import "./index.css";
import { installGlobalDiagnostics } from "./api/diagnostics";

// OPS-124.6: global JS errors + unhandled rejections become diagnostic
// events (bounded local buffer; render crashes report via ErrorBoundary).
installGlobalDiagnostics();

const root = ReactDOM.createRoot(
  document.getElementById("root")
);

root.render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <DesignSystemProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </DesignSystemProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
