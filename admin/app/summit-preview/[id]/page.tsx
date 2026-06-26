"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import axios from "axios";
import { SummitPublicBody } from "@/components/summit/SummitPublicBody";
import { getSummit } from "@/lib/summitApi";
import { formatApiError } from "@/lib/formatApiError";
import type { SummitData } from "@/lib/summit.types";
import { Button } from "@/components/ui/Button";

/** Full-bleed public-style preview (no admin sidebar or preview toolbar). */
export default function SummitPublicPreviewPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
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
            setLoadError(axios.isAxiosError(err) ? formatApiError(err) : "Failed to load preview");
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
      <main className="flex min-h-screen items-center justify-center bg-white text-sm text-gray-500">
        Loading…
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white px-3 text-center sm:px-6">
        <h1 className="text-lg font-semibold text-gray-900">Could not load summit</h1>
        <p className="text-sm text-gray-500">{loadError}</p>
        <Link href="/dashboard/summit">
          <Button variant="outline" size="sm">
            Back to all summits
          </Button>
        </Link>
      </main>
    );
  }

  if (data === null) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white px-3 text-center sm:px-6">
        <h1 className="text-lg font-semibold text-gray-900">Summit not found</h1>
        <Link href="/dashboard/summit">
          <Button variant="outline" size="sm">
            Back to all summits
          </Button>
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white">
      <SummitPublicBody data={data} />
    </main>
  );
}
