const dateShort = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const dateLong = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const dates = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const asDate = (value: string) => new Date(`${value}T00:00:00Z`);
export const shortDate = (value: string) => dateShort.format(asDate(value));
export const longDate = (value: string) => dateLong.format(asDate(value));
export const rangeLabel = (from: string, to: string) =>
  dates.formatRange(asDate(from), asDate(to));
export const count = (value: number) => number.format(value);
export const shortCount = (value: number) => compact.format(value);
export const currency = (value: number | null) =>
  value === null ? "—" : money.format(value);
export const rate = (value: number | null) =>
  value === null ? "—" : `${value.toFixed(2)}%`;
export const latency = (value: number | null) =>
  value === null ? "—" : `${number.format(value)} ms`;
export const dateSpan = (from: string, to: string) =>
  `${shortDate(from)} to ${shortDate(to)}`;
