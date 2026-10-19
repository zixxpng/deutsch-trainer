import type { FeatureManifest } from "@dt/core";
import { createRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "../../app/PlaceholderPage.js";
import { rootRoute } from "../../routes/__root.js";

function FeedbackPage() {
  return <PlaceholderPage title="Feedback" lead="Rückmeldung zu deinen Antworten und Texten." />;
}

const route = createRoute({ getParentRoute: () => rootRoute, path: "/feedback", component: FeedbackPage });

export const feedbackFeature: FeatureManifest = {
  id: "feedback",
  nav: { label: "Feedback", icon: "MessageSquare", order: 11, placement: "menu" },
  routes: [route],
};
