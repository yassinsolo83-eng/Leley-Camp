"use client";

import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { apiVersion, dataset, projectId } from "./lib/sanity/env";
import { schemaTypes, SINGLETONS } from "./sanity/schemaTypes";
import { structure } from "./sanity/structure";
import { loadMenuAction } from "./sanity/components/loadMenuAction";
import { BookingsTool } from "./sanity/components/BookingsTool";
import { withPreviousSlug } from "./sanity/components/cabinPublishAction";

export default defineConfig({
  name: "leley-camp",
  title: "Leley Camp",
  basePath: "/studio",
  projectId,
  dataset,
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: apiVersion })],
  tools: (prev) => [...prev, { name: "bookings", title: "Bookings", component: BookingsTool }],
  schema: {
    types: schemaTypes,
    // Singletons can't be created from the "+" menu.
    templates: (templates) => templates.filter(({ schemaType }) => !SINGLETONS.includes(schemaType)),
  },
  document: {
    // Singletons can only be published or reverted, never duplicated or deleted.
    actions: (actions, { schemaType }) =>
      SINGLETONS.includes(schemaType)
        ? [...(schemaType === "menu" ? [loadMenuAction] : []), ...actions.filter(({ action }) => action && ["publish", "discardChanges", "restore"].includes(action))]
        : schemaType === "cabin"
          ? actions.map((a) => (a.action === "publish" ? withPreviousSlug(a) : a))
          : actions,
  },
});
