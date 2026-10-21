import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import React from "react";
import ReactDOM from "react-dom/client";
import { startComfort } from "./app/ComfortSettings.js";
import { pageTransitionTypes } from "./app/transitions.js";
import { createAppRouter } from "./features/registry.js";
import "@dt/ui/fonts.css";
import "./styles/index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      refetchOnWindowFocus: false,
    },
  },
});

const router = createAppRouter();

const rootElement = document.getElementById("root");
if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        {/* Page transitions through the View Transitions API where it exists (see app/transitions.ts). */}
        <RouterProvider router={router} defaultViewTransition={{ types: pageTransitionTypes }} />
      </QueryClientProvider>
    </React.StrictMode>,
  );
}

// Comfort settings from the device's settings table (the pre-paint script already applied the mirrored values).
startComfort();
