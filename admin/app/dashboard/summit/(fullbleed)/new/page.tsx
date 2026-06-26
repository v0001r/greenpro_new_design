"use client";

import { useMemo } from "react";
import { SummitForm } from "@/components/summit/SummitForm";
import { emptySummit } from "@/lib/summit.types";

export default function NewSummitPage() {
  const initial = useMemo(() => emptySummit(), []);
  return <SummitForm initial={initial} mode="create" />;
}
