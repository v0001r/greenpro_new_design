"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import axios from "axios";
import { SummitForm, parseSummitActiveTabParam } from "@/components/summit/SummitForm";
import { getSummit } from "@/lib/summitApi";
import { formatApiError } from "@/lib/formatApiError";
import type { SummitData } from "@/lib/summit.types";
import { Button } from "@/components/ui/Button";

export default function EditSummitPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = typeof params.id === "string" ? params.id : "";
  const initialActiveTab = parseSummitActiveTabParam(searchParams.get("tab"));
  const [data, setData] = useState<SummitData | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setData(null);
      return;
    }
    let cancelled = false;
    setData(undefined);
    setLoadError(null);
    void (async () => {
      try {
        const summit = await getSummit(id);
        if (!cancelled) setData(summit);
      } catch (err) {
        if (!cancelled) {
          if (axios.isAxiosError(err) && err.response?.status === 404) {
            setData(null);
          } else {
            setLoadError(axios.isAxiosError(err) ? formatApiError(err) : "Failed to load summit");
            setData(null);
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (data === undefined) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-500">Loading…</div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 px-3 text-center sm:px-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Could not load summit</h2>
        <p className="text-sm text-gray-500">{loadError}</p>
        <Link href="/dashboard/summit">
          <Button variant="outline" size="sm">
            Back to all summits
          </Button>
        </Link>
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 px-3 text-center sm:px-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Summit not found</h2>
        <p className="text-sm text-gray-500">It may have been deleted.</p>
        <Link href="/dashboard/summit">
          <Button variant="outline" size="sm">
            Back to all summits
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <SummitForm
      key={`${data.id}:${initialActiveTab ?? "basic"}`}
      initial={data}
      mode="edit"
      initialActiveTab={initialActiveTab}
    />
  );
}
