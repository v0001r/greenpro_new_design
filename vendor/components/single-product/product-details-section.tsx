import type { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import SingleSelectDropdown from '@/components/ui/SingleSelectDropdown';
import { ProductLivePreview } from '@/components/single-product/product-live-preview';
import {
  RegistrationFormField,
  regInputClass,
} from '@/components/single-product/registration-form-field';
import { cn } from '@/lib/cn';
import {
  getProductNameLengthValidationError,
  getProductNameValidationError,
  PRODUCT_NAME_MAX_LENGTH,
  sanitizeProductNameInput,
} from '@/lib/productNameValidation';
import {
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_DESCRIPTION_MIN_LENGTH,
  sanitizeProductDescriptionInput,
} from '@/lib/productDescriptionValidation';
import type { Category } from '@/services/product.service';

export type SingleProductFormValues = {
  productName: string;
  categoryId: string;
  productDetails: string;
  plants: {
    plantName: string;
    plantLocation: string;
    countryId: string;
    stateId: string;
    city: string;
  }[];
  termsAccepted: boolean;
};

export function ProductDetailsSection({
  register,
  setValue,
  productName,
  categoryId,
  productDetails,
  errors,
  categories,
  submitting,
  productNameLengthError,
  onProductNameLengthError,
  categoryLabel,
}: {
  register: UseFormRegister<SingleProductFormValues>;
  setValue: UseFormSetValue<SingleProductFormValues>;
  productName: string;
  categoryId: string;
  productDetails: string;
  errors: FieldErrors<SingleProductFormValues>;
  categories: Category[];
  submitting: boolean;
  productNameLengthError: string | null;
  onProductNameLengthError: (value: string | null) => void;
  categoryLabel: string;
}) {
  const nameValid = Boolean(productName?.trim()) && !errors.productName && !productNameLengthError;
  const categoryValid = Boolean(categoryId) && !errors.categoryId;
  const descriptionValid = Boolean(productDetails?.trim()) && !errors.productDetails;

  return (
    <section className="min-h-0 flex-1 space-y-4">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(220px,280px)] lg:items-start lg:gap-6">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <RegistrationFormField
              label="Product name"
              required
              error={errors.productName?.message ?? productNameLengthError ?? undefined}
              valid={nameValid}
              helper="Use the official product name as it appears on packaging."
            >
              <input
                {...register('productName', {
                  validate: (value) => getProductNameValidationError(value) ?? true,
                })}
                id="productName"
                type="text"
                placeholder="Enter product name"
                maxLength={PRODUCT_NAME_MAX_LENGTH}
                autoComplete="off"
                disabled={submitting}
                className={cn(
                  regInputClass(
                    Boolean(errors.productName || productNameLengthError),
                    nameValid
                  ),
                  'px-3'
                )}
                onChange={(event) => {
                  const sanitized = sanitizeProductNameInput(event.target.value);
                  event.target.value = sanitized;
                  setValue('productName', sanitized, { shouldDirty: true });
                  onProductNameLengthError(getProductNameLengthValidationError(sanitized) ?? null);
                }}
              />
            </RegistrationFormField>

            <RegistrationFormField
              label="Category"
              required
              error={errors.categoryId?.message}
              valid={categoryValid}
              showValidIcon={false}
              helper="Choose the category that best fits your product."
            >
              <SingleSelectDropdown
                className="w-full min-w-0 [&>button]:h-10 [&>button]:rounded-lg [&>button]:border-border-subtle [&>button]:bg-surface"
                dropdownMinWidth="min-w-0"
                value={categoryId}
                onChange={(value) =>
                  setValue('categoryId', value, { shouldDirty: true, shouldValidate: true })
                }
                options={[
                  { value: '', label: 'Select category' },
                  ...categories
                    .map((cat) => {
                      const categoryName = cat.name || '';
                      return { value: cat._id, label: categoryName || 'Unnamed Category' };
                    })
                    .filter((o) => o.value),
                ]}
                searchable
                searchPlaceholder="Search category..."
                placeholder="Select category"
                listScroll="short"
                disabled={submitting}
                errorMessage={errors.categoryId?.message || undefined}
              />
            </RegistrationFormField>
          </div>

          <RegistrationFormField
            label="Product description"
            required
            error={errors.productDetails?.message}
            valid={descriptionValid}
            showValidIcon={false}
            helper={`${productDetails.length}/${PRODUCT_DESCRIPTION_MAX_LENGTH} characters — at least ${PRODUCT_DESCRIPTION_MIN_LENGTH} required before final submit.`}
          >
            <textarea
              {...register('productDetails')}
              id="productDetails"
              placeholder="Brief description of product and materials"
              rows={5}
              maxLength={PRODUCT_DESCRIPTION_MAX_LENGTH}
              disabled={submitting}
              className={cn(
                regInputClass(Boolean(errors.productDetails)),
                'min-h-[120px] resize-y py-3'
              )}
              onChange={(event) => {
                const sanitized = sanitizeProductDescriptionInput(event.target.value);
                event.target.value = sanitized;
                setValue('productDetails', sanitized, { shouldDirty: true });
              }}
            />
          </RegistrationFormField>
        </div>

        <ProductLivePreview
          productName={productName || ''}
          categoryLabel={categoryLabel}
          description={productDetails}
          className="lg:sticky lg:top-24"
        />
      </div>
    </section>
  );
}
