"use client";

import * as React from "react";
import { FiX } from "react-icons/fi";
import type { CategoryRow } from "@/components/category/CategoriesTable";
import { Button } from "@/components/ui/Button";

type ViewCategoryDrawerProps = {
  open: boolean;
  onClose: () => void;
  category: CategoryRow | null;
};

export function ViewCategoryDrawer({
  open,
  onClose,
  category,
}: ViewCategoryDrawerProps) {
  const resolvedImageUrl = React.useMemo(() => {
    if (!category) return null;
    if (category.imageUrl) return category.imageUrl;
    // Fallback to bundled public images so View always shows an image.
    return category.categoryId % 2 === 0 ? "/category.jpg" : "/category2.jpg";
  }, [category]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  React.useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />

      <aside
        className={`absolute right-0 top-0 flex min-h-0 h-[100dvh] w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[720px] ${open ? "translate-x-0" : "translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label="View Category"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            View Category
          </h2>
          <Button variant="icon" aria-label="Close" onClick={onClose}>
            <FiX size={18} />
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-4">
          {category ? (
            <>
              <div className="space-y-3">
                <div className="mx-auto h-[220px] w-[220px] overflow-hidden rounded-xl border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
                  {resolvedImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={resolvedImageUrl} alt="" className="h-full w-full object-cover" />
                  ) : null}
                </div>

                <div className="flex flex-wrap items-start gap-x-6 gap-y-1">
                  <div className="min-w-[145px]">
                    <div className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">
                      {category.name}
                    </div>
                  </div>
                  <div className="min-w-[125px] text-sm text-gray-600 dark:text-gray-300">
                    <div>
                      <span className="font-semibold">Category Id:</span>{" "}
                      {category.categoryId}
                    </div>
                  </div>
                  <div className="min-w-[125px] text-sm text-gray-600 dark:text-gray-300">
                    <div>
                      <span className="font-semibold">Status:</span>{" "}
                      {category.status ? "Active" : "Inactive"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">
                  Raw Materials
                </div>
                {category.rawMaterialForms.length > 0 ? (
                  <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                    {category.rawMaterialForms.map((rm) => (
                      <li key={rm} className="break-words">
                        {rm}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-sm text-gray-500 dark:text-gray-400">—</div>
                )}
              </div>
            </>
          ) : (
            <div className="text-sm text-gray-500 dark:text-gray-400">
              No category selected.
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

