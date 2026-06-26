"use client";

import { useMemo } from "react";
import {
  Award,
  ClipboardCheck,
  FileCheck2,
  MapPin,
  UserCheck,
} from "lucide-react";
import type { ApplicationRow } from "@/lib/vendorDashboardApplications";
import { computeStatusWidgetCounts } from "@/lib/vendorDashboardStatusCounts";

type StatusCard = {
  title: string;
  value: string;
  sub: string;
  icon: typeof UserCheck;
};

function StatusCardView({ card, loading }: { card: StatusCard; loading?: boolean }) {
  return (
    <div
      className={`rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${
        loading ? "animate-pulse" : ""
      }`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600/10">
        <card.icon className="h-5 w-5 text-emerald-700" />
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-900">{loading ? "—" : card.value}</p>
      <p className="mt-1 text-xs text-gray-500">{card.title}</p>
      <p className="mt-1 text-[11px] leading-snug text-gray-400">{card.sub}</p>
    </div>
  );
}

export function VendorStatusTrackingCards({
  rows,
  loading = false,
  upcomingVisits = 0,
}: {
  rows: ApplicationRow[];
  loading?: boolean;
  upcomingVisits?: number;
}) {
  const cards = useMemo((): StatusCard[] => {
    const c = computeStatusWidgetCounts(rows);
    const regTotal = c.registration.pending + c.registration.inReview + c.registration.complete;
    const docTotal = c.documents.notStarted + c.documents.inReview + c.documents.approved;
    const prodTotal =
      c.productApproval.pending +
      c.productApproval.submitted +
      c.productApproval.approved +
      c.productApproval.rejected;
    const certDisplay = rows.length ? c.certification.certified : 0;

    return [
      {
        title: "Registration status",
        value: String(regTotal),
        sub: `${c.registration.pending} pending · ${c.registration.inReview} in review · ${c.registration.complete} complete`,
        icon: UserCheck,
      },
      {
        title: "Document approval",
        value: String(docTotal),
        sub: `${c.documents.approved} approved · ${c.documents.inReview} in review`,
        icon: FileCheck2,
      },
      {
        title: "Product approval",
        value: String(prodTotal),
        sub: `${c.productApproval.pending} pending · ${c.productApproval.submitted} submitted`,
        icon: ClipboardCheck,
      },
      {
        title: "Site visit status",
        value: String(rows.length ? c.siteVisit.scheduled : upcomingVisits),
        sub: rows.length
          ? `${c.siteVisit.scheduled} with visit · ${c.siteVisit.none} not scheduled`
          : "Upcoming scheduled visits",
        icon: MapPin,
      },
      {
        title: "Certification status",
        value: String(certDisplay),
        sub: rows.length
          ? `${c.certification.certified} certified · ${c.certification.notCertified} not certified`
          : "Certified on this URN batch",
        icon: Award,
      },
    ];
  }, [rows, upcomingVisits]);

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-600">
        Status tracking
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <StatusCardView key={card.title} card={card} loading={loading} />
        ))}
      </div>
    </section>
  );
}
