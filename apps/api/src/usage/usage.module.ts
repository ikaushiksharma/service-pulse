import { Module } from "@nestjs/common";
import {
  USAGE_DATASET,
  usageDatasetProvider,
} from "./usage-dataset.provider.js";

@Module({
  providers: [usageDatasetProvider],
  exports: [USAGE_DATASET],
})
export class UsageModule {}
