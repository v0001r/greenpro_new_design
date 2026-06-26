"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as ReactDOM from "react-dom";
import { FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { LockedFormField } from "@/components/ui/LockedFormField";
import {
  SingleSelectDropdown,
  type SingleSelectOption,
} from "@/components/ui/filters/SingleSelectDropdown";
import { DatePickerField } from "@/components/ui/DatePickerField";
import { cn } from "@/lib/cn";
import { fetchStatesByCountryId, searchCountryByName } from "@/lib/geographyApi";
import { listAdminUrnSiteVisitPlantOptions } from "@/lib/urnSiteVisitsApi";
import {
  findUrnSiteVisitPlantOption,
  getSiteVisitAddressFieldError,
  getSiteVisitAuditDateFieldError,
  getSiteVisitConductedByFieldError,
  getSiteVisitFormFieldErrors,
  parseUrnSiteVisitDateDisplayInput,
  SITE_VISIT_ADDRESS_INPUT_MAX_LENGTH,
  SITE_VISIT_CITY_INPUT_MAX_LENGTH,
  SITE_VISIT_CONDUCTED_BY_INPUT_MAX_LENGTH,
  todayLocalDateInputValue,
  type SiteVisitAddressField,
  type SiteVisitAuditField,
  type SiteVisitFieldErrors,
  type SiteVisitLocationField,
  type UrnSiteVisitInput,
  type UrnSiteVisitPlantOption,
} from "@/lib/urnSiteVisits";
import { countries } from "@/utils/countries";

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";
const fieldErrorTextClass = "mt-1 text-sm text-red-600 dark:text-red-400";
const drawerSelectLabelClass = labelClass;
const inputErrorClass =
  "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500 dark:focus:border-red-500 dark:focus:ring-red-500";

function RequiredMark() {
  return (
    <span className="ml-1 text-red-500" aria-hidden="true">
      *
    </span>
  );
}

const COUNTRY_SELECT_OPTIONS: SingleSelectOption[] = [
  { value: "", label: "Select country" },
  ...countries.map((c) => ({ value: c.name, label: c.name })),
];

const EMPTY_STATE_OPTION: SingleSelectOption = { value: "", label: "Select state" };
const AUDIT_TYPE_OPTIONS: SingleSelectOption[] = [
  { value: "", label: "Select audit type" },
  { value: "ONSITE", label: "ONSITE" },
  { value: "OFFSITE", label: "OFFSITE" },
];

const SITE_VISIT_ADDRESS_FIELDS = ["addressLine1", "addressLine2", "city"] as const;
const SITE_VISIT_CHANGE_VALIDATED_FIELDS = [
  ...SITE_VISIT_ADDRESS_FIELDS,
  "conductedBy",
  "auditConductedOn",
] as const;

type SiteVisitChangeValidatedField = (typeof SITE_VISIT_CHANGE_VALIDATED_FIELDS)[number];

function isSiteVisitChangeValidatedField(field: string): field is SiteVisitChangeValidatedField {
  return (SITE_VISIT_CHANGE_VALIDATED_FIELDS as readonly string[]).includes(field);
}

function DrawerPortal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return ReactDOM.createPortal(children, document.body);
}

function SiteVisitFormFields({
  urnNo,
  drawerOpen,
  form,
  onChange,
  disabled,
  mode,
  fieldErrors,
  onClearFieldError,
  onAddressFieldChange,
  onConductedByChange,
  onAuditDateChange,
}: {
  urnNo: string;
  drawerOpen: boolean;
  form: UrnSiteVisitInput;
  onChange: (next: UrnSiteVisitInput) => void;
  disabled?: boolean;
  mode: "add" | "edit";
  fieldErrors: SiteVisitFieldErrors;
  onClearFieldError: (field: SiteVisitLocationField | SiteVisitAuditField) => void;
  onAddressFieldChange: (field: SiteVisitAddressField, value: string) => void;
  onConductedByChange: (value: string) => void;
  onAuditDateChange: (isoDate: string) => void;
}) {
  const showRequired = true;
  const showAuditRequired = mode === "edit";
  const set = (patch: Partial<UrnSiteVisitInput>) => onChange({ ...form, ...patch });
  const [plantOptions, setPlantOptions] = useState<UrnSiteVisitPlantOption[]>([]);
  const [plantsLoading, setPlantsLoading] = useState(false);
  const [stateOptions, setStateOptions] = useState<SingleSelectOption[]>([EMPTY_STATE_OPTION]);
  const [statesLoading, setStatesLoading] = useState(false);

  const auditDateValue = useMemo(() => {
    const stored = (form.auditConductedOn ?? "").trim();
    if (!stored) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(stored)) return stored;
    return parseUrnSiteVisitDateDisplayInput(stored);
  }, [form.auditConductedOn]);

  useEffect(() => {
    let cancelled = false;
    const trimmedUrn = urnNo.trim();
    if (!drawerOpen || !trimmedUrn) {
      if (!drawerOpen) setPlantOptions([]);
      return;
    }
    void (async () => {
      setPlantsLoading(true);
      try {
        const options = await listAdminUrnSiteVisitPlantOptions(trimmedUrn);
        if (!cancelled) setPlantOptions(options);
      } catch {
        if (!cancelled) setPlantOptions([]);
      } finally {
        if (!cancelled) setPlantsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [urnNo, drawerOpen]);

  const plantSelectOptions = useMemo((): SingleSelectOption[] => {
    const base: SingleSelectOption[] = [{ value: "", label: "Select plant name" }];
    const seen = new Set<string>();
    for (const plant of plantOptions) {
      const value = plant.plantName.trim();
      if (!value || seen.has(value.toLowerCase())) continue;
      seen.add(value.toLowerCase());
      base.push({ value, label: plant.label.trim() || value });
    }
    const current = form.name.trim();
    if (current && !seen.has(current.toLowerCase())) {
      base.push({ value: current, label: `${current} (saved)` });
    }
    return base;
  }, [plantOptions, form.name]);

  const matchedPlant = useMemo(
    () => findUrnSiteVisitPlantOption(plantOptions, form.name),
    [plantOptions, form.name]
  );
  const plantLocationLocked = Boolean(matchedPlant);

  const applyPlantSelection = (plantName: string) => {
    onClearFieldError("name");
    if (!plantName.trim()) {
      set({ name: "" });
      return;
    }
    const match = findUrnSiteVisitPlantOption(plantOptions, plantName);
    if (!match) {
      set({ name: plantName });
      return;
    }
    const patch: Partial<UrnSiteVisitInput> = { name: match.plantName };
    if (match.plantLocation.trim()) {
      patch.addressLine1 = match.plantLocation.trim();
      onClearFieldError("addressLine1");
    }
    if (match.city.trim()) {
      patch.city = match.city.trim();
      onClearFieldError("city");
    }
    if (match.stateName.trim()) {
      patch.state = match.stateName.trim();
      onClearFieldError("state");
    }
    if (match.countryName.trim()) {
      patch.country = match.countryName.trim();
      onClearFieldError("country");
    }
    set(patch);
  };

  const plantSelectDisabled =
    Boolean(disabled) || plantsLoading || (plantOptions.length === 0 && !form.name.trim());

  useEffect(() => {
    let cancelled = false;
    const countryName = form.country.trim();

    if (!countryName) {
      setStateOptions([EMPTY_STATE_OPTION]);
      return;
    }

    void (async () => {
      setStatesLoading(true);
      try {
        const country = await searchCountryByName(countryName);
        if (cancelled) return;
        if (!country?._id) {
          setStateOptions([EMPTY_STATE_OPTION]);
          return;
        }
        const states = await fetchStatesByCountryId(country._id);
        if (cancelled) return;
        const mapped = states
          .map((s) => ({ value: s.name, label: s.name }))
          .sort((a, b) => a.label.localeCompare(b.label));
        const savedState = form.state.trim();
        const options: SingleSelectOption[] = [EMPTY_STATE_OPTION, ...mapped];
        if (savedState && !options.some((o) => o.value === savedState)) {
          options.push({ value: savedState, label: savedState });
        }
        setStateOptions(options);
      } catch {
        if (!cancelled) setStateOptions([EMPTY_STATE_OPTION]);
      } finally {
        if (!cancelled) setStatesLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [form.country]);

  const stateSelectDisabled = disabled || !form.country.trim() || statesLoading;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1 sm:col-span-2">
        <SingleSelectDropdown
          id="sv-name"
          label="Plant name:"
          labelClassName={drawerSelectLabelClass}
          variant="form"
          required={showRequired}
          value={form.name}
          onChange={(name) => applyPlantSelection(name)}
          options={plantSelectOptions}
          searchable
          searchPlaceholder={plantsLoading ? "Loading plants…" : "Search plant name..."}
          listScroll="scroll"
          dropdownPosition="viewport"
          disabled={plantSelectDisabled}
          errorMessage={fieldErrors.name}
          className={plantSelectDisabled ? "pointer-events-none opacity-60" : undefined}
        />
        {!plantsLoading && plantOptions.length === 0 ? (
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
            No manufacturing plants are registered for this URN yet. Add plants under product registration first.
          </p>
        ) : null}
      </div>
      <div className="space-y-1 sm:col-span-2">
        {plantLocationLocked ? (
          <LockedFormField
            id="sv-address1"
            label="Address line 1:"
            value={form.addressLine1}
            required={showRequired}
            labelClassName={labelClass}
            title="Auto-filled from the selected plant"
          />
        ) : (
          <>
            <label htmlFor="sv-address1" className={labelClass}>
              Address line 1:{showRequired ? <RequiredMark /> : null}
            </label>
            <input
              id="sv-address1"
              type="text"
              value={form.addressLine1}
              maxLength={SITE_VISIT_ADDRESS_INPUT_MAX_LENGTH}
              onChange={(e) => onAddressFieldChange("addressLine1", e.target.value)}
              placeholder="Address line 1"
              disabled={disabled}
              aria-invalid={!!fieldErrors.addressLine1}
              aria-describedby={fieldErrors.addressLine1 ? "sv-address1-error" : undefined}
              className={cn(
                inputClass,
                fieldErrors.addressLine1 && inputErrorClass,
                disabled && "cursor-not-allowed opacity-60"
              )}
            />
          </>
        )}
        {fieldErrors.addressLine1 ? (
          <p id="sv-address1-error" className={fieldErrorTextClass} role="alert">
            {fieldErrors.addressLine1}
          </p>
        ) : null}
      </div>
      <div className="space-y-1 sm:col-span-2">
        <label htmlFor="sv-address2" className={labelClass}>
          Address line 2 (optional):
        </label>
        <input
          id="sv-address2"
          type="text"
          value={form.addressLine2 ?? ""}
          maxLength={SITE_VISIT_ADDRESS_INPUT_MAX_LENGTH}
          onChange={(e) => onAddressFieldChange("addressLine2", e.target.value)}
          placeholder="Address line 2 (optional)"
          disabled={disabled}
          aria-invalid={!!fieldErrors.addressLine2}
          aria-describedby={fieldErrors.addressLine2 ? "sv-address2-error" : undefined}
          className={cn(
            inputClass,
            fieldErrors.addressLine2 && inputErrorClass,
            disabled && "cursor-not-allowed opacity-60"
          )}
        />
        {fieldErrors.addressLine2 ? (
          <p id="sv-address2-error" className={fieldErrorTextClass} role="alert">
            {fieldErrors.addressLine2}
          </p>
        ) : null}
      </div>
      <div className="space-y-1">
        {plantLocationLocked ? (
          <LockedFormField
            id="sv-city"
            label="City:"
            value={form.city}
            required={showRequired}
            labelClassName={labelClass}
            title="Auto-filled from the selected plant"
          />
        ) : (
          <>
            <label htmlFor="sv-city" className={labelClass}>
              City:{showRequired ? <RequiredMark /> : null}
            </label>
            <input
              id="sv-city"
              type="text"
              value={form.city}
              maxLength={SITE_VISIT_CITY_INPUT_MAX_LENGTH}
              onChange={(e) => onAddressFieldChange("city", e.target.value)}
              placeholder="City"
              disabled={disabled}
              aria-invalid={!!fieldErrors.city}
              aria-describedby={fieldErrors.city ? "sv-city-error" : undefined}
              className={cn(
                inputClass,
                fieldErrors.city && inputErrorClass,
                disabled && "cursor-not-allowed opacity-60"
              )}
            />
          </>
        )}
        {fieldErrors.city ? (
          <p id="sv-city-error" className={fieldErrorTextClass} role="alert">
            {fieldErrors.city}
          </p>
        ) : null}
      </div>
      <div className="space-y-1">
        {plantLocationLocked ? (
          <LockedFormField
            id="sv-country"
            label="Country:"
            value={form.country}
            required={showRequired}
            labelClassName={labelClass}
            title="Auto-filled from the selected plant"
          />
        ) : (
          <SingleSelectDropdown
            id="sv-country"
            label="Country:"
            labelClassName={drawerSelectLabelClass}
            variant="form"
            required={showRequired}
            value={form.country}
            onChange={(country) => {
              onClearFieldError("country");
              onClearFieldError("state");
              set({ country, state: "" });
            }}
            options={COUNTRY_SELECT_OPTIONS}
            searchable
            searchPlaceholder="Search country..."
            listScroll="scroll"
            dropdownPosition="viewport"
            disabled={disabled}
            errorMessage={fieldErrors.country}
            className={disabled ? "pointer-events-none opacity-60" : undefined}
          />
        )}
        {!plantLocationLocked && fieldErrors.country ? (
          <p className={fieldErrorTextClass} role="alert">
            {fieldErrors.country}
          </p>
        ) : null}
      </div>
      <div className="space-y-1">
        {plantLocationLocked ? (
          <LockedFormField
            id="sv-state"
            label="State:"
            value={form.state}
            required={showRequired}
            labelClassName={labelClass}
            title="Auto-filled from the selected plant"
          />
        ) : (
          <SingleSelectDropdown
            id="sv-state"
            label="State:"
            labelClassName={drawerSelectLabelClass}
            variant="form"
            required={showRequired}
            value={form.state}
            onChange={(state) => {
              onClearFieldError("state");
              set({ state });
            }}
            options={stateOptions}
            searchable
            searchPlaceholder={statesLoading ? "Loading states…" : "Search state..."}
            listScroll="scroll"
            dropdownPosition="viewport"
            disabled={stateSelectDisabled}
            errorMessage={fieldErrors.state}
            className={stateSelectDisabled ? "pointer-events-none opacity-60" : undefined}
          />
        )}
        {!plantLocationLocked && fieldErrors.state ? (
          <p className={fieldErrorTextClass} role="alert">
            {fieldErrors.state}
          </p>
        ) : null}
      </div>
      {mode === "edit" ? (
        <>
          <p className="text-sm text-gray-500 dark:text-gray-400 sm:col-span-2">
            Record audit details after the site visit has been performed.
          </p>
          <div className="space-y-1">
            <SingleSelectDropdown
              id="sv-audit-type"
              label="Audit type:"
              labelClassName={drawerSelectLabelClass}
              variant="form"
              required={showAuditRequired}
              value={form.auditType ?? ""}
              onChange={(auditType) => {
                onClearFieldError("auditType");
                set({ auditType });
              }}
              options={AUDIT_TYPE_OPTIONS}
              searchable={false}
              listScroll="short"
              dropdownPosition="viewport"
              disabled={disabled}
              errorMessage={fieldErrors.auditType}
              className={disabled ? "pointer-events-none opacity-60" : undefined}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="sv-audit-date" className={labelClass}>
              Audit scheduled on:{showAuditRequired ? <RequiredMark /> : null}
            </label>
            <DatePickerField
              id="sv-audit-date"
              label="Audit scheduled on"
              labelClassName="sr-only"
              value={auditDateValue}
              min={todayLocalDateInputValue()}
              onChange={onAuditDateChange}
              disabled={disabled}
              aria-invalid={!!fieldErrors.auditConductedOn}
              aria-describedby={fieldErrors.auditConductedOn ? "sv-audit-date-error" : undefined}
              inputClassName={cn(
                fieldErrors.auditConductedOn && inputErrorClass,
                disabled && "cursor-not-allowed opacity-60"
              )}
            />
            {fieldErrors.auditConductedOn ? (
              <p id="sv-audit-date-error" className={fieldErrorTextClass} role="alert">
                {fieldErrors.auditConductedOn}
              </p>
            ) : null}
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="sv-conducted-by" className={labelClass}>
              Conducted by:{showAuditRequired ? <RequiredMark /> : null}
            </label>
            <input
              id="sv-conducted-by"
              type="text"
              value={form.conductedBy ?? ""}
              maxLength={SITE_VISIT_CONDUCTED_BY_INPUT_MAX_LENGTH}
              onChange={(e) => onConductedByChange(e.target.value)}
              placeholder="Auditor or organization"
              disabled={disabled}
              aria-invalid={!!fieldErrors.conductedBy}
              aria-describedby={fieldErrors.conductedBy ? "sv-conducted-by-error" : undefined}
              className={cn(
                inputClass,
                fieldErrors.conductedBy && inputErrorClass,
                disabled && "cursor-not-allowed opacity-60"
              )}
            />
            {fieldErrors.conductedBy ? (
              <p id="sv-conducted-by-error" className={fieldErrorTextClass} role="alert">
                {fieldErrors.conductedBy}
              </p>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

export type UrnSiteVisitFormDrawerProps = {
  open: boolean;
  mode: "add" | "edit";
  urnNo: string;
  form: UrnSiteVisitInput;
  onFormChange: (next: UrnSiteVisitInput) => void;
  apiNameError?: string | null;
  saving?: boolean;
  onClose: () => void;
  onSave: () => void | Promise<void>;
};

export function UrnSiteVisitFormDrawer({
  open,
  mode,
  urnNo,
  form,
  onFormChange,
  apiNameError = null,
  saving = false,
  onClose,
  onSave,
}: UrnSiteVisitFormDrawerProps) {
  const [fieldErrors, setFieldErrors] = useState<SiteVisitFieldErrors>({});
  const [touchedChangeValidatedFields, setTouchedChangeValidatedFields] = useState<
    Set<SiteVisitChangeValidatedField>
  >(() => new Set());
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const wasOpenRef = useRef(false);

  const resetValidationState = useCallback(() => {
    setFieldErrors({});
    setTouchedChangeValidatedFields(new Set());
    setSubmitAttempted(false);
  }, []);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      resetValidationState();
    }
    wasOpenRef.current = open;
  }, [open, resetValidationState]);

  const displayFieldErrors = useMemo(() => {
    if (!open) return {};
    const visible: SiteVisitFieldErrors = {};
    for (const [key, message] of Object.entries(fieldErrors)) {
      if (!message) continue;
      const field = key as keyof SiteVisitFieldErrors;
      if (submitAttempted) {
        visible[field] = message;
        continue;
      }
      if (
        isSiteVisitChangeValidatedField(key) &&
        touchedChangeValidatedFields.has(key)
      ) {
        visible[field] = message;
      }
    }
    if (apiNameError) {
      visible.name = apiNameError;
    }
    return visible;
  }, [open, fieldErrors, touchedChangeValidatedFields, submitAttempted, apiNameError]);

  const handleAddressFieldChange = useCallback(
    (field: SiteVisitAddressField, value: string) => {
      const next = { ...form, [field]: value };
      onFormChange(next);
      setTouchedChangeValidatedFields((prev) => new Set(prev).add(field));
      const message = getSiteVisitAddressFieldError(field, next);
      setFieldErrors((prev) => {
        const updated = { ...prev };
        if (message) updated[field] = message;
        else delete updated[field];
        return updated;
      });
    },
    [form, onFormChange]
  );

  const handleConductedByChange = useCallback(
    (value: string) => {
      const next = { ...form, conductedBy: value };
      onFormChange(next);
      setTouchedChangeValidatedFields((prev) => new Set(prev).add("conductedBy"));
      const message = getSiteVisitConductedByFieldError(next, {
        required: mode === "edit",
      });
      setFieldErrors((prev) => {
        const updated = { ...prev };
        if (message) updated.conductedBy = message;
        else delete updated.conductedBy;
        return updated;
      });
    },
    [form, mode, onFormChange]
  );

  const handleAuditDateChange = useCallback(
    (isoDate: string) => {
      const parsed = isoDate.trim();
      const next = {
        ...form,
        auditConductedOn: parsed,
      };
      onFormChange(next);
      setTouchedChangeValidatedFields((prev) => new Set(prev).add("auditConductedOn"));

      let message: string | undefined;
      if (!parsed) {
        message =
          mode === "edit"
            ? getSiteVisitAuditDateFieldError(next, { required: true })
            : undefined;
      } else {
        message = getSiteVisitAuditDateFieldError(next, { required: mode === "edit" });
      }

      setFieldErrors((prev) => {
        const updated = { ...prev };
        if (message) updated.auditConductedOn = message;
        else delete updated.auditConductedOn;
        return updated;
      });
    },
    [form, mode, onFormChange]
  );

  const clearFieldError = (field: SiteVisitLocationField | SiteVisitAuditField) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleClose = useCallback(() => {
    if (saving) return;
    resetValidationState();
    onClose();
  }, [onClose, resetValidationState, saving]);

  const handleFormSubmit = () => {
    setSubmitAttempted(true);
    const errors = getSiteVisitFormFieldErrors(form, {
      requireAuditFields: mode === "edit",
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    void onSave();
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) handleClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, handleClose, saving]);

  useEffect(() => {
    if (!open) return;
    const mainEl = document.getElementById("dashboard-main-scroll");
    const originalBody = document.body.style.overflow;
    const originalHtml = document.documentElement.style.overflow;
    const originalMain = mainEl?.style.overflow ?? "";
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (mainEl) mainEl.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalBody;
      document.documentElement.style.overflow = originalHtml;
      if (mainEl) mainEl.style.overflow = originalMain;
    };
  }, [open]);

  const title = mode === "add" ? "Add site location" : "Edit site location";
  const saveLabel = mode === "add" ? "Add location" : "Save changes";

  return (
    <DrawerPortal>
      <div
        className={cn("fixed inset-0 z-50", open ? "pointer-events-auto" : "pointer-events-none")}
        aria-hidden={!open}
      >
        <div
          className={cn(
            "absolute inset-0 bg-black/50 transition-opacity duration-300",
            open ? "opacity-100" : "opacity-0"
          )}
          onClick={() => {
            if (!saving) handleClose();
          }}
        />
        <aside
          className={cn(
            "absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[640px]",
            open ? "translate-x-0" : "translate-x-full"
          )}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">{title}</h2>
            <Button variant="icon" aria-label="Close" disabled={saving} onClick={handleClose}>
              <FiX size={18} />
            </Button>
          </div>

          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(e) => {
              e.preventDefault();
              handleFormSubmit();
            }}
          >
            <div className="flex-1 overflow-y-auto p-4">
              {open ? (
                <SiteVisitFormFields
                  urnNo={urnNo}
                  drawerOpen={open}
                  form={form}
                  onChange={onFormChange}
                  disabled={saving}
                  mode={mode}
                  fieldErrors={displayFieldErrors}
                  onClearFieldError={clearFieldError}
                  onAddressFieldChange={handleAddressFieldChange}
                  onConductedByChange={handleConductedByChange}
                  onAuditDateChange={handleAuditDateChange}
                />
              ) : null}
            </div>

            <div className="border-t border-gray-100 px-4 py-4 dark:border-gray-800">
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={handleClose} disabled={saving}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? "Saving…" : saveLabel}
                </Button>
              </div>
            </div>
          </form>
        </aside>
      </div>
    </DrawerPortal>
  );
}
