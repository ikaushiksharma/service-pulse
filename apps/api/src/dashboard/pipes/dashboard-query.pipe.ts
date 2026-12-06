import {
  BadRequestException,
  Inject,
  Injectable,
  type PipeTransform,
} from "@nestjs/common";
import type { Filters } from "@service-pulse/contracts";
import type { Dataset } from "../../usage/types/usage.js";
import { USAGE_DATASET } from "../../usage/usage-dataset.provider.js";
import { InvalidFilters, parseFilters } from "../dto/dashboard-query.js";

@Injectable()
export class DashboardQueryPipe implements PipeTransform<unknown, Filters> {
  constructor(@Inject(USAGE_DATASET) private readonly dataset: Dataset) {}

  transform(value: unknown): Filters {
    try {
      return parseFilters(value, this.dataset.metadata);
    } catch (error) {
      if (error instanceof InvalidFilters) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }
}
