"use client";

import { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { PortalActionCell } from "@/components/portal/portal-actions";
import {
  PortalTableCell,
  PortalTableHead,
  PortalTableTh,
  PortalTableWrap,
} from "@/components/portal/portal-table";
import { PortalPagination } from "@/components/portal/portal-pagination";
import { TableIconButton } from "@/components/ui/TableIconButton";
import { cn } from "@/lib/cn";
import { motion } from "@/lib/motion";
import { tableIconDeleteClassName } from "@/lib/tableIconButtonStyles";
import { VENDOR_FIELD_ERROR_TEXT_XS } from "@/lib/vendorFieldErrorTextClass";
import type { BulkPlantField, BulkPreviewProduct } from "@/lib/bulkProductPreviewValidation";

const PREVIEW_HEADERS = [
  "Product Name",
  "Product Details",
  "Plant Name",
  "Plant Address",
  "Country",
  "State",
  "City",
  "Actions",
] as const;

const previewInputClass =
  "w-full min-w-[7rem] rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted-foreground";
const previewInputErrorClass = "border-destructive/50 focus:border-destructive focus:ring-destructive/15";
const errorTextClass = VENDOR_FIELD_ERROR_TEXT_XS;
const BULK_PREVIEW_PAGE_SIZE = 20;

function PreviewEditableCell({
  value,
  error,
  disabled,
  onChange,
  onBlur,
}: {
  value: string;
  error?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onBlur?: () => void;
}) {
  return (
    <div className="min-w-[7rem]">
      <input
        type="text"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        className={cn(previewInputClass, error && previewInputErrorClass)}
      />
      {error ? <p className={cn(errorTextClass, "mt-1")}>{error}</p> : null}
    </div>
  );
}

type BulkProductPreviewTableProps = {
  products: BulkPreviewProduct[];
  previewIssueCount: number;
  previewValidating: boolean;
  submitting?: boolean;
  formLocked?: boolean;
  submitDisabled?: boolean;
  onSubmit: () => void;
  onRemoveProduct: (index: number) => void;
  onProductFieldChange: (
    productIndex: number,
    field: "productName" | "productDetails",
    value: string
  ) => void;
  onPlantFieldChange: (
    productIndex: number,
    plantIndex: number,
    field: BulkPlantField,
    value: string
  ) => void;
  onGeographyFieldBlur: (productIndex: number) => void;
};

export function BulkProductPreviewTable({
  products,
  previewIssueCount,
  previewValidating,
  submitting = false,
  formLocked = false,
  submitDisabled = false,
  onSubmit,
  onRemoveProduct,
  onProductFieldChange,
  onPlantFieldChange,
  onGeographyFieldBlur,
}: BulkProductPreviewTableProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const plantCount = products.reduce((sum, product) => sum + product.plants.length, 0);
  const inputsDisabled = formLocked || submitting || previewValidating;
  const deleteDisabled = formLocked || submitting;
  const totalPages = Math.max(1, Math.ceil(products.length / BULK_PREVIEW_PAGE_SIZE));

  useEffect(() => {
    setCurrentPage((page) => (page > totalPages ? totalPages : page));
  }, [totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [products.length]);

  const pagedProducts = useMemo(() => {
    const start = (currentPage - 1) * BULK_PREVIEW_PAGE_SIZE;
    const end = start + BULK_PREVIEW_PAGE_SIZE;
    return products.slice(start, end).map((product, offset) => ({
      product,
      productIndex: start + offset,
    }));
  }, [products, currentPage]);

  return (
    <div className={cn(motion.card, "overflow-hidden")}>
      <div className="border-b border-border-subtle px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Preview Products</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {products.length} products, {plantCount} plants (showing up to {BULK_PREVIEW_PAGE_SIZE} products per
            page)
          </p>
          {previewValidating ? (
            <p className="mt-1 text-sm text-muted-foreground">Checking countries and states...</p>
          ) : previewIssueCount > 0 ? (
            <p className={cn(errorTextClass, "mt-1")}>
              {previewIssueCount} issue{previewIssueCount === 1 ? "" : "s"} need review in the table
              below.
            </p>
          ) : (
            <p className="mt-1 text-sm font-medium text-primary">
              All preview rows are ready to submit.
            </p>
          )}
        </div>
      </div>

      <PortalTableWrap minWidth="1100px" className="pb-2">
        <PortalTableHead>
          {PREVIEW_HEADERS.map((header) => (
            <PortalTableTh
              key={header}
              align={header === "Actions" ? "center" : "left"}
              className={header === "Actions" ? "w-24" : undefined}
            >
              {header}
            </PortalTableTh>
          ))}
        </PortalTableHead>
        <tbody>
          {pagedProducts.map(({ product, productIndex }) => {
            if (product.plants.length === 0) {
              return (
                <tr
                  key={`${productIndex}-empty`}
                  className={cn(motion.tableRow, "category-table-row")}
                >
                  <PortalTableCell className="align-top">
                    <PreviewEditableCell
                      value={product.productName}
                      error={product.fieldErrors.productName}
                      disabled={inputsDisabled}
                      onChange={(value) => onProductFieldChange(productIndex, "productName", value)}
                    />
                  </PortalTableCell>
                  <PortalTableCell className="max-w-xs align-top">
                    <PreviewEditableCell
                      value={product.productDetails}
                      error={product.fieldErrors.productDetails}
                      disabled={inputsDisabled}
                      onChange={(value) => onProductFieldChange(productIndex, "productDetails", value)}
                    />
                  </PortalTableCell>
                  <PortalTableCell className="align-top text-sm text-muted-foreground" colSpan={5}>
                    {product.fieldErrors.plants ? (
                      <p className={errorTextClass}>{product.fieldErrors.plants}</p>
                    ) : (
                      "Add at least one plant in the Excel file."
                    )}
                  </PortalTableCell>
                  <PortalActionCell>
                    <TableIconButton
                      icon={Trash2}
                      label="Delete product"
                      className={tableIconDeleteClassName}
                      disabled={deleteDisabled}
                      onClick={() => onRemoveProduct(productIndex)}
                    />
                  </PortalActionCell>
                </tr>
              );
            }

            return product.plants.map((plant, plantIndex) => (
              <tr
                key={`${productIndex}-${plantIndex}`}
                className={cn(motion.tableRow, "category-table-row")}
              >
                {plantIndex === 0 ? (
                  <>
                    <PortalTableCell className="align-top" rowSpan={product.plants.length}>
                      <PreviewEditableCell
                        value={product.productName}
                        error={product.fieldErrors.productName}
                        disabled={inputsDisabled}
                        onChange={(value) => onProductFieldChange(productIndex, "productName", value)}
                      />
                    </PortalTableCell>
                    <PortalTableCell className="max-w-xs align-top" rowSpan={product.plants.length}>
                      <PreviewEditableCell
                        value={product.productDetails}
                        error={product.fieldErrors.productDetails}
                        disabled={inputsDisabled}
                        onChange={(value) =>
                          onProductFieldChange(productIndex, "productDetails", value)
                        }
                      />
                    </PortalTableCell>
                  </>
                ) : null}
                <PortalTableCell className="align-top">
                  <PreviewEditableCell
                    value={plant.plantName}
                    error={plant.fieldErrors.plantName}
                    disabled={inputsDisabled}
                    onChange={(value) =>
                      onPlantFieldChange(productIndex, plantIndex, "plantName", value)
                    }
                  />
                </PortalTableCell>
                <PortalTableCell className="max-w-xs align-top">
                  <PreviewEditableCell
                    value={plant.plantLocation}
                    error={plant.fieldErrors.plantLocation}
                    disabled={inputsDisabled}
                    onChange={(value) =>
                      onPlantFieldChange(productIndex, plantIndex, "plantLocation", value)
                    }
                  />
                </PortalTableCell>
                <PortalTableCell className="align-top">
                  <PreviewEditableCell
                    value={plant.countryName}
                    error={plant.fieldErrors.countryName}
                    disabled={inputsDisabled}
                    onChange={(value) =>
                      onPlantFieldChange(productIndex, plantIndex, "countryName", value)
                    }
                    onBlur={() => onGeographyFieldBlur(productIndex)}
                  />
                </PortalTableCell>
                <PortalTableCell className="align-top">
                  <PreviewEditableCell
                    value={plant.stateName}
                    error={plant.fieldErrors.stateName}
                    disabled={inputsDisabled}
                    onChange={(value) =>
                      onPlantFieldChange(productIndex, plantIndex, "stateName", value)
                    }
                    onBlur={() => onGeographyFieldBlur(productIndex)}
                  />
                </PortalTableCell>
                <PortalTableCell className="align-top">
                  <PreviewEditableCell
                    value={plant.city}
                    error={plant.fieldErrors.city}
                    disabled={inputsDisabled}
                    onChange={(value) => onPlantFieldChange(productIndex, plantIndex, "city", value)}
                  />
                </PortalTableCell>
                {plantIndex === 0 ? (
                  <PortalActionCell rowSpan={product.plants.length}>
                    <TableIconButton
                      icon={Trash2}
                      label="Delete product"
                      className={tableIconDeleteClassName}
                      disabled={deleteDisabled}
                      onClick={() => onRemoveProduct(productIndex)}
                    />
                  </PortalActionCell>
                ) : null}
              </tr>
            ));
          })}
        </tbody>
      </PortalTableWrap>

      <div className="border-t border-border-subtle px-5 py-3">
        <PortalPagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          disabled={inputsDisabled}
        />
      </div>

      <div className="sticky bottom-0 z-10 flex flex-col gap-3 border-t border-border-subtle bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {submitting
            ? "Submitting products. Please wait..."
            : previewIssueCount > 0
              ? "Fix highlighted issues before submitting."
              : "Review the preview table, then submit when ready."}
        </p>
        <button
          type="button"
          onClick={() => {
            if (submitDisabled) return;
            onSubmit();
          }}
          disabled={submitDisabled}
          className={cn(motion.btnPrimary, "h-10 w-full shrink-0 px-8 sm:w-auto")}
        >
          {submitting ? "Submitting..." : "Submit Products"}
        </button>
      </div>
    </div>
  );
}
