import type { FieldArrayWithId, FieldErrors, UseFormRegister, UseFormSetValue, UseFormWatch } from 'react-hook-form';
import { Copy, Plus, X } from 'lucide-react';
import SingleSelectDropdown from '@/components/ui/SingleSelectDropdown';
import type { SingleProductFormValues } from '@/components/single-product/product-details-section';
import { motion } from '@/lib/motion';
import { cn } from '@/lib/cn';
import {
  getPlantAddressLengthValidationError,
  getPlantAddressValidationError,
  normalizePlantAddressForSubmit,
  PLANT_ADDRESS_MAX_LENGTH,
  sanitizePlantAddressInput,
} from '@/lib/plantAddressValidation';
import {
  getPlantNameLengthValidationError,
  getPlantNameValidationError,
  normalizePlantNameForSubmit,
  PLANT_NAME_MAX_LENGTH,
  sanitizePlantNameInput,
} from '@/lib/plantNameValidation';
import {
  getCityValidationError,
  normalizeCityForSubmit,
  CITY_MAX_LENGTH,
  sanitizeCityInput,
} from '@/lib/cityValidation';
import { shouldValidatePlantRow } from '@/lib/plantRowsValidation';
import { VENDOR_FIELD_ERROR_TEXT_SM } from '@/lib/vendorFieldErrorTextClass';
import type { Country, State } from '@/services/product.service';

export const PLANT_ROW_GRID =
  'grid grid-cols-[28px_minmax(0,1fr)_minmax(0,1fr)_minmax(108px,120px)_minmax(128px,148px)_minmax(108px,1fr)_72px] items-start gap-3';

const PLANT_HEADERS = ['#', 'Plant name', 'Address', 'Country', 'State', 'City', ''] as const;

function PlantFieldCell({
  error,
  children,
}: {
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      {children}
      {error ? (
        <p className={cn('mt-1', VENDOR_FIELD_ERROR_TEXT_SM)} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ManufacturingSection({
  fields,
  register,
  setValue,
  watch,
  errors,
  countries,
  plantStatesMap,
  submitting,
  plantNameLengthErrors,
  plantAddressLengthErrors,
  onPlantNameLengthError,
  onPlantAddressLengthError,
  onCountryChange,
  onAddPlant,
  onDuplicatePlant,
  onRequestRemovePlant,
}: {
  fields: FieldArrayWithId<SingleProductFormValues, 'plants', 'id'>[];
  register: UseFormRegister<SingleProductFormValues>;
  setValue: UseFormSetValue<SingleProductFormValues>;
  watch: UseFormWatch<SingleProductFormValues>;
  errors: FieldErrors<SingleProductFormValues>;
  countries: Country[];
  plantStatesMap: Record<number, State[]>;
  submitting: boolean;
  plantNameLengthErrors: Record<number, string | null>;
  plantAddressLengthErrors: Record<number, string | null>;
  onPlantNameLengthError: (index: number, value: string | null) => void;
  onPlantAddressLengthError: (index: number, value: string | null) => void;
  onCountryChange: (index: number, countryId: string) => void;
  onAddPlant: () => void;
  onDuplicatePlant: (index: number) => void;
  onRequestRemovePlant: (index: number) => void;
}) {
  const inputClass = (hasError: boolean) =>
    cn(motion.regInput, hasError && 'border-destructive ring-1 ring-destructive/30');

  return (
    <section className={cn(motion.regPanel, motion.regPanelActive, 'animate-in fade-in slide-in-from-right-2 duration-300')}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className={motion.regSectionTitle}>Manufacturing Units</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Add plants where this product is manufactured.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddPlant}
          disabled={submitting}
          className="inline-flex shrink-0 items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-foreground hover:underline"
        >
          <Plus className="h-3.5 w-3.5" />
          Add plant
        </button>
      </div>

      <div
        className={cn(
          'w-full min-w-0',
          fields.length > 1 && 'max-h-[min(480px,calc(100vh-18rem))] overflow-y-auto'
        )}
      >
        <div className="min-w-[680px]">
          <div className={cn(PLANT_ROW_GRID, 'mb-2 px-0.5')}>
            {PLANT_HEADERS.map((header) => (
              <span
                key={header || 'actions'}
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                {header}
              </span>
            ))}
          </div>

          <div className="space-y-3">
            {fields.map((field, index) => {
              const nameError =
                errors.plants?.[index]?.plantName?.message ?? plantNameLengthErrors[index];
              const addressError =
                errors.plants?.[index]?.plantLocation?.message ?? plantAddressLengthErrors[index];
              const countryError = errors.plants?.[index]?.countryId?.message;
              const stateError = errors.plants?.[index]?.stateId?.message;
              const cityError = errors.plants?.[index]?.city?.message;

              return (
                <div key={field.id}>
                  <div className={PLANT_ROW_GRID}>
                    <span className="pt-2.5 text-sm font-medium text-muted-foreground">{index + 1}</span>
                    <PlantFieldCell error={nameError}>
                      <input
                        {...register(`plants.${index}.plantName`, {
                          validate: (value, formValues) => {
                            const row = formValues.plants?.[index];
                            if (!row || !shouldValidatePlantRow(row, index)) return true;
                            return getPlantNameValidationError(normalizePlantNameForSubmit(value)) ?? true;
                          },
                        })}
                        type="text"
                        maxLength={PLANT_NAME_MAX_LENGTH}
                        placeholder="Plant name"
                        disabled={submitting}
                        className={inputClass(Boolean(nameError))}
                        onChange={(event) => {
                          const sanitized = sanitizePlantNameInput(event.target.value);
                          event.target.value = sanitized;
                          setValue(`plants.${index}.plantName`, sanitized, { shouldDirty: true });
                          onPlantNameLengthError(
                            index,
                            getPlantNameLengthValidationError(sanitized) ?? null
                          );
                        }}
                        onBlur={(event) => {
                          const trimmed = normalizePlantNameForSubmit(event.target.value);
                          if (event.target.value !== trimmed) {
                            event.target.value = trimmed;
                            setValue(`plants.${index}.plantName`, trimmed, { shouldDirty: true });
                          }
                          onPlantNameLengthError(
                            index,
                            getPlantNameLengthValidationError(trimmed) ?? null
                          );
                        }}
                      />
                    </PlantFieldCell>
                    <PlantFieldCell error={addressError}>
                      <input
                        {...register(`plants.${index}.plantLocation`, {
                          validate: (value, formValues) => {
                            const row = formValues.plants?.[index];
                            if (!row || !shouldValidatePlantRow(row, index)) return true;
                            return getPlantAddressValidationError(value) ?? true;
                          },
                        })}
                        type="text"
                        maxLength={PLANT_ADDRESS_MAX_LENGTH}
                        placeholder="Address"
                        disabled={submitting}
                        className={inputClass(Boolean(addressError))}
                        onChange={(event) => {
                          const sanitized = sanitizePlantAddressInput(event.target.value);
                          event.target.value = sanitized;
                          setValue(`plants.${index}.plantLocation`, sanitized, { shouldDirty: true });
                          onPlantAddressLengthError(
                            index,
                            getPlantAddressLengthValidationError(sanitized) ?? null
                          );
                        }}
                      />
                    </PlantFieldCell>
                    <div className="min-w-0">
                      <SingleSelectDropdown
                        className="min-w-0 [&>button]:h-9 [&>button]:rounded-md [&>button]:border-border [&>button]:bg-surface"
                        dropdownMinWidth="min-w-0"
                        size="sm"
                        value={watch(`plants.${index}.countryId`)}
                        onChange={(value) => onCountryChange(index, value)}
                        options={[
                          { value: '', label: 'Country' },
                          ...countries
                            .slice()
                            .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
                            .map((c) => ({ value: c._id, label: c.name || c._id })),
                        ]}
                        searchable
                        searchPlaceholder="Search country..."
                        placeholder="Country"
                        listScroll="short"
                        disabled={submitting}
                        errorMessage={countryError}
                      />
                    </div>
                    <div className="min-w-0">
                      <SingleSelectDropdown
                        className="min-w-0 [&>button]:h-9 [&>button]:rounded-md [&>button]:border-border [&>button]:bg-surface"
                        dropdownMinWidth="min-w-0"
                        size="sm"
                        value={watch(`plants.${index}.stateId`)}
                        onChange={(value) => setValue(`plants.${index}.stateId`, value)}
                        options={[
                          { value: '', label: 'State' },
                          ...(plantStatesMap[index] || [])
                            .slice()
                            .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
                            .map((s) => ({ value: s._id, label: s.name })),
                        ]}
                        searchable
                        searchPlaceholder="Search state..."
                        placeholder="State"
                        listScroll="short"
                        disabled={!watch(`plants.${index}.countryId`) || submitting}
                        errorMessage={stateError}
                      />
                    </div>
                    <PlantFieldCell error={cityError}>
                      <input
                        {...register(`plants.${index}.city`, {
                          validate: (value, formValues) => {
                            const row = formValues.plants?.[index];
                            if (!row || !shouldValidatePlantRow(row, index)) return true;
                            return getCityValidationError(value) ?? true;
                          },
                        })}
                        type="text"
                        maxLength={CITY_MAX_LENGTH}
                        placeholder="City"
                        disabled={submitting}
                        className={inputClass(Boolean(cityError))}
                        onChange={(event) => {
                          const sanitized = sanitizeCityInput(event.target.value);
                          event.target.value = sanitized;
                          setValue(`plants.${index}.city`, sanitized, { shouldDirty: true });
                        }}
                      />
                    </PlantFieldCell>
                    <div className="flex justify-center gap-1 pt-1">
                      <button
                        type="button"
                        onClick={() => onDuplicatePlant(index)}
                        disabled={submitting}
                        className={cn(
                          motion.btnOutline,
                          'flex h-9 w-9 shrink-0 items-center justify-center p-0'
                        )}
                        aria-label={`Duplicate plant ${index + 1}`}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {index > 0 ? (
                        <button
                          type="button"
                          onClick={() => onRequestRemovePlant(index)}
                          disabled={submitting}
                          className={cn(
                            motion.btnOutline,
                            'flex h-9 w-9 shrink-0 items-center justify-center p-0 hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive'
                          )}
                          aria-label={`Remove plant ${index + 1}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
