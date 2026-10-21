import { type AnyRoute, createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { flags } from "../flags.js";
import { rootRoute } from "../routes/__root.js";

export const DEV_GALLERY_PATH = "/dev/ui";
/** SessionLayout inside the real shell (chrome hidden), for the e2e tests and design reviews. */
export const DEV_SESSION_PATH = "/dev/session";
/** The WS-03 feedback component fed by real grader output for gold-set answers. */
export const DEV_FEEDBACK_PATH = "/dev/feedback";

/**
 * The component gallery (WS-01). Not a feature: it has no FeatureManifest, never appears in the nav, and its code
 * is a separate chunk loaded on the first visit. See flags.devGallery for where it exists.
 */
export const devRoutes: AnyRoute[] = flags.devGallery
  ? [
      createRoute({
        getParentRoute: () => rootRoute,
        path: DEV_GALLERY_PATH,
        component: lazyRouteComponent(() => import("./GalleryPage.js"), "GalleryPage"),
      }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: DEV_SESSION_PATH,
        component: lazyRouteComponent(() => import("./SessionDemoPage.js"), "SessionDemoPage"),
      }),
      // WS-03: the feedback component with real grader output (apps/web/src/features/feedback/demo).
      createRoute({
        getParentRoute: () => rootRoute,
        path: DEV_FEEDBACK_PATH,
        component: lazyRouteComponent(
          () => import("../features/feedback/demo/FeedbackDemoPage.js"),
          "FeedbackDemoPage",
        ),
      }),
    ]
  : [];
