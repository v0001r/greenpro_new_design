"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import MainLayout from "@/components/layout/MainLayout";
import { VendorDashboardBatch } from "@/components/dashboard/VendorDashboardBatch";
import {
  fetchVendorDashboardOverview,
  parseVendorDashboardOverviewResponse,
  type VendorDashboardOverview,
} from "@/lib/vendorDashboardOverviewApi";
import { isVendorProfileIncomplete403 } from "@/lib/vendorDashboardProgress";
import { extractVendorApiError } from "@/lib/vendorApiError";
import {
  getVendorProfileFormValues,
  getVendorProfileMissingSections,
  isVendorProfileCompleteForDashboard,
  markVendorDashboardProfileReady,
} from "@/lib/vendorProfile";
import { dispatchVendorProfileAccessRefresh } from "@/lib/vendorNavEvents";
import { useVendorNavGate } from "@/context/VendorNavGateContext";
import { vendorService } from "@/services/vendor.service";

const EMPTY_OVERVIEW: VendorDashboardOverview = parseVendorDashboardOverviewResponse({});

function DashboardContent() {
  const router = useRouter();
  const { setRequireProfileShellLock } = useVendorNavGate();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<VendorDashboardOverview>(EMPTY_OVERVIEW);
  const [vendorName, setVendorName] = useState<string | undefined>(undefined);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const fetchSeq = useRef(0);
  const redirectingRef = useRef(false);

  const handleProfileIncomplete403 = useCallback(async (): Promise<"redirected" | "ready"> => {
    if (redirectingRef.current) return "redirected";
    redirectingRef.current = true;
    setRequireProfileShellLock(true);

    try {
      let missing: "basic" | "contacts" = "basic";
      try {
        const profileRes = await vendorService.getProfile();
        const values = getVendorProfileFormValues(profileRes);
        if (isVendorProfileCompleteForDashboard(values)) {
          markVendorDashboardProfileReady();
          dispatchVendorProfileAccessRefresh();
          setRequireProfileShellLock(false);
          return "ready";
        }
        const missingSections = getVendorProfileMissingSections(values);
        if (missingSections.includes("contacts") && !missingSections.includes("basic")) {
          missing = "contacts";
        }
      } catch {
        /* use default missing=basic */
      }
      router.replace(`/profile/edit?from=dashboard&missing=${missing}`);
      return "redirected";
    } catch {
      router.replace("/profile/edit?from=dashboard");
      return "redirected";
    } finally {
      redirectingRef.current = false;
    }
  }, [router, setRequireProfileShellLock]);

  const loadDashboard = useCallback(async () => {
    const seq = ++fetchSeq.current;
    setLoading(true);
    setFetchError(null);

    try {
      const [overviewResult, profileResult] = await Promise.allSettled([
        fetchVendorDashboardOverview(),
        vendorService.getProfile(),
      ]);

      if (seq !== fetchSeq.current) return;

      if (overviewResult.status !== "fulfilled") {
        throw overviewResult.reason;
      }

      setOverview(overviewResult.value);
      setRequireProfileShellLock(false);

      if (profileResult.status === "fulfilled") {
        const values = getVendorProfileFormValues(profileResult.value);
        const name = values.name?.trim() || values.companyName?.trim();
        if (name) setVendorName(name);
      }
    } catch (error: unknown) {
      if (seq !== fetchSeq.current) return;
      const { message, status } = extractVendorApiError(error);

      if (status === 403 && isVendorProfileIncomplete403(message)) {
        const outcome = await handleProfileIncomplete403();
        if (outcome === "ready") {
          try {
            const retry = await fetchVendorDashboardOverview();
            setOverview(retry);
            setRequireProfileShellLock(false);
            return;
          } catch (retryError: unknown) {
            const retryMsg = extractVendorApiError(retryError).message;
            setFetchError(retryMsg || message);
            toast.error(retryMsg || message);
            return;
          }
        }
        return;
      }

      console.error("Failed to fetch dashboard overview:", error);
      setFetchError(message);
      toast.error(message);
    } finally {
      if (seq === fetchSeq.current) {
        setLoading(false);
      }
    }
  }, [handleProfileIncomplete403, setRequireProfileShellLock]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const showError = fetchError && !loading;

  if (loading && overview.kpiCards.length === 0) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden />
        <span className="sr-only">Loading dashboard</span>
      </div>
    );
  }

  return (
    <>
      {showError ? (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <p>{fetchError}</p>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="mt-2 font-medium underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      ) : null}

      <VendorDashboardBatch overview={overview} vendorName={vendorName} loading={loading} />
    </>
  );
}

export default function DashboardPage() {
  return (
    <MainLayout>
      <Suspense
        fallback={
          <div className="flex min-h-[420px] items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden />
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </MainLayout>
  );
}
