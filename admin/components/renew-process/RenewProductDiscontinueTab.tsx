"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FiAlertTriangle, FiTrash2 } from "react-icons/fi";
import { toast } from "@/lib/toast";
import { useRenewalContext } from "@/context/RenewalContext";
import { Button } from "@/components/ui/Button";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { formatApiError } from "@/lib/formatApiError";
import {
  formatDiscontinueStatusLabel,
  isProductDiscontinueDeletable,
  type RenewDiscontinueProductRow,
} from "@/lib/renew/productDiscontinue";
import {
  discontinueRenewProduct,
  fetchRenewDiscontinueProducts,
  isProductDiscontinueConflictError,
} from "@/lib/renew/productDiscontinue.service";
import { isAxiosTimeoutError } from "@/lib/renew/renewMutationTimeout";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";

type TableRow = RenewDiscontinueProductRow & { _sno: number };

export default function RenewProductDiscontinueTab() {
  const { urnNo, refetchAll } = useRenewalContext();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [products, setProducts] = useState<RenewDiscontinueProductRow[]>([]);
  const [pendingProduct, setPendingProduct] = useState<RenewDiscontinueProductRow | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const rows = await fetchRenewDiscontinueProducts(urnNo);
      setProducts(rows);
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Failed to load products";
      setLoadError(msg);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [urnNo]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const tableRows: TableRow[] = useMemo(
    () => products.map((p, idx) => ({ ...p, _sno: idx + 1 })),
    [products]
  );

  const closeConfirm = () => {
    if (deletingId) return;
    setPendingProduct(null);
  };

  const confirmDiscontinue = async () => {
    if (!pendingProduct) return;
    setDeletingId(pendingProduct.id);
    try {
      await discontinueRenewProduct({
        urnNo,
        productId: pendingProduct.id,
      });
      toast.success("Product discontinued. Remaining EOI numbers have been rearranged.");
      setPendingProduct(null);
      await loadProducts();
      void refetchAll();
    } catch (e) {
      if (isProductDiscontinueConflictError(e)) {
        toast.error("This product was already discontinued. Refreshing list.");
        setPendingProduct(null);
        await loadProducts();
        return;
      }
      const msg = isAxiosTimeoutError(e)
        ? "Discontinue is taking longer than usual (EOI resequence). Please wait and refresh if the list does not update."
        : axios.isAxiosError(e)
          ? formatApiError(e)
          : e instanceof Error
            ? e.message
            : "Failed to discontinue product";
      toast.error(msg);
    } finally {
      setDeletingId(null);
    }
  };

  const columns: DataTableColumn<TableRow>[] = [
    {
      header: "S.No",
      accessor: "_sno",
      widthClassName: "w-12",
      align: "center",
    },
    {
      header: "EOI No",
      accessor: "eoiNo",
      widthClassName: "w-[140px]",
      render: (val) => (
        <span className="block truncate font-medium" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Product Name",
      accessor: "productName",
      render: (val) => (
        <span className="block whitespace-normal break-words" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Added On",
      accessor: "createdAt",
      widthClassName: "w-[120px]",
      align: "center",
    },
    {
      header: "Status",
      accessor: "productStatus",
      widthClassName: "w-[120px]",
      align: "center",
      render: (_val, row) => (
        <span className="text-xs text-gray-600 dark:text-gray-400">
          {formatDiscontinueStatusLabel(row.productStatus)}
        </span>
      ),
    },
    {
      header: "Action",
      accessor: "id",
      widthClassName: "w-[100px]",
      align: "center",
      render: (_val, row) => {
        const deletable = isProductDiscontinueDeletable(row.productStatus);
        if (!deletable) {
          return <span className="text-[10px] text-gray-400">Read-only</span>;
        }
        return (
          <Button
            type="button"
            variant="icon"
            className="h-9 w-9 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
            disabled={!!deletingId}
            onClick={() => setPendingProduct(row)}
            aria-label={`Discontinue ${row.eoiNo}`}
            title="Remove product"
          >
            <FiTrash2 className="h-5 w-5 shrink-0" aria-hidden />
          </Button>
        );
      },
    },
  ];

  if (loading) {
    return (
      <div className={`${urnDetailsTheme.contentCard} py-12 text-center text-sm text-gray-500`}>
        Loading products…
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-3">
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {loadError}
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadProducts()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className={`${urnDetailsTheme.contentCard} space-y-4`}>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        Remove certified products you no longer want to renew. Each removal soft-deletes the
        product and rearranges the remaining EOI numbers. This action cannot be undone from this
        screen.
      </p>

      <DataTable
        size="sm"
        containerClassName="rounded-xl"
        columns={columns}
        data={tableRows}
        getRowKey={(r) => r.id}
        emptyLabel="No active certified products on this URN"
      />

      <ConfirmActionModal
        open={!!pendingProduct}
        title="Discontinue product"
        description={
          pendingProduct ? (
            <div className="space-y-3">
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Are you sure you want to discontinue the selected product(s)?
              </p>
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
                <div className="flex gap-2">
                  <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-semibold">This action cannot be undone from this screen.</p>
                    <p className="text-xs leading-relaxed">
                      {pendingProduct.productName} ({pendingProduct.eoiNo}) will be discontinued and remaining EOI
                      numbers will be rearranged.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            ""
          )
        }
        confirmLabel="Discontinue"
        confirmVariant="danger"
        onCancel={closeConfirm}
        onConfirm={() => void confirmDiscontinue()}
        isLoading={!!deletingId}
        loadingConfirmLabel="Discontinuing…"
      />
    </div>
  );
}
