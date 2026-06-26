import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DashboardSelect } from "./dashboard-chart-card";

export const YEAR_OPTIONS = ["2026", "2025", "2024", "2023"];
export const MONTH_OPTIONS = [
  "All Months",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
export const WEEK_OPTIONS = ["All Weeks", "Week 1", "Week 2", "Week 3", "Week 4"];

export type PeriodFilter = {
  year: string;
  month: string;
  week: string;
};

export const DEFAULT_PERIOD: PeriodFilter = {
  year: "2026",
  month: "All Months",
  week: "All Weeks",
};

export type DateRangeFilter = {
  from: string;
  to: string;
};

export function PeriodFilters({
  value,
  onChange,
}: {
  value: PeriodFilter;
  onChange: (v: PeriodFilter) => void;
}) {
  return (
    <>
      <DashboardSelect
        options={YEAR_OPTIONS}
        value={value.year}
        onChange={(year) => onChange({ ...value, year })}
      />
      <DashboardSelect
        options={MONTH_OPTIONS}
        value={value.month}
        onChange={(month) => onChange({ ...value, month })}
      />
      <DashboardSelect
        options={WEEK_OPTIONS}
        value={value.week}
        onChange={(week) => onChange({ ...value, week })}
      />
    </>
  );
}

export function DateRangeFilters({
  value,
  onChange,
}: {
  value: DateRangeFilter;
  onChange: (v: DateRangeFilter) => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div>
        <Label className="text-[11px] text-[#8E8E93]">From</Label>
        <Input
          type="date"
          value={value.from}
          onChange={(e) => onChange({ ...value, from: e.target.value })}
          className="mt-1 h-8 w-[9.5rem] rounded-lg border-black/[0.08] text-[12px]"
        />
      </div>
      <div>
        <Label className="text-[11px] text-[#8E8E93]">To</Label>
        <Input
          type="date"
          value={value.to}
          onChange={(e) => onChange({ ...value, to: e.target.value })}
          className="mt-1 h-8 w-[9.5rem] rounded-lg border-black/[0.08] text-[12px]"
        />
      </div>
    </div>
  );
}

/** Scale mock data by period selection */
export function periodScale(period: PeriodFilter): number {
  let scale = 1;
  if (period.year === "2025") scale *= 0.88;
  if (period.year === "2024") scale *= 0.75;
  if (period.year === "2023") scale *= 0.62;
  if (period.month !== "All Months") scale *= 0.28;
  if (period.week !== "All Weeks") scale *= 0.12;
  return scale;
}

export function dateRangeScale(range: DateRangeFilter): number {
  if (!range.from && !range.to) return 1;
  return 0.85;
}
