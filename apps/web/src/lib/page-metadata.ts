import type { Metadata } from "next";
import { getRouteTitle } from "@/config/routes";

/**
 * Page metadata for a route in the route config: its tab title comes from
 * the same labels as the sidebar and breadcrumbs ("Leads · Nomow"). A route
 * missing from the config keeps the default title, "Nomow".
 */
export function routeMetadata(href: string): Metadata {
  const title = getRouteTitle(href);
  return title ? { title } : {};
}
