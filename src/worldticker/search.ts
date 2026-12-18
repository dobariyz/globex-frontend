import { z } from "zod";

// What the page address remembers, so a view can be shared as a link.
export const marketSearchDefaults = {
  view: "3d",
  market: "all",
  region: "all",
  perf: "all",
  vol: "all",
  q: "",
  sel: "",
};

export const marketSearchSchema = z.object({
  view: z.string().default("3d").catch("3d"),
  market: z.string().default("all").catch("all"),
  region: z.string().default("all").catch("all"),
  perf: z.string().default("all").catch("all"),
  vol: z.string().default("all").catch("all"),
  q: z.coerce.string().default("").catch(""),
  sel: z.coerce.string().default("").catch(""),
});

export type MarketSearch = z.infer<typeof marketSearchSchema>;
