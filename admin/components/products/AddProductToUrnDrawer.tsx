"use client";

import * as React from "react";
import { FiX } from "react-icons/fi";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { cn } from "@/lib/cn";
import {
  fetchCountriesList,
  fetchStatesByCountryId,
  type GeographyRecord,
} from "@/lib/geographyApi";
import {
  formatAddProductToUrnSuccessMessage,
  type AddProductToUrnContext,
  type AddProductToUrnResult,
} from "@/lib/products/addProductToUrn.service";
import type { ProductRegistrationPlantPayload } from "@/lib/productRegistrationSingleSubmit";
import {
  getProductDescriptionValidationError,
  normalizeProductDescriptionForSubmit,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  sanitizeProductDescriptionInput,
} from "@/lib/productDescriptionValidation";
import {
  getProductNameValidationError,
  normalizeProductNameForSubmit,
  PRODUCT_NAME_MAX_LENGTH,
  sanitizeProductNameInput,
} from "@/lib/productNameValidation";
import {
  getPlantNameValidationError,
  normalizePlantNameForSubmit,
  PLANT_NAME_MAX_LENGTH,
  sanitizePlantNameInput,
} from "@/lib/plantNameValidation";
import {
  getPlantAddressValidationError,
  normalizePlantAddressForSubmit,
  PLANT_ADDRESS_MAX_LENGTH,
  sanitizePlantAddressInput,
} from "@/lib/plantAddressValidation";
import { toast } from "@/lib/toast";

type PlantForm = ProductRegistrationPlantPayload & { id: string };

type PlantFieldErrors = {
  plantName?: string;
  plantLocation?: string;
};

function generatePlantRowId(): string {
  return `plant-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function emptyPlant(): PlantForm {
  return {
    id: generatePlantRowId(),
    plantName: "",
    plantLocation: "",
    countryId: "",
    stateId: "",
    city: "",
  };
}

function toPlantPayload(row: PlantForm): ProductRegistrationPlantPayload {
  const { id: _id, ...payload } = row;
  return payload;
}

function isPlantRowEmpty(p: PlantForm): boolean {
  return (
    !p.plantName.trim() &&
    !p.plantLocation.trim() &&
    !p.countryId.trim() &&
    !p.stateId.trim() &&
    !p.city.trim()
  );
}

function toSelectOptions(rows: GeographyRecord[]) {
  return rows.map((r) => ({ value: r._id, label: r.name || r._id }));
}

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const readOnlyClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-950/50 dark:text-gray-300";
const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100";
const inputErrorClass =
  "border-red-300 focus:border-red-400 focus:ring-1 focus:ring-red-200 dark:border-red-800";
const fieldErrorClass = "mt-1 text-sm font-medium text-red-600 dark:text-red-400";

export type AddProductToUrnDrawerProps = {
  open: boolean;
  urnNo: string;
  context: AddProductToUrnContext | null;
  existingProductNames?: string[];
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (body: {
    productName: string;
    productDetails: string;
    plants: ProductRegistrationPlantPayload[];
  }) => Promise<AddProductToUrnResult>;
};

export function AddProductToUrnDrawer({
  open,
  urnNo,
  context,
  existingProductNames = [],
  submitting = false,
  onClose,
  onSubmit,
}: AddProductToUrnDrawerProps) {
  const [countries, setCountries] = React.useState<GeographyRecord[]>([]);
  const [statesByRow, setStatesByRow] = React.useState<Record<number, GeographyRecord[]>>({});
  const [statesLoadingByRow, setStatesLoadingByRow] = React.useState<Record<number, boolean>>({});
  const [productName, setProductName] = React.useState("");
  const [productDetails, setProductDetails] = React.useState("");
  const [productNameError, setProductNameError] = React.useState<string | null>(null);
  const [plantFieldErrors, setPlantFieldErrors] = React.useState<Record<number, PlantFieldErrors>>(
    {}
  );
  const [plants, setPlants] = React.useState<PlantForm[]>(() => [emptyPlant()]);
  const contentScrollRef = React.useRef<HTMLDivElement>(null);
  const loadStatesSeqRef = React.useRef<Record<number, number>>({});
  const wasOpenRef = React.useRef(false);
  const existingNamesSet = React.useMemo(
    () => new Set(existingProductNames.map((n) => normalizeProductNameForSubmit(n).toLowerCase()).filter(Boolean)),
    [existingProductNames]
  );

  const setPlantField = React.useCallback((index: number, patch: Partial<PlantForm>) => {
    setPlants((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }, []);

  const handleProductNameChange = React.useCallback((raw: string) => {
    const sanitized = sanitizeProductNameInput(raw);
    const normalized = normalizeProductNameForSubmit(sanitized);
    setProductName(sanitized);
    if (raw !== sanitized) {
      setProductNameError(getProductNameValidationError(raw) ?? null);
      return;
    }
    const baseError = getProductNameValidationError(sanitized) ?? null;
    if (!baseError && normalized && existingNamesSet.has(normalized.toLowerCase())) {
      setProductNameError("Product Name already exists for this URN.");
      return;
    }
    setProductNameError(baseError);
  }, [existingNamesSet]);

  const handlePlantNameChange = React.useCallback(
    (index: number, raw: string) => {
      const sanitized = sanitizePlantNameInput(raw);
      setPlantField(index, { plantName: sanitized });
      const message =
        raw !== sanitized
          ? getPlantNameValidationError(raw)
          : getPlantNameValidationError(sanitized);
      setPlantFieldErrors((prev) => ({
        ...prev,
        [index]: { ...prev[index], plantName: message ?? undefined },
      }));
    },
    [setPlantField]
  );

  const handlePlantAddressChange = React.useCallback(
    (index: number, raw: string) => {
      const sanitized = sanitizePlantAddressInput(raw);
      setPlantField(index, { plantLocation: sanitized });
      const message =
        raw !== sanitized
          ? getPlantAddressValidationError(raw)
          : getPlantAddressValidationError(sanitized);
      setPlantFieldErrors((prev) => ({
        ...prev,
        [index]: { ...prev[index], plantLocation: message ?? undefined },
      }));
    },
    [setPlantField]
  );

  const collectPlantFieldErrors = React.useCallback((rows: PlantForm[]) => {
    const next: Record<number, PlantFieldErrors> = {};
    rows.forEach((plant, index) => {
      const plantNameError = getPlantNameValidationError(
        normalizePlantNameForSubmit(plant.plantName)
      );
      const plantLocationError = getPlantAddressValidationError(
        normalizePlantAddressForSubmit(plant.plantLocation)
      );
      if (plantNameError || plantLocationError) {
        next[index] = {
          plantName: plantNameError,
          plantLocation: plantLocationError,
        };
      }
    });
    return next;
  }, []);

  const clearInvalidStateForRow = React.useCallback((rowIndex: number, states: GeographyRecord[]) => {
    setPlants((prev) =>
      prev.map((row, i) => {
        if (i !== rowIndex || !row.stateId.trim()) return row;
        if (states.some((s) => s._id === row.stateId)) return row;
        return { ...row, stateId: "" };
      })
    );
  }, []);

  const loadStatesForRow = React.useCallback(
    async (rowIndex: number, countryId: string) => {
      if (!countryId.trim()) {
        loadStatesSeqRef.current[rowIndex] = (loadStatesSeqRef.current[rowIndex] ?? 0) + 1;
        setStatesByRow((prev) => {
          const next = { ...prev };
          delete next[rowIndex];
          return next;
        });
        setStatesLoadingByRow((prev) => {
          const next = { ...prev };
          delete next[rowIndex];
          return next;
        });
        return;
      }

      const seq = (loadStatesSeqRef.current[rowIndex] ?? 0) + 1;
      loadStatesSeqRef.current[rowIndex] = seq;
      setStatesLoadingByRow((prev) => ({ ...prev, [rowIndex]: true }));
      setStatesByRow((prev) => ({ ...prev, [rowIndex]: [] }));

      try {
        const states = await fetchStatesByCountryId(countryId);
        if (loadStatesSeqRef.current[rowIndex] !== seq) return;
        setStatesByRow((prev) => ({ ...prev, [rowIndex]: states }));
        clearInvalidStateForRow(rowIndex, states);
      } catch {
        if (loadStatesSeqRef.current[rowIndex] !== seq) return;
        setStatesByRow((prev) => ({ ...prev, [rowIndex]: [] }));
        clearInvalidStateForRow(rowIndex, []);
        toast.error("Could not load states for the selected country.");
      } finally {
        if (loadStatesSeqRef.current[rowIndex] === seq) {
          setStatesLoadingByRow((prev) => ({ ...prev, [rowIndex]: false }));
        }
      }
    },
    [clearInvalidStateForRow]
  );

  const handleCountryChange = React.useCallback(
    (rowIndex: number, countryId: string) => {
      setPlantField(rowIndex, { countryId, stateId: "" });
      void loadStatesForRow(rowIndex, countryId);
    },
    [loadStatesForRow, setPlantField]
  );

  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void fetchCountriesList()
      .then((rows) => {
        if (!cancelled) setCountries(rows);
      })
      .catch(() => {
        if (!cancelled) setCountries([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  React.useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!justOpened) return;

    setProductName("");
    setProductDetails("");
    setProductNameError(null);
    setPlantFieldErrors({});
    setPlants([emptyPlant()]);
    setStatesByRow({});
    setStatesLoadingByRow({});
    loadStatesSeqRef.current = {};
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, submitting, onClose]);

  React.useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    if (contentScrollRef.current) contentScrollRef.current.scrollTop = 0;
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const addPlantRow = () => {
    setPlants((prev) => [...prev, emptyPlant()]);
    requestAnimationFrame(() => {
      const el = contentScrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  };

  const removePlantRow = (index: number) => {
    if (index === 0 || plants.length <= 1) {
      toast.error("At least one manufacturing unit is required.");
      return;
    }
    setPlants((prev) => prev.filter((_, i) => i !== index));
    setStatesByRow((prev) => {
      const next: Record<number, GeographyRecord[]> = {};
      Object.entries(prev).forEach(([k, v]) => {
        const i = Number(k);
        if (Number.isNaN(i)) return;
        if (i < index) next[i] = v;
        if (i > index) next[i - 1] = v;
      });
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameNorm = normalizeProductNameForSubmit(productName);
    const nameErr = getProductNameValidationError(nameNorm);
    const duplicateNameErr =
      !nameErr && nameNorm && existingNamesSet.has(nameNorm.toLowerCase())
        ? "Product Name already exists for this URN."
        : null;
    setProductName(nameNorm);
    setProductNameError(nameErr ?? duplicateNameErr);
    if (nameErr || duplicateNameErr) return;

    const detailsNorm = normalizeProductDescriptionForSubmit(productDetails);
    const detailsErr = getProductDescriptionValidationError(detailsNorm);
    if (detailsErr) {
      toast.error(detailsErr);
      return;
    }
    const firstEmptyOptionalUnit = plants.findIndex((p, i) => i > 0 && isPlantRowEmpty(p));
    if (firstEmptyOptionalUnit >= 0) {
      toast.error(
        `Manufacturing unit ${firstEmptyOptionalUnit + 1} is empty. Remove it or complete all required fields.`
      );
      return;
    }
    const normalizedPlants = plants
      .map((p) => ({
        ...p,
        plantName: normalizePlantNameForSubmit(p.plantName),
        plantLocation: normalizePlantAddressForSubmit(p.plantLocation),
        city: p.city.trim(),
      }))
      .filter((p, index) => index === 0 || !isPlantRowEmpty(p))
      .map((p) => ({ ...p }));

    const nextPlantFieldErrors = collectPlantFieldErrors(normalizedPlants);
    if (Object.keys(nextPlantFieldErrors).length > 0) {
      setPlantFieldErrors(nextPlantFieldErrors);
      return;
    }

    if (!normalizedPlants.length) {
      toast.error("Add at least one manufacturing unit.");
      return;
    }
    for (let i = 0; i < normalizedPlants.length; i += 1) {
      const p = normalizedPlants[i];
      if (!p.plantName || !p.plantLocation || !p.countryId || !p.stateId || !p.city) {
        toast.error(`Complete manufacturing unit ${i + 1} (name, address, country, state, city).`);
        return;
      }
      const rowStates = statesByRow[i] ?? [];
      if (statesLoadingByRow[i]) {
        toast.error(`Wait for states to load for manufacturing unit ${i + 1}.`);
        return;
      }
      if (!rowStates.some((s) => s._id === p.stateId)) {
        toast.error(`Re-select state for manufacturing unit ${i + 1} after choosing country.`);
        return;
      }
    }
    try {
      const result = await onSubmit({
        productName: nameNorm,
        productDetails: detailsNorm,
        plants: normalizedPlants.map(toPlantPayload),
      });
      toast.success(formatAddProductToUrnSuccessMessage(result, nameNorm));
    } catch {
      // Error toast is shown by the submit handler.
    }
  };

  const countryOpts = toSelectOptions(countries);
  const displayUrn = urnNo.trim() || "—";
  const categoryLabel = context?.categoryName?.trim() || "—";

  return (
    <div
      className={`fixed inset-0 z-[210] ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={() => {
          if (!submitting) onClose();
        }}
      />
      <aside
        className={`absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[720px] ${open ? "translate-x-0" : "translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label="Add Product"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Add Product</h2>
          <Button variant="icon" aria-label="Close" onClick={onClose} disabled={submitting}>
            <FiX size={18} />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div ref={contentScrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
            <div className="space-y-1">
              <label className={labelClass}>URN Number</label>
              <input className={readOnlyClass} value={displayUrn} readOnly aria-readonly />
            </div>

            <div className="space-y-1">
              <label className={labelClass}>Product category</label>
              <input className={readOnlyClass} value={categoryLabel} readOnly aria-readonly />
            </div>

            {context?.manufacturerName ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Manufacturer: <span className="font-medium text-gray-700 dark:text-gray-300">{context.manufacturerName}</span>
              </p>
            ) : null}

            <div className="space-y-1">
              <label className={labelClass}>
                Product name <span className="text-red-500">*</span>
              </label>
              <input
                className={cn(inputClass, productNameError && inputErrorClass)}
                maxLength={PRODUCT_NAME_MAX_LENGTH}
                value={productName}
                onChange={(e) => handleProductNameChange(e.target.value)}
                placeholder="Product name"
                disabled={submitting}
                required
              />
              {productNameError ? (
                <p className={fieldErrorClass} role="alert">
                  {productNameError}
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <label className={labelClass}>
                Product details <span className="text-red-500">*</span>
              </label>
              <textarea
                className={`${inputClass} min-h-[100px] py-2`}
                maxLength={PRODUCT_DESCRIPTION_MAX_LENGTH}
                value={productDetails}
                onChange={(e) => setProductDetails(sanitizeProductDescriptionInput(e.target.value))}
                placeholder="Description"
                disabled={submitting}
                required
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Manufacturing units</h3>
              {plants.map((plant, index) => (
                <div
                  key={plant.id}
                  className="space-y-3 rounded-lg border border-gray-100 bg-gray-50/80 p-4 dark:border-gray-800 dark:bg-gray-950/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Unit {index + 1}
                    </span>
                    {index > 0 ? (
                      <button
                        type="button"
                        onClick={() => removePlantRow(index)}
                        disabled={submitting}
                        className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:bg-gray-900 dark:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    ) : null}
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                        Plant name *
                      </label>
                      <input
                        className={cn(
                          inputClass,
                          plantFieldErrors[index]?.plantName && inputErrorClass
                        )}
                        maxLength={PLANT_NAME_MAX_LENGTH}
                        value={plant.plantName}
                        onChange={(e) => handlePlantNameChange(index, e.target.value)}
                        disabled={submitting}
                        required={index === 0}
                      />
                      {plantFieldErrors[index]?.plantName ? (
                        <p className={fieldErrorClass} role="alert">
                          {plantFieldErrors[index]?.plantName}
                        </p>
                      ) : null}
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                        Plant address *
                      </label>
                      <input
                        className={cn(
                          inputClass,
                          plantFieldErrors[index]?.plantLocation && inputErrorClass
                        )}
                        maxLength={PLANT_ADDRESS_MAX_LENGTH}
                        value={plant.plantLocation}
                        onChange={(e) => handlePlantAddressChange(index, e.target.value)}
                        disabled={submitting}
                        required={index === 0}
                      />
                      {plantFieldErrors[index]?.plantLocation ? (
                        <p className={fieldErrorClass} role="alert">
                          {plantFieldErrors[index]?.plantLocation}
                        </p>
                      ) : null}
                    </div>
                    <div>
                      <SingleSelectDropdown
                        label="Country"
                        required={index === 0}
                        variant="form"
                        value={plant.countryId}
                        onChange={(v) => handleCountryChange(index, v)}
                        options={countryOpts}
                        disabled={submitting}
                        listScroll="short"
                      />
                    </div>
                    <div>
                      <SingleSelectDropdown
                        label="State"
                        required={index === 0}
                        variant="form"
                        value={plant.stateId}
                        onChange={(v) => setPlantField(index, { stateId: v })}
                        options={toSelectOptions(statesByRow[index] ?? [])}
                        disabled={submitting || !plant.countryId || !!statesLoadingByRow[index]}
                        placeholder={statesLoadingByRow[index] ? "Loading states…" : "Select state"}
                        listScroll="short"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                        City *
                      </label>
                      <input
                        className={inputClass}
                        value={plant.city}
                        onChange={(e) => setPlantField(index, { city: e.target.value })}
                        disabled={submitting}
                        required={index === 0}
                      />
                    </div>
                  </div>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" className="gap-2" onClick={addPlantRow} disabled={submitting}>
                <Plus className="h-4 w-4" /> Add manufacturing unit
              </Button>
            </div>
          </div>

          <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting || !context?.canAddProduct}>
                {submitting ? "Please wait…" : "Add product to URN"}
              </Button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );
}
