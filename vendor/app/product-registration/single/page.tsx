'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useForm, useFieldArray, type FieldPath } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { ArrowRight, HelpCircle, Loader2 } from 'lucide-react';
import MainLayout from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/portal-shell';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import {
  ProductDetailsSection,
  type SingleProductFormValues,
} from '@/components/single-product/product-details-section';
import { ManufacturingSection } from '@/components/single-product/manufacturing-section';
import { RegistrationStepIndicator } from '@/components/single-product/registration-step-indicator';
import { RegistrationSummaryReport } from '@/components/single-product/registration-summary-report';
import { RegistrationReviewTip } from '@/components/single-product/registration-review-tip';
import type { FormStep } from '@/components/single-product/types';
import { productService, Category, Country, State } from '@/services/product.service';
import { cn } from '@/lib/cn';
import { motion } from '@/lib/motion';
import { vendorRoute } from '@/lib/publicPath';
import {
  getProductNameValidationError,
  normalizeProductNameForSubmit,
} from '@/lib/productNameValidation';
import {
  getCityValidationError,
  normalizeCityForSubmit,
} from '@/lib/cityValidation';
import {
  getPlantAddressValidationError,
  normalizePlantAddressForSubmit,
} from '@/lib/plantAddressValidation';
import {
  getPlantNameValidationError,
  normalizePlantNameForSubmit,
} from '@/lib/plantNameValidation';
import {
  getPlantRowsCollectionValidationErrors,
  filterPlantsForSubmit,
  shouldValidatePlantRow,
} from '@/lib/plantRowsValidation';
import {
  getProductDescriptionValidationError,
  normalizeProductDescriptionForSubmit,
} from '@/lib/productDescriptionValidation';

const SINGLE_PRODUCT_CREATED_FLAG = 'vendor.singleProductRegistration.created';

export default function SingleProductRegistrationPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [stepSaving, setStepSaving] = useState(false);
  const [formStep, setFormStep] = useState<FormStep>(1);
  const [completedSteps, setCompletedSteps] = useState<Set<FormStep>>(() => new Set());
  const [categories, setCategories] = useState<Category[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [plantStatesMap, setPlantStatesMap] = useState<Record<number, State[]>>({});

  const [helpOpen, setHelpOpen] = useState(false);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [pendingPlantDeleteIndex, setPendingPlantDeleteIndex] = useState<number | null>(null);
  const [productNameLengthError, setProductNameLengthError] = useState<string | null>(null);
  const [plantNameLengthErrors, setPlantNameLengthErrors] = useState<Record<number, string | null>>(
    {}
  );
  const [plantAddressLengthErrors, setPlantAddressLengthErrors] = useState<
    Record<number, string | null>
  >({});
  const formTopRef = useRef<HTMLDivElement>(null);
  const stepAnchorRef = useRef<HTMLDivElement>(null);

  const loadStatesForPlant = useCallback(async (index: number, countryId: string) => {
    try {
      const statesData = await productService.getStates(countryId);
      setPlantStatesMap((prev) => ({ ...prev, [index]: statesData }));
    } catch (error) {
      console.error('Error fetching states for plant:', error);
      toast.error('Failed to load states');
    }
  }, []);

  const {
    register,
    control,
    watch,
    getValues,
    setValue,
    trigger,
    setError,
    clearErrors,
    formState: { errors, isDirty },
  } = useForm<SingleProductFormValues>({
    defaultValues: {
      productName: '',
      categoryId: '',
      productDetails: '',
      plants: [
        {
          plantName: '',
          plantLocation: '',
          countryId: '',
          stateId: '',
          city: '',
        },
      ],
      termsAccepted: false,
    },
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'plants',
  });

  const productName = watch('productName');
  const categoryId = watch('categoryId');
  const productDetails = watch('productDetails');
  const termsAccepted = watch('termsAccepted');
  const watchedPlants = watch('plants');

  const categoryLabel = useMemo(() => {
    const match = categories.find((c) => c._id === categoryId);
    return match?.name || '';
  }, [categories, categoryId]);

  const summaryPlants = useMemo(() => {
    return watchedPlants.map((plant, index) => {
      const countryName =
        countries.find((c) => c._id === plant.countryId)?.name || plant.countryId || '';
      const stateName =
        (plantStatesMap[index] || []).find((s) => s._id === plant.stateId)?.name ||
        plant.stateId ||
        '';
      return {
        id: fields[index]?.id ?? index,
        plantName: plant.plantName,
        plantLocation: plant.plantLocation,
        countryName,
        stateName,
        city: plant.city,
      };
    });
  }, [watchedPlants, countries, plantStatesMap, fields]);

  const handleCountryChange = useCallback(
    (index: number, countryId: string) => {
      setValue(`plants.${index}.countryId`, countryId);
      setValue(`plants.${index}.stateId`, '');
      if (!countryId.trim()) {
        setPlantStatesMap((prev) => {
          const next = { ...prev };
          delete next[index];
          return next;
        });
        return;
      }
      void loadStatesForPlant(index, countryId);
    },
    [loadStatesForPlant, setValue]
  );

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const [categoriesData, countriesData] = await Promise.all([
          productService.getCategories(),
          productService.getCountries(),
        ]);
        setCategories(categoriesData);
        setCountries(countriesData);
      } catch (error: unknown) {
        console.error('Error fetching initial data:', error);
        toast.error('Failed to load form data');
      } finally {
        setLoading(false);
      }
    };

    void fetchInitialData();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (sessionStorage.getItem(SINGLE_PRODUCT_CREATED_FLAG) === '1') {
      sessionStorage.removeItem(SINGLE_PRODUCT_CREATED_FLAG);
      setSuccessModalOpen(true);
    }
  }, []);

  useEffect(() => {
    register('categoryId', {
      required: 'Category is required',
    });
    register('termsAccepted', {
      validate: (value) => value || 'Please accept terms and conditions',
    });
  }, [register]);

  useEffect(() => {
    fields.forEach((_, index) => {
      register(`plants.${index}.countryId`, {
        validate: (value, formValues) => {
          const row = formValues.plants?.[index];
          if (!row || !shouldValidatePlantRow(row, index)) return true;
          return value?.trim() ? true : 'Country is required for manufacturing unit';
        },
      });
      register(`plants.${index}.stateId`, {
        validate: (value, formValues) => {
          const row = formValues.plants?.[index];
          if (!row || !shouldValidatePlantRow(row, index)) return true;
          return value?.trim() ? true : 'State is required for manufacturing unit';
        },
      });
    });
  }, [fields, register]);

  const plantFieldNames = useMemo(
    () =>
      fields.flatMap((_, index) => [
        `plants.${index}.plantName` as const,
        `plants.${index}.plantLocation` as const,
        `plants.${index}.countryId` as const,
        `plants.${index}.stateId` as const,
        `plants.${index}.city` as const,
      ]),
    [fields]
  );

  const collectAdditionalValidationErrors = (data: SingleProductFormValues) => {
    const fieldErrors: Array<{ name: FieldPath<SingleProductFormValues>; message: string }> = [];
    let toastMessage: string | undefined;

    const normalizedProductName = normalizeProductNameForSubmit(data.productName);
    const productNameError = getProductNameValidationError(normalizedProductName);
    if (productNameError) {
      fieldErrors.push({ name: 'productName', message: productNameError });
    }

    const normalizedProductDetails = normalizeProductDescriptionForSubmit(data.productDetails);
    const productDetailsError = getProductDescriptionValidationError(normalizedProductDetails);
    if (productDetailsError) {
      fieldErrors.push({ name: 'productDetails', message: productDetailsError });
    }

    const normalizedPlants = data.plants.map((plant) => ({
      ...plant,
      plantName: normalizePlantNameForSubmit(plant.plantName),
      plantLocation: normalizePlantAddressForSubmit(plant.plantLocation),
      city: normalizeCityForSubmit(plant.city),
    }));

    for (const collectionError of getPlantRowsCollectionValidationErrors(normalizedPlants)) {
      if (collectionError.kind === 'atLeastOne') {
        toastMessage = collectionError.message;
        continue;
      }
      if (collectionError.kind === 'emptyRow') {
        fieldErrors.push({
          name: `plants.${collectionError.index}.plantName`,
          message: collectionError.message,
        });
        continue;
      }
      if (collectionError.kind === 'duplicateName') {
        fieldErrors.push({
          name: `plants.${collectionError.index}.plantName`,
          message: collectionError.message,
        });
        continue;
      }
      if (collectionError.kind === 'duplicateAddress') {
        fieldErrors.push({
          name: `plants.${collectionError.index}.plantLocation`,
          message: collectionError.message,
        });
      }
    }

    for (let index = 0; index < normalizedPlants.length; index += 1) {
      if (!shouldValidatePlantRow(normalizedPlants[index], index)) {
        continue;
      }

      const plantNameError = getPlantNameValidationError(normalizedPlants[index].plantName);
      if (plantNameError) {
        fieldErrors.push({
          name: `plants.${index}.plantName`,
          message: plantNameError,
        });
      }

      const plantAddressError = getPlantAddressValidationError(
        normalizedPlants[index].plantLocation
      );
      if (plantAddressError) {
        fieldErrors.push({
          name: `plants.${index}.plantLocation`,
          message: plantAddressError,
        });
      }

      const cityError = getCityValidationError(normalizedPlants[index].city);
      if (cityError) {
        fieldErrors.push({
          name: `plants.${index}.city`,
          message: cityError,
        });
      }
    }

    return {
      fieldErrors,
      toastMessage,
      normalized: {
        productName: normalizedProductName,
        productDetails: normalizedProductDetails,
        plants: normalizedPlants,
      },
    };
  };

  const applyFieldErrors = (
    fieldErrors: Array<{ name: FieldPath<SingleProductFormValues>; message: string }>
  ) => {
    for (const { name, message } of fieldErrors) {
      setError(name, { type: 'manual', message });
    }
  };

  const scrollToFormTop = useCallback(() => {
    requestAnimationFrame(() => {
      const anchor = formStep === 1 ? formTopRef.current : stepAnchorRef.current;
      anchor?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [formStep]);

  const validateProductStep = async () => {
    clearErrors(['productName', 'categoryId', 'productDetails']);
    const rhfValid = await trigger(['productName', 'categoryId', 'productDetails'], {
      shouldFocus: false,
    });
    const { fieldErrors } = collectAdditionalValidationErrors(getValues());
    const productErrors = fieldErrors.filter(
      (error) => error.name === 'productName' || error.name === 'productDetails'
    );
    applyFieldErrors(productErrors);
    if (productNameLengthError) {
      return false;
    }
    return rhfValid && productErrors.length === 0;
  };

  const validatePlantsStep = async () => {
    clearErrors([...plantFieldNames, 'termsAccepted']);
    const rhfValid = await trigger([...plantFieldNames, 'termsAccepted'], { shouldFocus: false });
    const { fieldErrors, toastMessage } = collectAdditionalValidationErrors(getValues());
    const plantErrors = fieldErrors.filter((error) => String(error.name).startsWith('plants.'));
    applyFieldErrors(plantErrors);
    if (toastMessage) {
      toast.error(toastMessage);
    }
    if (!termsAccepted) {
      setError('termsAccepted', {
        type: 'manual',
        message: 'Please accept terms and conditions',
      });
      return false;
    }
    return rhfValid && plantErrors.length === 0 && !toastMessage;
  };

  const markStepComplete = (step: FormStep) => {
    setCompletedSteps((prev) => {
      if (prev.has(step)) return prev;
      const next = new Set(prev);
      next.add(step);
      return next;
    });
  };

  const markStepsCompleteThrough = (through: FormStep) => {
    setCompletedSteps((prev) => {
      const next = new Set(prev);
      for (let step = 1; step < through; step += 1) {
        next.add(step as FormStep);
      }
      return next;
    });
  };

  const handleStepClick = async (target: FormStep) => {
    if (target < formStep) {
      setFormStep(target);
      scrollToFormTop();
      return;
    }
    if (target === formStep) return;

    if (target >= 2) {
      const productOk = await validateProductStep();
      if (!productOk) {
        setFormStep(1);
        scrollToFormTop();
        return;
      }
    }
    if (target >= 3) {
      const plantsOk = await validatePlantsStep();
      if (!plantsOk) {
        setFormStep(2);
        scrollToFormTop();
        return;
      }
    }

    markStepsCompleteThrough(target);
    setFormStep(target);
    scrollToFormTop();
  };

  const handleNext = async () => {
    if (formStep === 1) {
      const ok = await validateProductStep();
      if (!ok) {
        scrollToFormTop();
        return;
      }
      setStepSaving(true);
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      markStepComplete(1);
      setFormStep(2);
      setStepSaving(false);
      scrollToFormTop();
      return;
    }

    if (formStep === 2) {
      const ok = await validatePlantsStep();
      if (!ok) {
        scrollToFormTop();
        return;
      }
      setStepSaving(true);
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      markStepComplete(2);
      setFormStep(3);
      setStepSaving(false);
      scrollToFormTop();
    }
  };

  const handleBack = () => {
    if (formStep > 1) {
      setFormStep((prev) => (prev - 1) as FormStep);
      scrollToFormTop();
    }
  };

  const handleCancel = () => {
    router.push(vendorRoute('/product-registration'));
  };

  const submitForm = async () => {
    if (submitting) return;
    setSubmitting(true);

    try {
      const rhfValid = await trigger(
        ['productName', 'categoryId', 'termsAccepted', ...plantFieldNames],
        { shouldFocus: false }
      );

      const { fieldErrors, toastMessage, normalized } = collectAdditionalValidationErrors(
        getValues()
      );

      applyFieldErrors(fieldErrors);
      if (toastMessage) {
        toast.error(toastMessage);
      }

      if (!rhfValid || fieldErrors.length > 0 || toastMessage) {
        const hasProductError = fieldErrors.some(
          (e) => e.name === 'productName' || e.name === 'productDetails' || e.name === 'categoryId'
        );
        setFormStep(hasProductError ? 1 : 2);
        scrollToFormTop();
        return;
      }

      const plantsData = filterPlantsForSubmit(normalized.plants).map((plant) => ({
        plantName: plant.plantName,
        plantLocation: plant.plantLocation,
        countryId: plant.countryId,
        stateId: plant.stateId,
        city: plant.city,
      }));

      const submissionData = {
        categoryId: getValues('categoryId'),
        productName: normalized.productName,
        productDetails: normalized.productDetails,
        plants: plantsData,
      };

      await productService.registerSingleProduct(submissionData);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(SINGLE_PRODUCT_CREATED_FLAG, '1');
        window.location.reload();
      }
      return;
    } catch (error: unknown) {
      console.error('Error registering product:', error);
      const message =
        error &&
        typeof error === 'object' &&
        'response' in error &&
        error.response &&
        typeof error.response === 'object' &&
        'data' in error.response &&
        error.response.data &&
        typeof error.response.data === 'object' &&
        'message' in error.response.data &&
        typeof error.response.data.message === 'string'
          ? error.response.data.message
          : error instanceof Error
            ? error.message
            : 'Failed to register product';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const duplicatePlant = (index: number) => {
    if (submitting) return;
    const source = getValues(`plants.${index}`);
    const newIndex = fields.length;
    append({
      plantName: source.plantName,
      plantLocation: source.plantLocation,
      countryId: source.countryId,
      stateId: source.stateId,
      city: source.city,
    });
    if (source.countryId?.trim()) {
      void loadStatesForPlant(newIndex, source.countryId);
    }
    requestAnimationFrame(() => {
      const rows = document.querySelectorAll('[data-plant-row]');
      const last = rows[rows.length - 1];
      last?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const addPlant = () => {
    if (submitting) return;
    append({
      plantName: '',
      plantLocation: '',
      countryId: '',
      stateId: '',
      city: '',
    });
    requestAnimationFrame(() => {
      const rows = document.querySelectorAll('[data-plant-row]');
      const last = rows[rows.length - 1];
      last?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const removePlant = useCallback(
    (index: number) => {
      if (index === 0 || fields.length <= 1) {
        toast.error('At least one plant is required');
        return;
      }

      remove(index);
      setPlantStatesMap((prev) => {
        const next: Record<number, State[]> = {};
        Object.entries(prev).forEach(([key, value]) => {
          const rowIndex = Number(key);
          if (rowIndex < index) next[rowIndex] = value;
          if (rowIndex > index) next[rowIndex - 1] = value;
        });
        return next;
      });
    },
    [fields.length, remove]
  );

  const requestRemovePlant = (index: number) => {
    if (submitting) return;
    if (index === 0 || fields.length <= 1) {
      toast.error('At least one plant is required');
      return;
    }
    setPendingPlantDeleteIndex(index);
  };

  const pendingPlantDeleteName =
    pendingPlantDeleteIndex == null
      ? ''
      : watch(`plants.${pendingPlantDeleteIndex}.plantName`)?.trim() || '';

  if (loading) {
    return (
      <MainLayout>
        <PageHeader
          compact
          title="Single Product Registration"
          breadcrumb={['Home', 'Product Registration', 'Single Product']}
        />
        <div className={cn(motion.regFormShell, 'p-5')}>
          <p className="text-sm text-muted-foreground">Loading form data...</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <PageHeader
        compact
        title="Single Product Registration"
        subtitle={
          formStep === 1 ? undefined : 'Register a new product for GreenPro certification.'
        }
        breadcrumb={['Home', 'Product Registration', 'Single Product']}
        actions={
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            disabled={submitting}
            className={cn(motion.btnOutline, 'inline-flex items-center gap-2')}
          >
            <HelpCircle className="h-4 w-4" />
            How to fill form
          </button>
        }
      />

      <div
        className={cn(
          'relative flex flex-col',
          motion.regFormShell,
          formStep === 1 && 'gap-3 p-4 sm:p-5',
          formStep !== 1 && 'gap-4 p-4 sm:p-5'
        )}
      >
        <div ref={stepAnchorRef} className={cn(formStep !== 1 && 'scroll-mt-24')}>
          <RegistrationStepIndicator
            currentStep={formStep}
            completedSteps={completedSteps}
            onStepClick={(step) => void handleStepClick(step)}
          />
        </div>

        <div ref={formTopRef} className="scroll-mt-4" aria-hidden />

        {isDirty ? (
          <p className="text-xs text-muted-foreground" aria-live="polite">
            Your progress is saved automatically as you work
          </p>
        ) : null}

        <div key={formStep} className={cn('min-h-0', motion.regStepEnter)}>
          {formStep === 1 ? (
            <ProductDetailsSection
              register={register}
              setValue={setValue}
              productName={productName}
              categoryId={categoryId}
              productDetails={productDetails}
              errors={errors}
              categories={categories}
              submitting={submitting || stepSaving}
              productNameLengthError={productNameLengthError}
              onProductNameLengthError={setProductNameLengthError}
              categoryLabel={categoryLabel}
            />
          ) : null}

          {formStep === 2 ? (
            <div data-plant-row>
              <ManufacturingSection
                fields={fields}
                register={register}
                setValue={setValue}
                watch={watch}
                errors={errors}
                countries={countries}
                plantStatesMap={plantStatesMap}
                submitting={submitting || stepSaving}
                plantNameLengthErrors={plantNameLengthErrors}
                plantAddressLengthErrors={plantAddressLengthErrors}
                onPlantNameLengthError={(index, value) =>
                  setPlantNameLengthErrors((prev) => ({ ...prev, [index]: value }))
                }
                onPlantAddressLengthError={(index, value) =>
                  setPlantAddressLengthErrors((prev) => ({ ...prev, [index]: value }))
                }
                onCountryChange={handleCountryChange}
                onAddPlant={addPlant}
                onDuplicatePlant={duplicatePlant}
                onRequestRemovePlant={requestRemovePlant}
              />
            </div>
          ) : null}

          {formStep === 3 ? (
            <RegistrationSummaryReport
              productName={productName}
              categoryLabel={categoryLabel}
              productDetails={productDetails}
              plants={summaryPlants}
            />
          ) : null}
        </div>

        <div
          className={cn(
            'border-t border-border-subtle pt-4',
            formStep === 1 ? 'mt-3 shrink-0' : 'mt-6 space-y-3 pt-5'
          )}
        >
          {formStep === 3 ? <RegistrationReviewTip /> : null}

          {formStep === 2 ? (
            <div className="mb-3 space-y-1">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                <input
                  type="checkbox"
                  id="terms"
                  className="h-4 w-4 rounded border-border accent-primary"
                  checked={termsAccepted}
                  onChange={(event) => {
                    setValue('termsAccepted', event.target.checked, { shouldDirty: true });
                    if (event.target.checked) {
                      clearErrors('termsAccepted');
                    }
                  }}
                  disabled={submitting}
                />
                <span>
                  I agree to the{' '}
                  <span className="text-primary underline-offset-2 hover:underline">
                    terms and conditions
                  </span>
                </span>
              </label>
              {errors.termsAccepted ? (
                <p className="text-xs text-destructive" role="alert">
                  {errors.termsAccepted.message}
                </p>
              ) : null}
            </div>
          ) : null}

          {formStep === 3 ? (
            <label className="mb-3 flex cursor-default items-center gap-2.5 text-sm text-muted-foreground">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-border accent-primary"
                checked={termsAccepted}
                disabled
                readOnly
              />
              <span>Terms and conditions accepted</span>
            </label>
          ) : null}

          <div className="flex flex-row flex-nowrap items-center justify-end gap-2 sm:gap-3">
            {formStep > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                disabled={submitting}
                className={cn(motion.btnOutline, 'shrink-0')}
              >
                Back
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleCancel}
              disabled={submitting}
              className={cn(motion.btnDestructive, 'shrink-0')}
            >
              Cancel
            </button>
            {formStep < 3 ? (
              <button
                type="button"
                onClick={() => void handleNext()}
                disabled={submitting || stepSaving}
                className={cn(
                  motion.btnPrimary,
                  'inline-flex shrink-0 items-center gap-2 transition-all duration-200 hover:-translate-y-px disabled:translate-y-0'
                )}
              >
                {stepSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    Save & Continue
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void submitForm()}
                disabled={submitting}
                className={cn(
                  motion.btnPrimary,
                  'shrink-0 transition-all duration-200 hover:-translate-y-px'
                )}
              >
                {submitting ? 'Submitting...' : 'Final Submit'}
              </button>
            )}
          </div>
        </div>
      </div>

      {helpOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className={cn(motion.card, 'w-full max-w-lg p-6 shadow-xl')}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="single-product-help-title"
          >
            <h2 id="single-product-help-title" className="text-lg font-semibold text-foreground">
              How to fill the form
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              <li>Enter the product name and a clear description of the product.</li>
              <li>Select the correct GreenPro category for your product.</li>
              <li>Add at least one manufacturing unit with plant name, address, state, and city.</li>
              <li>Use &quot;Add plant&quot; if the product is manufactured at multiple locations.</li>
              <li>Review all details on the Review step, accept the terms, then click Final Submit.</li>
            </ul>
            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => setHelpOpen(false)} className={motion.btnPrimary}>
                Got it
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmActionModal
        open={successModalOpen}
        title="Product created successfully"
        description={
          <>
            Please go to EOI List to view recently created product or{' '}
            <Link
              href={vendorRoute('/eoi-list')}
              className="font-semibold text-primary hover:underline"
              onClick={() => setSuccessModalOpen(false)}
            >
              Click Here
            </Link>
          </>
        }
        cancelLabel="Close"
        confirmLabel="Go to EOI List"
        confirmVariant="primary"
        onCancel={() => setSuccessModalOpen(false)}
        onConfirm={() => {
          setSuccessModalOpen(false);
          router.push(vendorRoute('/eoi-list'));
        }}
      />

      <ConfirmActionModal
        open={pendingPlantDeleteIndex != null}
        title="Delete manufacturing unit?"
        description={
          pendingPlantDeleteName ? (
            <>
              Are you sure you want to delete the manufacturing unit{' '}
              <span className="break-words font-medium text-foreground [overflow-wrap:anywhere]">
                &quot;{pendingPlantDeleteName}&quot;
              </span>
              ? This action cannot be undone.
            </>
          ) : (
            'Are you sure you want to delete this manufacturing unit row? This action cannot be undone.'
          )
        }
        cancelLabel="Cancel"
        confirmLabel="Delete"
        onCancel={() => setPendingPlantDeleteIndex(null)}
        onConfirm={() => {
          if (pendingPlantDeleteIndex == null) return;
          removePlant(pendingPlantDeleteIndex);
          setPendingPlantDeleteIndex(null);
        }}
      />
    </MainLayout>
  );
}
