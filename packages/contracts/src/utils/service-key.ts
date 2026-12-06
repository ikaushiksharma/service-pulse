import type { ServiceIdentity } from "../types/dashboard.js";

export const serviceKey = ({ service, region }: ServiceIdentity) =>
  `${service}/${region}`;
