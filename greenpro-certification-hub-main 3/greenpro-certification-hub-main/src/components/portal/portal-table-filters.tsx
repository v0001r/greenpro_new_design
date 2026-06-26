import { useMemo } from "react";
import { Check, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { portalIos } from "@/lib/portal-ui-classes";

export type PortalFilterOption = { value: string; label: string };

export type PortalFilterFieldType =
  | "select"
  | "segmented"
  | "radio"
  | "checkbox"
  | "multiselect"
  | "searchable"
  | "date-range";

export type PortalFilterFieldConfig = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: PortalFilterOption[];
  section?: string;
  type?: PortalFilterFieldType;
  placeholder?: string;
  className?: string;
  priority?: "primary" | "advanced";
};

const CHIP_THRESHOLD = 8;

function optionLabel(options: PortalFilterOption[], value: string) {
  return options.find((o) => o.value === value)?.label ?? "All";
}

function PortalFilterChipGroup({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: string;
  options: PortalFilterOption[];
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2.5", className)}>
      <p className={portalIos.filterFieldLabel}>{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={cn(
                portalIos.filterChip,
                active && portalIos.filterChipActive
              )}
            >
              {active && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />}
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PortalFilterSelectField({
  label,
  value,
  options,
  onChange,
  placeholder = "All",
  className,
}: {
  label: string;
  value: string;
  options: PortalFilterOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const active = value !== "all";

  if (options.length <= CHIP_THRESHOLD) {
    return (
      <PortalFilterChipGroup
        label={label}
        value={value}
        options={options}
        onChange={onChange}
        className={className}
      />
    );
  }

  return (
    <div className={cn("space-y-2.5", className)}>
      <p className={portalIos.filterFieldLabel}>{label}</p>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          className={cn(
            portalIos.filterSelectTrigger,
            active && "border-[#15803D]/40 bg-[#F0FDF4] text-[#15803D]"
          )}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="z-[250] max-h-[min(280px,50vh)] rounded-xl border-black/[0.08]">
          {options.map((opt) => (
            <SelectItem
              key={opt.value}
              value={opt.value}
              className="rounded-lg text-[14px] focus:bg-[#F0FDF4] focus:text-[#15803D]"
            >
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function PortalFilterSegmentedField({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: string;
  options: PortalFilterOption[];
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <PortalFilterChipGroup
      label={label}
      value={value}
      options={options}
      onChange={onChange}
      className={className}
    />
  );
}

function ActiveFilterChips({ fields }: { fields: PortalFilterFieldConfig[] }) {
  const active = fields.filter((f) => f.value !== "all");
  if (active.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 border-b border-black/[0.05] bg-[#F0FDF4]/60 px-4 py-3">
      {active.map((field) => (
        <button
          key={field.id}
          type="button"
          onClick={() => field.onChange("all")}
          className={portalIos.filterActiveChip}
        >
          <span className="text-[#15803D]/70">{field.label}:</span>
          <span className="font-semibold text-[#15803D]">
            {optionLabel(field.options, field.value)}
          </span>
          <X className="h-3 w-3 text-[#15803D]/60" />
        </button>
      ))}
    </div>
  );
}

interface PortalFiltersPanelProps {
  fields: PortalFilterFieldConfig[];
  className?: string;
}

/** Chip-first filter panel with grouped section cards */
export function PortalFiltersPanel({ fields, className }: PortalFiltersPanelProps) {
  const sections = useMemo(() => {
    const map = new Map<string, PortalFilterFieldConfig[]>();
    for (const field of fields) {
      const key = field.section ?? "General";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(field);
    }
    return [...map.entries()];
  }, [fields]);

  if (fields.length === 0) return null;

  return (
    <div className={cn("flex flex-col", className)}>
      <ActiveFilterChips fields={fields} />

      <div className="space-y-3 px-4 py-4">
        {sections.map(([section, sectionFields]) => (
          <div key={section} className={portalIos.filterSectionCard}>
            <div className="mb-3 flex items-center gap-2">
              <span className={portalIos.filterSectionDot} />
              <p className={portalIos.filterSectionTitle}>{section}</p>
            </div>
            <div className="space-y-4">
              {sectionFields.map((field) =>
                field.type === "segmented" || field.type === "radio" ? (
                  <PortalFilterSegmentedField
                    key={field.id}
                    label={field.label}
                    value={field.value}
                    options={field.options}
                    onChange={field.onChange}
                    className={field.className}
                  />
                ) : (
                  <PortalFilterSelectField
                    key={field.id}
                    label={field.label}
                    value={field.value}
                    options={field.options}
                    onChange={field.onChange}
                    placeholder={field.placeholder}
                    className={field.className}
                  />
                )
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Shared filter option sets */
export const FILTER_ALL = { value: "all", label: "All" } as const;

export const ACTIVE_STATUS_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export const ACTIVE_STATUS_SEGMENTED: PortalFilterOption[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export const HAS_IMAGE_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "yes", label: "With image" },
  { value: "no", label: "Without image" },
];

export const HAS_MATERIALS_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "yes", label: "Has materials" },
  { value: "no", label: "No materials" },
];

export const MANUFACTURER_VERIFIED_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "verified", label: "Verified" },
  { value: "unverified", label: "Unverified" },
];

export const GPSC_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "assigned", label: "GPSC assigned" },
  { value: "missing", label: "GPSC missing" },
];

export const PAYMENT_STATUS_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Paid", label: "Paid" },
  { value: "Pending", label: "Pending" },
  { value: "Overdue", label: "Overdue" },
];

export const PAYMENT_METHOD_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Bank Transfer", label: "Bank Transfer" },
  { value: "UPI", label: "UPI" },
  { value: "Cheque", label: "Cheque" },
];

export const STANDARD_TYPE_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "GreenPro Standards", label: "GreenPro Standards" },
  { value: "GreenPro Reference Manuals", label: "Reference Manuals" },
  { value: "GreenPro Guidelines", label: "Guidelines" },
];

export const INQUIRY_READ_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
];

export const INQUIRY_SUBJECT_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Certification", label: "Certification" },
  { value: "Standards", label: "Standards" },
  { value: "General", label: "General" },
];

export const EOI_STATUS_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Submitted", label: "Submitted" },
  { value: "Under Review", label: "Under Review" },
  { value: "Approved", label: "Approved" },
  { value: "Rejected", label: "Rejected" },
  { value: "Certified", label: "Certified" },
];

export const RENEWAL_STATUS_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Active", label: "Active" },
  { value: "Expiring Soon", label: "Expiring Soon" },
  { value: "Expired", label: "Expired" },
];

export const MEMBER_STATUS_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Active", label: "Active" },
  { value: "Inactive", label: "Inactive" },
];

export const PRODUCT_CERT_STATUS_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Certified", label: "Certified" },
  { value: "Expiring Soon", label: "Expiring Soon" },
  { value: "Expired", label: "Expired" },
];

export const URN_STATUS_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Pending", label: "Pending" },
  { value: "Submitted", label: "Submitted" },
];

export const TEAM_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Leadership", label: "Leadership" },
  { value: "Technical", label: "Technical" },
  { value: "Admin", label: "Admin" },
  { value: "Operations", label: "Operations" },
];

export const GALLERY_TYPE_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Summits", label: "Summits" },
  { value: "Site Audits", label: "Site Audits" },
  { value: "Workshops", label: "Workshops" },
  { value: "Awards", label: "Awards" },
];

export const SUBSCRIBER_TOPIC_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Green Products", label: "Green Products" },
  { value: "Events", label: "Events" },
  { value: "Articles", label: "Articles" },
  { value: "Summit", label: "Summit" },
];

export const DATE_RANGE_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "year", label: "This year" },
];

export const REQUEST_TYPE_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "New certification", label: "New certification" },
  { value: "Category change", label: "Category change" },
  { value: "Document resubmit", label: "Document resubmit" },
];

export const PRODUCT_REQUEST_STATUS_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Pending", label: "Pending" },
  { value: "Under review", label: "Under review" },
];

export const TEST_RENEWAL_STATUS_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "Due for renewal", label: "Due for renewal" },
  { value: "Renewal in progress", label: "Renewal in progress" },
];

export const ROLE_ASSIGNMENT_OPTIONS: PortalFilterOption[] = [
  FILTER_ALL,
  { value: "assigned", label: "Assigned to members" },
  { value: "unassigned", label: "Unassigned" },
];

export function buildCategoryOptions(categories: string[]): PortalFilterOption[] {
  return [FILTER_ALL, ...categories.map((c) => ({ value: c, label: c }))];
}

export function buildManufacturerOptions(names: string[]): PortalFilterOption[] {
  return [FILTER_ALL, ...names.map((n) => ({ value: n, label: n }))];
}

export function buildRawMaterialOptions(materials: string[]): PortalFilterOption[] {
  return [FILTER_ALL, ...materials.map((m) => ({ value: m, label: m }))];
}
