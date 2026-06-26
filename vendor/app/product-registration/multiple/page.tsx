'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';
import MainLayout from '@/components/layout/MainLayout';
import { BulkProductPreviewTable } from '@/components/product-registration/BulkProductPreviewTable';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { PageHeader } from '@/components/portal-shell';
import { PortalPage } from '@/components/portal/portal-page';
import SingleSelectDropdown from '@/components/ui/SingleSelectDropdown';
import { productService, Category, Country } from '@/services/product.service';
import { AlertCircle, Download, FileText } from 'lucide-react';
import { UploadZoneShell } from '@/components/ds/upload-zone';
import { motion } from '@/lib/motion';
// Dynamic import for xlsx to reduce initial bundle size
import * as XLSX from 'xlsx';
import { publicPath } from '@/lib/publicPath';
import { parseBulkProductExcelRows } from '@/lib/bulkProductExcelParser';
import { normalizeProductNameForSubmit } from '@/lib/productNameValidation';
import { sanitizeProductDescriptionInput } from '@/lib/productDescriptionValidation';
import {
  BulkPlantField,
  BulkPreviewProduct,
  applyBulkPreviewProductNameChange,
  bulkPreviewHasBlockingErrors,
  countBulkPreviewIssues,
  createBulkPreviewProducts,
  getFirstBulkPreviewSubmitError,
  runBulkPreviewFieldValidations,
  validateBulkPreviewProducts,
} from '@/lib/bulkProductPreviewValidation';
import { cn } from '@/lib/cn';

interface ExcelProductRow {
  [key: string]: any; // Dynamic columns like 'Product Name', 'PLANT NAME 1', 'COUNTRY 1', etc.
}

const MAX_EXCEL_UPLOAD_BYTES = 5 * 1024 * 1024;

export default function MultipleProductRegistrationPage() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [isCategoryEnabled, setIsCategoryEnabled] = useState(false);
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelFileError, setExcelFileError] = useState('');
  const [parsedProducts, setParsedProducts] = useState<BulkPreviewProduct[]>([]);
  const [parsingProgress, setParsingProgress] = useState<string>('');
  const [previewValidating, setPreviewValidating] = useState(false);
  const parsedProductsRef = useRef<BulkPreviewProduct[]>([]);
  const countriesRef = useRef<Country[]>([]);
  const excelInputRef = useRef<HTMLInputElement>(null);
  const geographyValidateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geographyValidationGenerationRef = useRef(0);
  const bulkValidateGenerationRef = useRef(0);
  const statesByCountryIdRef = useRef<Map<string, Awaited<ReturnType<typeof productService.getStates>>>>(new Map());
  const [removeProductIndex, setRemoveProductIndex] = useState<number | null>(null);

  useEffect(() => {
    parsedProductsRef.current = parsedProducts;
  }, [parsedProducts]);

  useEffect(() => {
    countriesRef.current = countries;
  }, [countries]);

  const buildGeographyContext = useCallback(() => ({
    countries: countriesRef.current,
    searchCountry: (name: string) => productService.searchCountry(name),
    loadStates: async (countryId: string) => {
      const cached = statesByCountryIdRef.current.get(countryId);
      if (cached) return cached;
      const states = await productService.getStates(countryId);
      statesByCountryIdRef.current.set(countryId, states);
      return states;
    },
    searchState: (name: string, countryId: string) => productService.searchState(name, countryId),
  }), []);

  const refreshBulkPreview = useCallback(
    async (
      products: BulkPreviewProduct[],
      options?: Parameters<typeof validateBulkPreviewProducts>[2]
    ) => {
      return validateBulkPreviewProducts(products, buildGeographyContext(), options);
    },
    [buildGeographyContext]
  );

  const handleProductFieldChange = (
    productIndex: number,
    field: 'productName' | 'productDetails',
    value: string
  ) => {
    setParsedProducts((current) => {
      let liveProductNameError: string | undefined;
      const next = current.map((product, pi) => {
        if (pi !== productIndex) return product;
        if (field === 'productName') {
          const applied = applyBulkPreviewProductNameChange(value);
          liveProductNameError = applied.liveError;
          return { ...product, productName: applied.productName };
        }
        return {
          ...product,
          productDetails: sanitizeProductDescriptionInput(value),
        };
      });
      const validated = runBulkPreviewFieldValidations(next);
      if (field === 'productName' && liveProductNameError) {
        validated[productIndex] = {
          ...validated[productIndex],
          fieldErrors: {
            ...validated[productIndex].fieldErrors,
            productName: liveProductNameError,
          },
        };
      }
      return validated;
    });
  };

  const handleCategoryChange = (nextCategoryId: string) => {
    if (submitting || previewValidating || parsingProgress) return;
    if (nextCategoryId === selectedCategoryId) return;
    setSelectedCategoryId(nextCategoryId);
    if (parsedProductsRef.current.length > 0 && nextCategoryId) {
      toast.success('Category updated. Uploaded products will be registered under the selected category.');
    }
  };

  const resetExcelInput = () => {
    if (excelInputRef.current) {
      excelInputRef.current.value = '';
    }
  };

  const handlePlantFieldChange = (
    productIndex: number,
    plantIndex: number,
    field: BulkPlantField,
    value: string
  ) => {
    setParsedProducts((current) => {
      const next = current.map((product, pi) => {
        if (pi !== productIndex) return product;
        return {
          ...product,
          plants: product.plants.map((plant, pli) =>
            pli === plantIndex ? { ...plant, [field]: value } : plant
          ),
        };
      });
      return runBulkPreviewFieldValidations(next);
    });
  };

  const handleGeographyFieldBlur = useCallback((productIndex: number) => {
    if (geographyValidateTimerRef.current) {
      clearTimeout(geographyValidateTimerRef.current);
    }

    geographyValidateTimerRef.current = setTimeout(() => {
      void (async () => {
        const generation = geographyValidationGenerationRef.current + 1;
        geographyValidationGenerationRef.current = generation;
        setPreviewValidating(true);
        try {
          const current = parsedProductsRef.current;
          if (!current[productIndex]) return;
          const resolved = await refreshBulkPreview(current, {
            onlyProductIndices: [productIndex],
          });
          if (generation !== geographyValidationGenerationRef.current) return;
          setParsedProducts(resolved);
        } catch (error: unknown) {
          console.error('Error validating preview geography:', error);
          toast.error('Failed to validate country and state details');
        } finally {
          if (generation === geographyValidationGenerationRef.current) {
            setPreviewValidating(false);
          }
        }
      })();
    }, 350);
  }, [refreshBulkPreview]);

  useEffect(() => {
    return () => {
      if (geographyValidateTimerRef.current) {
        clearTimeout(geographyValidateTimerRef.current);
      }
    };
  }, []);

  const sectionTitleClass =
    'text-xs font-semibold uppercase tracking-wider text-foreground';
  const sectionDescClass = 'mt-1 text-xs text-muted-foreground';
  const fieldLabelClass = 'mb-1.5 block text-sm font-medium text-foreground';
  const templateLinkClass =
    'group inline-flex w-full items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary-soft/40 hover:shadow-sm disabled:pointer-events-none disabled:opacity-60';

  // Fetch initial data
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        
        // Fetch categories and countries
        const [categoriesData, countriesData] = await Promise.all([
          productService.getCategories(),
          productService.getCountries(),
        ]);

        setCategories(categoriesData);
        setCountries(countriesData);
      } catch (error: any) {
        console.error('Error fetching initial data:', error);
        toast.error('Failed to load form data');
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, []);

  // Handle bulk upload rules download
  const handleDownloadRules = () => {
    const link = document.createElement('a');
    link.href = publicPath('/docs/GreenproBulkProductUploadRules.docx');
    link.download = 'GreenproBulkProductUploadRules.docx';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Rules document downloaded');
    // Enable category selection after clicking bulk upload rules
    setIsCategoryEnabled(true);
  };

  // Handle sample Excel download
  const handleDownloadSample = () => {
    const link = document.createElement('a');
    link.href = publicPath('/docs/sample_excel_upload_eoi.xlsx');
    link.download = 'sample_excel_upload_eoi.xlsx';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Sample Excel file downloaded');
  };

  // Handle Excel file upload and parsing
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (submitting || previewValidating || parsingProgress) return;

    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      setExcelFileError('Please upload a valid Excel file (.xlsx or .xls)');
      resetExcelInput();
      return;
    }

    if (file.size > MAX_EXCEL_UPLOAD_BYTES) {
      setExcelFileError('Excel file must be 5 MB or smaller');
      resetExcelInput();
      return;
    }

    setExcelFileError('');
    setParsedProducts([]);
    bulkValidateGenerationRef.current += 1;
    geographyValidationGenerationRef.current += 1;
    setExcelFile(file);
    setParsingProgress('Reading Excel file...');

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData: ExcelProductRow[] = XLSX.utils.sheet_to_json(worksheet);

          if (jsonData.length === 0) {
            setExcelFileError('Excel file is empty');
            setParsingProgress('');
            resetExcelInput();
            return;
          }

          setParsingProgress('Parsing products and plants...');

          const { products: parsedRows } = parseBulkProductExcelRows(jsonData);

          if (parsedRows.length === 0) {
            setExcelFileError('No product rows found in the Excel file.');
            setParsingProgress('');
            resetExcelInput();
            return;
          }

          setParsingProgress('Validating products and checking countries and states...');

          const previewProducts = createBulkPreviewProducts(parsedRows);
          const validateGeneration = bulkValidateGenerationRef.current + 1;
          bulkValidateGenerationRef.current = validateGeneration;
          const validatedProducts = await refreshBulkPreview(previewProducts, {
            onProgress: (completed, total) => {
              if (validateGeneration !== bulkValidateGenerationRef.current) return;
              setParsingProgress(`Validating products (${completed}/${total})...`);
            },
          });
          if (validateGeneration !== bulkValidateGenerationRef.current) return;
          setParsedProducts(validatedProducts);
          setParsingProgress('');
          setExcelFileError('');

          const issueCount = countBulkPreviewIssues(validatedProducts);
          toast.success(
            issueCount > 0
              ? `Loaded ${parsedRows.length} product row(s). ${issueCount} issue(s) need review below.`
              : `Loaded ${parsedRows.length} product row(s) from Excel file.`
          );
        } catch (error: any) {
          console.error('Error parsing Excel file:', error);
          setExcelFileError('Failed to parse Excel file. Please check the file format.');
          setParsingProgress('');
          setParsedProducts([]);
        } finally {
          resetExcelInput();
        }
      };
      reader.readAsArrayBuffer(file);
    } catch (error: any) {
      console.error('Error reading file:', error);
      setExcelFileError('Failed to read Excel file');
      setParsingProgress('');
      setParsedProducts([]);
      resetExcelInput();
    }
  };

  const handleRemoveProductClick = (index: number) => {
    if (submitting || parsingProgress) return;
    setRemoveProductIndex(index);
  };

  const confirmRemoveProduct = () => {
    if (removeProductIndex == null) return;
    const updated = parsedProductsRef.current.filter((_, i) => i !== removeProductIndex);
    setParsedProducts(updated);
    setRemoveProductIndex(null);
    toast.success('Product removed from preview');
  };

  const needsGeographyRefresh = (products: BulkPreviewProduct[]) =>
    products.some((product) =>
      product.plants.some(
        (plant) =>
          (plant.countryName.trim() && !plant.countryId) ||
          (plant.stateName.trim() && !plant.stateId)
      )
    );

  const extractApiMessage = (error: any): string => {
    const responseData = error?.response?.data;
    if (typeof responseData?.message === 'string' && responseData.message.trim()) {
      return responseData.message.trim();
    }
    if (typeof responseData?.error === 'string' && responseData.error.trim()) {
      return responseData.error.trim();
    }
    if (typeof responseData === 'string' && responseData.trim()) {
      return responseData.trim();
    }
    if (typeof error?.message === 'string' && error.message.trim()) {
      return error.message.trim();
    }
    return 'Failed to register products';
  };

  const isInvalidFileTypeError = (error: any): boolean => {
    const responseData = error?.response?.data;
    const joined = [
      extractApiMessage(error),
      typeof responseData === 'object' ? JSON.stringify(responseData) : '',
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return (
      joined.includes('invalid file type') ||
      joined.includes('only png') ||
      joined.includes('only jpeg') ||
      joined.includes('only pdf') ||
      joined.includes('.doc') ||
      joined.includes('.docx') ||
      joined.includes('.xls') ||
      joined.includes('.xlsx')
    );
  };

  // Handle bulk registration
  const handleBulkRegistration = async () => {
    if (submitting || previewValidating || parsingProgress) return;

    setSubmitting(true);

    try {
      if (!selectedCategoryId) {
        toast.error('Please select a category');
        return;
      }

      if (parsedProducts.length === 0) {
        toast.error('No products to register. Please upload an Excel file.');
        return;
      }

      const withFieldRules = runBulkPreviewFieldValidations(parsedProductsRef.current);
      let resolvedProducts = withFieldRules;

      if (needsGeographyRefresh(withFieldRules)) {
        resolvedProducts = await refreshBulkPreview(withFieldRules);
      }

      setParsedProducts(resolvedProducts);

      const submitError = getFirstBulkPreviewSubmitError(resolvedProducts);
      if (submitError) {
        toast.error(submitError);
        return;
      }

      const products = resolvedProducts.map((product) => ({
        categoryId: selectedCategoryId,
        productName: normalizeProductNameForSubmit(product.productName),
        productImage: 'string',
        productDetails: product.productDetails,
        productType: 0,
        plants: product.plants.map((plant) => ({
          plantName: plant.plantName,
          plantLocation: plant.plantLocation,
          countryId: plant.countryId!,
          stateId: plant.stateId!,
          city: plant.city,
        })),
      }));

      await productService.registerBulkProducts({ products });
      toast.success(`Successfully registered ${products.length} product(s)!`);

      setSelectedCategoryId('');
      setIsCategoryEnabled(false);
      setExcelFile(null);
      setExcelFileError('');
      setParsedProducts([]);
      resetExcelInput();
    } catch (error: any) {
      console.error('Error registering products:', error);
      const apiMessage = extractApiMessage(error);
      if (isInvalidFileTypeError(error)) {
        setExcelFileError(apiMessage);
      } else {
        toast.error(apiMessage);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const previewIssueCount = countBulkPreviewIssues(parsedProducts);
  const formLocked = submitting || previewValidating || Boolean(parsingProgress);
  const submitDisabled =
    formLocked ||
    !selectedCategoryId ||
    parsedProducts.length === 0 ||
    bulkPreviewHasBlockingErrors(parsedProducts);
  const categoryDropdownClass = cn(
    'w-full min-w-0 [&_button]:h-9 [&_button]:rounded-md [&_button]:text-sm [&_button]:border-border [&_button]:bg-surface',
    selectedCategoryId && '[&_button]:border-primary [&_button]:ring-1 [&_button]:ring-primary/15',
    (!isCategoryEnabled || formLocked) &&
      '[&_button]:cursor-not-allowed [&_button]:bg-surface-muted [&_button]:opacity-70'
  );

  if (loading) {
    return (
      <MainLayout>
        <PortalPage>
          <PageHeader
            title="Multiple Product Registration"
            subtitle="Upload an Excel file to register multiple products in one submission."
            breadcrumb={['Home', 'Product Registration', 'Multiple Product']}
          />
          <div className={cn(motion.card, 'p-6 sm:p-8')}>
            <p className="text-sm text-muted-foreground">Loading form data...</p>
          </div>
        </PortalPage>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <PortalPage>
        <PageHeader
          title="Multiple Product Registration"
          subtitle="Upload an Excel file to register multiple products in one submission."
          breadcrumb={['Home', 'Product Registration', 'Multiple Product']}
        />

        <div className={cn('relative p-6 sm:p-8', motion.card)}>
          <fieldset disabled={formLocked} className="m-0 min-w-0 border-0 p-0">
            {!isCategoryEnabled ? (
              <div className="mb-8 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <p className="text-sm font-medium text-amber-800">
                  Note: To enable category selection you must read the bulk upload rules
                </p>
              </div>
            ) : null}

            <div className="grid gap-8 lg:grid-cols-[3fr_7fr] lg:gap-10">
              <section className="space-y-8 lg:min-w-0">
                <div>
                  <h2 className={sectionTitleClass}>Download Templates</h2>
                  <p className={sectionDescClass}>
                    Download the bulk upload rules and sample Excel template before importing.
                  </p>
                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadRules}
                      disabled={formLocked}
                      className={templateLinkClass}
                    >
                      <FileText className="h-4 w-4 shrink-0 text-primary" />
                      <span className="flex-1 text-left font-medium">Bulk upload rules</span>
                      <Download className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary" />
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSample}
                      disabled={formLocked}
                      className={templateLinkClass}
                    >
                      <FileText className="h-4 w-4 shrink-0 text-primary" />
                      <span className="flex-1 text-left font-medium">Sample Excel template</span>
                      <Download className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary" />
                    </button>
                  </div>
                </div>

                <div>
                  <h2 className={sectionTitleClass}>Select Category</h2>
                  <p className={sectionDescClass}>
                    Choose the product category for this bulk upload.
                  </p>
                  <div className="mt-4">
                    <SingleSelectDropdown
                      className={categoryDropdownClass}
                      dropdownMinWidth="min-w-0"
                      label="Category"
                      labelClassName={fieldLabelClass}
                      required
                      value={selectedCategoryId}
                      onChange={handleCategoryChange}
                      options={categories
                        .map((cat) => {
                          const categoryName = cat.name || '';
                          return { value: cat._id, label: categoryName || 'Unnamed Category' };
                        })
                        .filter((option) => option.value)}
                      searchable
                      searchPlaceholder="Search category..."
                      placeholder="Select category"
                      listScroll="short"
                      disabled={!isCategoryEnabled || formLocked}
                    />
                  </div>
                </div>
              </section>

              {isCategoryEnabled && selectedCategoryId ? (
                <section className={cn('lg:min-w-0', motion.regStepEnter)}>
                  <div className="mb-4">
                    <h2 className={sectionTitleClass}>Upload File</h2>
                    <p className={sectionDescClass}>
                      Import your completed Excel template with product details.
                    </p>
                  </div>

                  <UploadZoneShell
                    disabled={formLocked}
                    hint="Supports .xlsx up to 5 MB"
                    onActivate={() => excelInputRef.current?.click()}
                    onBrowse={() => excelInputRef.current?.click()}
                    secondaryContent={
                      excelFile ? (
                        <p className="text-sm font-medium text-foreground">{excelFile.name}</p>
                      ) : undefined
                    }
                  >
                    <input
                      ref={excelInputRef}
                      id="excel-upload"
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={handleFileUpload}
                      disabled={formLocked}
                      className="hidden"
                    />
                  </UploadZoneShell>

                  {excelFileError ? (
                    <p className="mt-2 text-sm text-destructive" role="alert">
                      {excelFileError}
                    </p>
                  ) : null}
                  {parsingProgress ? (
                    <p className="mt-2 text-sm font-medium text-primary">{parsingProgress}</p>
                  ) : null}
                </section>
              ) : (
                <section className="flex min-h-[12rem] items-center justify-center rounded-xl border border-dashed border-border bg-surface-muted/40 px-6 py-10 text-center lg:min-w-0">
                  <p className="text-sm text-muted-foreground">
                    Select a category to enable file upload.
                  </p>
                </section>
              )}
            </div>
          </fieldset>
        </div>

        {parsedProducts.length > 0 ? (
          <BulkProductPreviewTable
            products={parsedProducts}
            previewIssueCount={previewIssueCount}
            previewValidating={previewValidating}
            submitting={submitting}
            formLocked={formLocked}
            submitDisabled={submitDisabled}
            onSubmit={handleBulkRegistration}
            onRemoveProduct={handleRemoveProductClick}
            onProductFieldChange={handleProductFieldChange}
            onPlantFieldChange={handlePlantFieldChange}
            onGeographyFieldBlur={handleGeographyFieldBlur}
          />
        ) : null}

        <ConfirmActionModal
          open={removeProductIndex != null}
          title="Remove product?"
          description={
            removeProductIndex != null ? (
              (() => {
                const product = parsedProducts[removeProductIndex];
                const productLabel = product?.productName.trim() || `Product ${removeProductIndex + 1}`;
                const plantCount = product?.plants.length ?? 0;
                return plantCount > 1
                  ? `"${productLabel}" and its ${plantCount} plants will be removed from the preview.`
                  : `"${productLabel}" will be removed from the preview.`;
              })()
            ) : (
              ''
            )
          }
          confirmLabel="Remove"
          confirmVariant="danger"
          onCancel={() => setRemoveProductIndex(null)}
          onConfirm={confirmRemoveProduct}
        />
      </PortalPage>
    </MainLayout>
  );
}
