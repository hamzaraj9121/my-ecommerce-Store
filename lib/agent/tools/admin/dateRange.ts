import { z } from "zod";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_RANGE_DAYS = 366;
const TIME_ZONE = "Asia/Karachi";

function isValidLocalDate(value: string) {
  if (!DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export const localDateSchema = z
  .string()
  .regex(DATE_PATTERN, "Use a YYYY-MM-DD date.")
  .refine(isValidLocalDate, "Use a valid calendar date.");

export const reportPeriodSchema = z
  .object({
    period: z.enum(["today", "yesterday", "this_week", "this_month", "custom"]),
    startDate: localDateSchema.optional(),
    endDate: localDateSchema.optional(),
  })
  .refine(
    ({ period, startDate, endDate }) =>
      period === "custom" ? Boolean(startDate && endDate) : !startDate && !endDate,
    {
      message: "Custom periods require both startDate and endDate; other periods must omit them.",
    }
  );

export type ReportPeriodInput = z.infer<typeof reportPeriodSchema>;

export interface ResolvedDateRange {
  start: Date;
  endExclusive: Date;
  startDate: string;
  endDate: string;
}

function addCalendarDays(value: string, days: number) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function localMidnightToUtc(value: string) {
  return new Date(`${value}T00:00:00+05:00`);
}

export function resolveDateRange(startDate: string, endDate: string): ResolvedDateRange {
  if (!isValidLocalDate(startDate) || !isValidLocalDate(endDate)) {
    throw new RangeError("Date range must use valid YYYY-MM-DD dates.");
  }

  const startDay = Date.parse(`${startDate}T00:00:00.000Z`);
  const endDay = Date.parse(`${endDate}T00:00:00.000Z`);
  const rangeDays = (endDay - startDay) / 86_400_000 + 1;
  if (rangeDays < 1) {
    throw new RangeError("The end date must be on or after the start date.");
  }
  if (rangeDays > MAX_RANGE_DAYS) {
    throw new RangeError(`Date ranges cannot exceed ${MAX_RANGE_DAYS} days.`);
  }

  return {
    start: localMidnightToUtc(startDate),
    endExclusive: localMidnightToUtc(addCalendarDays(endDate, 1)),
    startDate,
    endDate,
  };
}

function getTodayInKarachi(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) {
    throw new Error("Unable to determine the current date in Asia/Karachi.");
  }
  return `${year}-${month}-${day}`;
}

export function resolveReportPeriod(input: ReportPeriodInput, now = new Date()) {
  const today = getTodayInKarachi(now);
  let startDate: string;
  let endDate: string;

  switch (input.period) {
    case "today":
      startDate = today;
      endDate = today;
      break;
    case "yesterday":
      startDate = addCalendarDays(today, -1);
      endDate = startDate;
      break;
    case "this_week": {
      const weekday = new Date(`${today}T00:00:00.000Z`).getUTCDay();
      startDate = addCalendarDays(today, -((weekday + 6) % 7));
      endDate = today;
      break;
    }
    case "this_month":
      startDate = `${today.slice(0, 7)}-01`;
      endDate = today;
      break;
    case "custom":
      if (!input.startDate || !input.endDate) {
        throw new RangeError("Custom periods require startDate and endDate.");
      }
      startDate = input.startDate;
      endDate = input.endDate;
      break;
  }

  return resolveDateRange(startDate, endDate);
}
