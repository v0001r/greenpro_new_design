"use client";

import { useEffect, useState } from "react";
import { VisitorAnalyticsCard } from "@/components/dashboard/VisitorAnalyticsCard";
import type { AdminDashboardFilters } from "@/lib/adminDashboardFilters";
import {
  EMPTY_VISITOR_ANALYTICS,
  fetchVisitorAnalytics,
  isVisitorAnalyticsEmpty,
  type VisitorAnalyticsWidget,
} from "@/lib/visitorAnalyticsApi";

export function VisitorAnalyticsSection({
  apiFilters,
  overviewData,
  overviewLoading,
}: {
  apiFilters?: AdminDashboardFilters;
  overviewData?: VisitorAnalyticsWidget | null;
  overviewLoading?: boolean;
}) {
  const [data, setData] = useState<VisitorAnalyticsWidget>(
    overviewData ?? EMPTY_VISITOR_ANALYTICS
  );
  const [widgetLoading, setWidgetLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setWidgetLoading(true);
      try {
        const fetched = await fetchVisitorAnalytics(apiFilters ?? {});
        if (cancelled) return;

        if (!isVisitorAnalyticsEmpty(fetched)) {
          setData(fetched);
          return;
        }

        if (overviewData && !isVisitorAnalyticsEmpty(overviewData)) {
          setData(overviewData);
          return;
        }

        setData(fetched);
      } catch {
        if (!cancelled) {
          setData(
            overviewData && !isVisitorAnalyticsEmpty(overviewData)
              ? overviewData
              : EMPTY_VISITOR_ANALYTICS
          );
        }
      } finally {
        if (!cancelled) setWidgetLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [apiFilters, overviewData]);

  return <VisitorAnalyticsCard data={data} loading={Boolean(overviewLoading || widgetLoading)} />;
}
