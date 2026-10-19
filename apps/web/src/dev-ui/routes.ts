import { type AnyRoute, createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { flags } from "../flags.js";
import { rootRoute } from "../routes/__root.js";

export const DEV_GALLERY_PATH = "/dev/ui";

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
    ]
  : [];
