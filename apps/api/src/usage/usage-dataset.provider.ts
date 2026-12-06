import { readFileSync } from "node:fs";
import type { FactoryProvider } from "@nestjs/common";
import { usageDatasetPath } from "../config/paths.js";
import type { Dataset } from "./types/usage.js";
import { normalizeUsage } from "./utils/normalize-usage.js";

export const USAGE_DATASET = Symbol("USAGE_DATASET");

export function loadDataset(): Dataset {
  const source: unknown = JSON.parse(readFileSync(usageDatasetPath, "utf8"));
  return normalizeUsage(source);
}

export const usageDatasetProvider: FactoryProvider<Dataset> = {
  provide: USAGE_DATASET,
  useFactory: loadDataset,
};
