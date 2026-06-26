"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import {
  Image as ImageIcon,
  FileText,
  Info,
  Sparkles,
  ListChecks,
  Users,
  CalendarDays,
  Plus,
  Trash2,
  Settings,
  Eye,
  CheckCircle2,
  Award,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Save,
  Target,
  LineChart,
} from "lucide-react";
import { FiHome } from "react-icons/fi";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { SummitBoundedTextField } from "@/components/summit/SummitBoundedTextField";
import { SummitPdfTitleField } from "@/components/summit/SummitPdfTitleField";
import { SectionCard, FieldError, FieldHelp, FieldLabel, EmptyHint } from "@/components/summit/SectionCard";
import { FileDrop } from "@/components/summit/FileDrop";
import { validateStandardPdfFile } from "@/lib/standardPdfValidation";
import {
  STANDARD_DOCUMENT_ACCEPT_STRING,
  STANDARD_DOCUMENT_USER_MESSAGE,
} from "@/lib/standardDocumentUpload";
import { SUMMIT_IMAGE_ACCEPT, validateSummitImageFile } from "@/lib/summitImageValidation";
import { TagInput } from "@/components/summit/TagInput";
import { ReorderableItem, moveListItem } from "@/components/summit/ReorderableItem";
import { SummitBulletSection } from "@/components/summit/SummitBulletSection";
import { SummitRichTextSection } from "@/components/summit/SummitRichTextSection";
import {
  createSummit,
  fetchSummitFormMeta,
  publishSummit,
  saveSummitSection,
  SummitApiError,
  updateSummitFull,
  uploadSummitFile,
} from "@/lib/summitApi";
import {
  isSummitSlugConflict,
  isSummitYearConflict,
  normalizeSummitData,
  pickSummitYearFieldError,
} from "@/lib/summitMappers";
import { adminPath } from "@/lib/adminBasePath";
import { resolveMediaUrl } from "@/lib/resolveMediaUrl";
import { formatApiError } from "@/lib/formatApiError";
import {
  summitUid,
  SPONSOR_TIERS,
  SUMMIT_BANNER_ASPECT,
  SUMMIT_BANNER_HEIGHT,
  SUMMIT_BANNER_WIDTH,
  SUMMIT_SQUARE_IMAGE_ASPECT,
  SUMMIT_SQUARE_IMAGE_SIZE,
  SUMMIT_PDF_MAX_PER_CATEGORY,
  SUMMIT_YEAR_MIN,
  type SummitData,
  type SummitPdfItem,
  type SummitUploadType,
} from "@/lib/summit.types";
import { cn } from "@/lib/cn";
import { scrollToFirstInvalidField } from "@/lib/scrollToFirstInvalid";
import {
  clampSummitPdfTitleInput,
  hasSummitFieldErrors,
  SUMMIT_PDF_TITLE_MAX_LENGTH,
  SUMMIT_PDF_TITLE_MAX_MSG,
  SUMMIT_PDF_TITLE_MIN_LENGTH,
  SUMMIT_PDF_TITLE_MIN_MSG,
  SummitValidationError,
  SUMMIT_SECTION_NOTICE_KEY,
  SUMMIT_YEAR_DUPLICATE_MSG,
  summitDateInputBounds,
  validateBasicFields,
  validateSummitDateInYear,
  validateSummitSection,
  cloneSummitDataSnapshot,
  discardSummitTabDrafts,
  type SummitFieldErrors,
  SummitFieldUploadError,
  type SummitValidationContext,
} from "@/lib/summitFormValidation";

function openSummitPublicPreview(id: string): void {
  const summitId = id.trim();
  if (!summitId) return;
  window.open(adminPath(`/summit-preview/${summitId}`), "_blank", "noopener,noreferrer");
}

function summarizeSummitUploadError(err: unknown, fallback = "Upload failed"): string {
  if (err instanceof SummitValidationError) {
    return "Please complete and save Basic Info before uploading files.";
  }
  if (err instanceof SummitApiError && err.message.trim()) return err.message.trim();
  if (axios.isAxiosError(err)) return formatApiError(err);
  if (err instanceof Error && err.message.trim()) return err.message.trim();
  return fallback;
}

function stripImagesFromRichHtml(value: string): string {
  const raw = String(value ?? "");
  if (!raw || !/<img[\s>]/i.test(raw)) return raw;
  return raw.replace(/<img\b[^>]*>/gi, "");
}

function buildSummitYearOptions(selectedYear: string): string[] {
  const current = new Date().getFullYear();
  const years = new Set<string>();
  for (let y = current; y >= SUMMIT_YEAR_MIN; y--) {
    years.add(String(y));
  }
  const selected = selectedYear.trim();
  const selectedNum = Number(selected);
  if (selected && !Number.isNaN(selectedNum)) {
    years.add(selected);
  }
  return Array.from(years).sort((a, b) => Number(b) - Number(a));
}

const summitFormDropdownLabelClass =
  "mb-1 block text-sm font-medium normal-case tracking-normal text-gray-700 dark:text-gray-300";

const SECTION_NAV = [
  { id: "basic", label: "Basic Info", icon: Settings },
  { id: "banners", label: "Hero Banners", icon: ImageIcon },
  { id: "pdfs", label: "Downloads", icon: FileText },
  { id: "about", label: "About GreenPro", icon: Info },
  { id: "summit", label: "About Summit", icon: Sparkles },
  { id: "highlights", label: "Highlights", icon: ListChecks },
  { id: "focused-area", label: "Focused Area", icon: Target },
  { id: "event-outcomes", label: "Event Outcomes", icon: LineChart },
  { id: "speakers", label: "Speakers", icon: Users },
  { id: "agenda", label: "Agenda", icon: CalendarDays },
  { id: "sponsors", label: "Sponsors", icon: Award },
] as const;

type SummitSectionId = (typeof SECTION_NAV)[number]["id"];

export function parseSummitActiveTabParam(raw: string | null | undefined): SummitSectionId | undefined {
  if (!raw) return undefined;
  return SECTION_NAV.some((section) => section.id === raw) ? (raw as SummitSectionId) : undefined;
}

type SummitFormItemDeleteKind =
  | "banner"
  | "speaker"
  | "sponsor"
  | "pdf-industrial"
  | "pdf-buildings"
  | "highlight"
  | "focus-area"
  | "event-outcome";

type SummitFormPendingItemDelete = {
  kind: SummitFormItemDeleteKind;
  id: string;
};

function summitItemDeleteTitle(kind: SummitFormItemDeleteKind): string {
  switch (kind) {
    case "banner":
      return "Delete banner?";
    case "speaker":
      return "Delete speaker?";
    case "sponsor":
      return "Delete sponsor?";
    case "pdf-industrial":
    case "pdf-buildings":
      return "Delete PDF?";
    case "highlight":
      return "Delete highlight?";
    case "focus-area":
      return "Delete focus area?";
    case "event-outcome":
      return "Delete outcome?";
  }
}

function summitItemDeleteSuccessMessage(kind: SummitFormItemDeleteKind): string {
  switch (kind) {
    case "banner":
      return "Banner deleted successfully";
    case "speaker":
      return "Speaker deleted successfully";
    case "sponsor":
      return "Sponsor deleted successfully";
    case "pdf-industrial":
      return "Industrial PDF deleted successfully";
    case "pdf-buildings":
      return "Buildings PDF deleted successfully";
    case "highlight":
      return "Highlight deleted successfully";
    case "focus-area":
      return "Focus area deleted successfully";
    case "event-outcome":
      return "Event outcome deleted successfully";
  }
}

function reorderSummitPdfItems(items: SummitPdfItem[], removeId: string): SummitPdfItem[] {
  return items
    .filter((item) => item.id !== removeId)
    .map((item, index) => ({ ...item, sortOrder: index }));
}

function applySummitItemDelete(
  data: SummitData,
  kind: SummitFormItemDeleteKind,
  id: string
): SummitData {
  switch (kind) {
    case "banner":
      return { ...data, banners: data.banners.filter((x) => x.id !== id) };
    case "speaker":
      return { ...data, speakers: data.speakers.filter((x) => x.id !== id) };
    case "sponsor":
      return { ...data, sponsors: data.sponsors.filter((x) => x.id !== id) };
    case "pdf-industrial":
      return { ...data, industrialPdfs: reorderSummitPdfItems(data.industrialPdfs, id) };
    case "pdf-buildings":
      return { ...data, buildingsPdfs: reorderSummitPdfItems(data.buildingsPdfs, id) };
    case "highlight":
      return { ...data, highlights: data.highlights.filter((x) => x.id !== id) };
    case "focus-area":
      return { ...data, areaPoints: data.areaPoints.filter((x) => x.id !== id) };
    case "event-outcome":
      return { ...data, eventOutcomes: data.eventOutcomes.filter((x) => x.id !== id) };
    default:
      return data;
  }
}

function summitDeleteKindToSection(kind: SummitFormItemDeleteKind): SummitSectionId {
  switch (kind) {
    case "banner":
      return "banners";
    case "speaker":
      return "speakers";
    case "sponsor":
      return "sponsors";
    case "pdf-industrial":
    case "pdf-buildings":
      return "pdfs";
    case "highlight":
      return "highlights";
    case "focus-area":
      return "focused-area";
    case "event-outcome":
      return "event-outcomes";
  }
}


type SummitFormProps = {
  initial: SummitData;
  mode: "create" | "edit";
  /** When opening edit after create, land on this section (e.g. from `?tab=`). */
  initialActiveTab?: SummitSectionId;
};

export function SummitForm({ initial, mode, initialActiveTab }: SummitFormProps) {
  const router = useRouter();
  const [data, setData] = useState<SummitData>(() => normalizeSummitData(initial));
  const [activeTab, setActiveTab] = useState<SummitSectionId>(
    () => parseSummitActiveTabParam(initialActiveTab) ?? "basic"
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingItemDelete, setPendingItemDelete] = useState<SummitFormPendingItemDelete | null>(null);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<SummitFieldErrors>({});
  const [pdfOpen, setPdfOpen] = useState({ industrial: true, buildings: true });
  const sharp = mode === "create";
  const summitYearOptions = useMemo(() => buildSummitYearOptions(data.basic.year), [data.basic.year]);
  const summitYearDropdownOptions = useMemo(
    () => [
      { value: "", label: "Select Year" },
      ...summitYearOptions.map((year) => ({ value: year, label: year })),
    ],
    [summitYearOptions]
  );
  const summitDateBounds = useMemo(
    () => summitDateInputBounds(data.basic.year),
    [data.basic.year]
  );
  const statusDropdownOptions = useMemo(
    () => [
      { value: "active", label: "Active" },
      { value: "inactive", label: "Inactive" },
    ],
    []
  );
  const sponsorTierDropdownOptions = useMemo(
    () => [
      { value: "", label: "Select Tier" },
      ...SPONSOR_TIERS.map((tier) => ({ value: tier, label: tier })),
    ],
    []
  );
  const nestedCardClass = cn(
    "border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900",
    sharp ? "rounded-none" : "rounded-xl"
  );
  const nestedRowClass = cn(
    "flex items-center gap-2 border border-gray-200 bg-white p-2 dark:border-gray-700 dark:bg-gray-900",
    sharp ? "rounded-none" : "rounded-lg"
  );
  const update = <K extends keyof SummitData>(key: K, value: SummitData[K]) =>
    setData((d) => ({ ...d, [key]: value }));

  const requestItemDelete = useCallback((pending: SummitFormPendingItemDelete) => {
    setPendingItemDelete(pending);
  }, []);


  const tabsScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollTabsLeft, setCanScrollTabsLeft] = useState(false);
  const [canScrollTabsRight, setCanScrollTabsRight] = useState(false);
  const [savedTabs, setSavedTabs] = useState<Set<SummitSectionId>>(() => new Set());
  const [occupiedYears, setOccupiedYears] = useState<ReadonlySet<string>>(() => new Set());
  const savedBaselineRef = useRef<SummitData>(cloneSummitDataSnapshot(normalizeSummitData(initial)));
  const [tabPanelEpoch, setTabPanelEpoch] = useState(0);

  const commitSavedBaseline = useCallback((next: SummitData) => {
    savedBaselineRef.current = cloneSummitDataSnapshot(normalizeSummitData(next));
  }, []);

  const syncCreateRoute = useCallback(
    (id: string, tab?: SummitSectionId) => {
      if (mode !== "create") return;
      const nextTab = tab ? parseSummitActiveTabParam(tab) : undefined;
      const qs = nextTab ? `?tab=${encodeURIComponent(nextTab)}` : "";
      router.replace(`/dashboard/summit/${id}${qs}`);
    },
    [mode, router]
  );

  useEffect(() => {
    if (!initialActiveTab || mode !== "edit" || !data.id || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("tab")) return;
    url.searchParams.delete("tab");
    const next = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(null, "", next);
  }, [data.id, initialActiveTab, mode]);

  const validationContext = useMemo<SummitValidationContext>(
    () => ({ occupiedYears }),
    [occupiedYears]
  );

  const markTabSaved = useCallback((tab: SummitSectionId) => {
    setSavedTabs((prev) => {
      if (prev.has(tab)) return prev;
      const next = new Set(prev);
      next.add(tab);
      return next;
    });
  }, []);

  const goToTab = useCallback(
    (tab: SummitSectionId, options?: { skipDiscard?: boolean }) => {
      if (tab === activeTab) return;

      if (!options?.skipDiscard) {
        setData((current) =>
          discardSummitTabDrafts(current, savedBaselineRef.current, activeTab, tab)
        );
        setFieldErrors({});
        setTabPanelEpoch((epoch) => epoch + 1);
      } else {
        setFieldErrors((prev) => {
          if (!prev[SUMMIT_SECTION_NOTICE_KEY]) return prev;
          const next = { ...prev };
          delete next[SUMMIT_SECTION_NOTICE_KEY];
          return next;
        });
      }

      setActiveTab(tab);
    },
    [activeTab]
  );

  const clearFieldError = useCallback((key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      delete next[SUMMIT_SECTION_NOTICE_KEY];
      return next;
    });
  }, []);

  const setFieldError = useCallback((key: string, message: string) => {
    setFieldErrors((prev) => ({ ...prev, [key]: message }));
  }, []);

  const applyActiveTabValidation = useCallback((tab: SummitSectionId): boolean => {
    const errors = validateSummitSection(tab, data, validationContext);
    if (!hasSummitFieldErrors(errors)) {
      setFieldErrors({});
      return true;
    }
    setFieldErrors(errors);
    window.setTimeout(() => {
      scrollToFirstInvalidField(document.getElementById(`summit-panel-${tab}`));
    }, 0);
    return false;
  }, [data, validationContext]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const meta = await fetchSummitFormMeta(data.id || undefined);
        if (cancelled) return;
        setOccupiedYears(new Set(meta.occupiedYears));
      } catch {
        if (!cancelled) setOccupiedYears(new Set());
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [data.id]);

  const activeTabIndex = SECTION_NAV.findIndex((s) => s.id === activeTab);
  const isLastTab = activeTabIndex === SECTION_NAV.length - 1;
  const nextTabId =
    activeTabIndex >= 0 && activeTabIndex < SECTION_NAV.length - 1
      ? SECTION_NAV[activeTabIndex + 1].id
      : null;

  const updateTabsScrollButtons = useCallback(() => {
    const el = tabsScrollRef.current;
    if (!el) {
      setCanScrollTabsLeft(false);
      setCanScrollTabsRight(false);
      return;
    }
    const maxScrollLeft = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollTabsLeft(el.scrollLeft > 2);
    setCanScrollTabsRight(el.scrollLeft < maxScrollLeft - 2);
  }, []);

  const scrollTabsBy = useCallback(
    (direction: "left" | "right") => {
      const el = tabsScrollRef.current;
      if (!el) return;
      el.scrollBy({ left: direction === "left" ? -220 : 220, behavior: "smooth" });
      window.setTimeout(updateTabsScrollButtons, 220);
    },
    [updateTabsScrollButtons]
  );

  const scrollTabStripToActive = useCallback(() => {
    const tabEl = document.getElementById(`summit-tab-${activeTab}`);
    tabEl?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    window.setTimeout(updateTabsScrollButtons, 220);
  }, [activeTab, updateTabsScrollButtons]);

  useEffect(() => {
    scrollTabStripToActive();
  }, [scrollTabStripToActive]);

  useEffect(() => {
    updateTabsScrollButtons();
    const onResize = () => updateTabsScrollButtons();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [updateTabsScrollButtons, activeTab]);

  const handleApiError = useCallback((err: unknown, fallback: string) => {
    if (err instanceof SummitValidationError || err instanceof SummitFieldUploadError) return;
    const slugMessage = "This summit URL slug is already in use. Please contact support if this persists.";
    if (isSummitYearConflict(err)) {
      const yearMessage =
        (err instanceof SummitApiError
          ? pickSummitYearFieldError(err.fieldErrors)
          : undefined) ?? SUMMIT_YEAR_DUPLICATE_MSG;
      if (activeTab === "basic") {
        setFieldErrors((prev) => ({ ...prev, "basic.year": yearMessage }));
      } else {
        setFieldErrors({ [SUMMIT_SECTION_NOTICE_KEY]: yearMessage });
      }
      return;
    }
    if (isSummitSlugConflict(err)) {
      setFieldErrors({ [SUMMIT_SECTION_NOTICE_KEY]: slugMessage });
      return;
    }
    if (err instanceof SummitApiError) {
      if (err.status === 409 || err.fieldErrors?.slug) {
        const message = err.fieldErrors?.slug ?? slugMessage;
        setFieldErrors({ [SUMMIT_SECTION_NOTICE_KEY]: message });
        return;
      }
      toast.error(err.message || fallback);
      return;
    }
    if (axios.isAxiosError(err)) {
      if (err.response?.status === 401) {
        toast.error("Session expired. Please sign in again.");
        return;
      }
      if (err.response?.status === 403) {
        toast.error("You do not have permission to manage summits.");
        return;
      }
      toast.error(formatApiError(err));
      return;
    }
    toast.error(err instanceof Error ? err.message : fallback);
  }, [activeTab]);

  const handleBasicStatusChange = useCallback(
    (status: string) => {
      const nextStatus = status as "active" | "inactive";
      const previousStatus = data.basic.status;
      if (nextStatus === previousStatus) return;

      setData((current) => ({
        ...current,
        basic: { ...current.basic, status: nextStatus },
      }));

      if (!data.id) return;

      void (async () => {
        try {
          const saved = await publishSummit(data.id, nextStatus);
          const normalized = normalizeSummitData(saved);
          setData(normalized);
          commitSavedBaseline(normalized);
        } catch (err) {
          setData((current) => ({
            ...current,
            basic: { ...current.basic, status: previousStatus },
          }));
          handleApiError(err, "Failed to update summit status");
        }
      })();
    },
    [commitSavedBaseline, data.basic.status, data.id, handleApiError]
  );

  const confirmItemDelete = useCallback(() => {
    if (!pendingItemDelete || saving) return;
    const pending = pendingItemDelete;
    const previousData = data;
    const nextData = applySummitItemDelete(previousData, pending.kind, pending.id);
    const tab = summitDeleteKindToSection(pending.kind);

    setData(nextData);

    if (!nextData.id) {
      setPendingItemDelete(null);
      toast.success(summitItemDeleteSuccessMessage(pending.kind));
      return;
    }

    void (async () => {
      setSaving(true);
      try {
        const saved = await saveSummitSection(nextData.id, tab, nextData);
        const normalized = normalizeSummitData(saved);
        setData(normalized);
        commitSavedBaseline(normalized);
        markTabSaved(tab);
        setPendingItemDelete(null);
        toast.success(summitItemDeleteSuccessMessage(pending.kind));
      } catch (err) {
        setData(previousData);
        handleApiError(err, "Failed to delete item");
      } finally {
        setSaving(false);
      }
    })();
  }, [commitSavedBaseline, data, handleApiError, markTabSaved, pendingItemDelete, saving]);


  const ensureSummitId = useCallback(async (): Promise<{ id: string; summit: SummitData }> => {
    if (data.id) return { id: data.id, summit: data };
    const basicErrors = validateBasicFields(data.basic, validationContext);
    if (hasSummitFieldErrors(basicErrors)) {
      if (activeTab === "basic") {
        setFieldErrors(basicErrors);
        window.setTimeout(() => {
          scrollToFirstInvalidField(document.getElementById("summit-panel-basic"));
        }, 0);
      } else {
        setFieldErrors({
          [SUMMIT_SECTION_NOTICE_KEY]:
            "Please complete and save Basic Info before saving other sections.",
        });
      }
      throw new SummitValidationError();
    }
    const created = await createSummit({
      year: data.basic.year.trim(),
      title: data.basic.title.trim(),
      date: data.basic.date,
      location: data.basic.location.trim() || undefined,
      status: data.basic.status,
    });
    const normalized = normalizeSummitData({
      ...created,
      basic: {
        ...created.basic,
        year: data.basic.year.trim(),
        title: data.basic.title.trim(),
        date: data.basic.date,
        location: data.basic.location.trim(),
        status: data.basic.status,
      },
    });
    setData(normalized);
    commitSavedBaseline(normalized);
    return { id: created.id, summit: normalized };
  }, [activeTab, commitSavedBaseline, data, validationContext]);

  const persistActiveSection = useCallback(
    async (label: string) => {
      setSaving(true);
      try {
        if (!applyActiveTabValidation(activeTab)) {
          throw new SummitValidationError();
        }
        const { id, summit } = await ensureSummitId();
        const saved = await saveSummitSection(id, activeTab, summit);
        const normalized = normalizeSummitData(saved);
        const nextData =
          activeTab !== "speakers"
            ? normalized
            : {
                ...normalized,
                speakers: normalized.speakers.map((speaker) => {
                  const previous = summit.speakers.find((item) => item.id === speaker.id);
                  if (!previous) return speaker;
                  const tagsJoined = speaker.tags.join(" ");
                  const echoedTagsAsKeyPoint =
                    speaker.keyPoint === tagsJoined ||
                    (speaker.tags.length > 0 &&
                      speaker.keyPoint &&
                      speaker.tags.every((tag) => speaker.keyPoint.includes(tag)));
                  if (echoedTagsAsKeyPoint && previous.keyPoint && previous.keyPoint !== tagsJoined) {
                    return { ...speaker, keyPoint: previous.keyPoint };
                  }
                  return speaker;
                }),
              };
        setData(nextData);
        commitSavedBaseline(nextData);
        markTabSaved(activeTab);
        toast.success(`${label} saved`);
        return { id, saved: nextData };
      } catch (err) {
        handleApiError(err, `Failed to save ${label.toLowerCase()}`);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [activeTab, applyActiveTabValidation, commitSavedBaseline, ensureSummitId, handleApiError, markTabSaved]
  );

  const saveAndNext = async () => {
    const section = SECTION_NAV.find((s) => s.id === activeTab);
    const leavingTab = activeTab;
    const targetTab = nextTabId;
    try {
      const { id } = await persistActiveSection(section?.label ?? "Section");
      if (leavingTab === "sponsors") return;
      if (targetTab) {
        if (mode === "create") {
          syncCreateRoute(id, targetTab);
          return;
        }
        goToTab(targetTab, { skipDiscard: true });
        document.getElementById("dashboard-main-scroll")?.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setConfirmOpen(true);
    } catch {
      /* validation or API errors handled */
    }
  };

  const persistAndPreview = async () => {
    setSaving(true);
    try {
      const { id, summit } = await ensureSummitId();
      if (mode === "create") syncCreateRoute(id);
      const saved = await updateSummitFull({ ...summit, id });
      const normalized = normalizeSummitData(saved);
      setData(normalized);
      commitSavedBaseline(normalized);
      openSummitPublicPreview(saved.id);
    } catch (err) {
      handleApiError(err, "Failed to save summit");
    } finally {
      setSaving(false);
    }
  };

  const finalSubmit = async () => {
    setSaving(true);
    try {
      const { id, summit } = await ensureSummitId();
      if (mode === "create") syncCreateRoute(id);
      const saved = await updateSummitFull({ ...summit, id });
      const published = await publishSummit(saved.id, "active");
      const normalized = normalizeSummitData(published);
      setData(normalized);
      commitSavedBaseline(normalized);
      setConfirmOpen(false);
      toast.success("Summit published. Opening preview…");
      openSummitPublicPreview(published.id);
    } catch (err) {
      handleApiError(err, "Failed to save summit");
    } finally {
      setSaving(false);
    }
  };

  const uploadSummitFieldAsset = useCallback(
    async (type: SummitUploadType, file: File, fieldKey: string, itemId?: string) => {
      try {
        const { id } = await ensureSummitId();
        if (mode === "create") syncCreateRoute(id, activeTab);
        const { url, fileName } = await uploadSummitFile(id, type, file, itemId);
        clearFieldError(fieldKey);
        return { url: resolveMediaUrl(url), fileName };
      } catch (err) {
        const message = summarizeSummitUploadError(err);
        setFieldError(fieldKey, message);
        throw new SummitFieldUploadError(message);
      }
    },
    [activeTab, clearFieldError, ensureSummitId, mode, setFieldError, syncCreateRoute]
  );

  const pageTitle = mode === "create" ? "New Summit" : data.basic.title || "Edit Summit";
  const breadcrumbCurrent = mode === "create" ? "New Summit" : data.basic.title || "Edit Summit";

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-gray-50/50 dark:bg-gray-950">
      <div className="sticky top-0 z-20 border-b border-gray-200 bg-white/95 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95">
        <div className="flex flex-col gap-3 px-3 py-4 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-[#2d5a45] dark:text-emerald-400">{pageTitle}</h1>
              <span className="hidden h-6 w-px bg-gray-400 lg:inline" aria-hidden />
              <nav
                className="flex shrink-0 items-center gap-2 text-sm text-gray-500 dark:text-gray-400"
                aria-label="Breadcrumb"
              >
                <Link
                  href="/dashboard"
                  className="text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                >
                  <FiHome size={16} aria-hidden />
                  <span className="sr-only">Home</span>
                </Link>
                <span className="text-gray-400" aria-hidden>
                  &gt;
                </span>
                <Link
                  href="/dashboard/summit"
                  className="text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                >
                  Summit
                </Link>
                <span className="text-gray-400" aria-hidden>
                  &gt;
                </span>
                <span className="font-medium text-[#3d6b4f] dark:text-emerald-400">{breadcrumbCurrent}</span>
              </nav>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                disabled={saving}
                onClick={() => void persistAndPreview()}
              >
                <Eye className="h-4 w-4" aria-hidden />
                Preview
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="gap-1.5"
                disabled={saving}
                onClick={() => setConfirmOpen(true)}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                Publish
              </Button>
            </div>
          </div>
        </div>
        <div className="border-t border-gray-100 px-3 pt-2 dark:border-gray-800 sm:px-5">
          <div className="relative border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
            {canScrollTabsLeft ? (
              <button
                type="button"
                aria-label="Scroll tabs left"
                onClick={() => scrollTabsBy("left")}
                className="absolute left-0 top-1/2 z-10 -translate-y-1/2 rounded-full border border-gray-200 bg-white p-1.5 text-gray-600 shadow-sm transition hover:bg-gray-50 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-gray-100"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </button>
            ) : null}
            {canScrollTabsRight ? (
              <button
                type="button"
                aria-label="Scroll tabs right"
                onClick={() => scrollTabsBy("right")}
                className="absolute right-0 top-1/2 z-10 -translate-y-1/2 rounded-full border border-gray-200 bg-white p-1.5 text-gray-600 shadow-sm transition hover:bg-gray-50 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-gray-100"
              >
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            ) : null}
            <div
              ref={tabsScrollRef}
              onScroll={updateTabsScrollButtons}
              role="tablist"
              aria-label="Summit sections"
              className="flex gap-5 overflow-x-auto bg-white px-8 py-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:bg-gray-900"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {SECTION_NAV.map((item) => {
                const selected = activeTab === item.id;
                const saved = savedTabs.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    id={`summit-tab-${item.id}`}
                    aria-selected={selected}
                    aria-controls={`summit-panel-${item.id}`}
                    title={saved ? "Section saved" : undefined}
                    onClick={() => goToTab(item.id)}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-xs font-semibold uppercase tracking-wide transition-colors",
                      selected
                        ? "rounded-lg bg-active text-active-foreground shadow-sm"
                        : "bg-white text-muted-foreground hover:text-foreground dark:bg-gray-900 dark:hover:text-gray-200"
                    )}
                  >
                    <item.icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="w-full px-3 py-4 sm:px-5 sm:py-6">
        {fieldErrors[SUMMIT_SECTION_NOTICE_KEY] ? (
          <div
            className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            role="alert"
          >
            {fieldErrors[SUMMIT_SECTION_NOTICE_KEY]}
          </div>
        ) : null}
        {activeTab === "basic" ? (
        <div key={`basic-${tabPanelEpoch}`} id="summit-panel-basic" role="tabpanel" aria-labelledby="summit-tab-basic">
          <SectionCard
            title="Basic Information"
            description="Top-level metadata that identifies and routes this summit page on the website."
            icon={<Settings className="h-4 w-4" />}
            sharpEdges={sharp}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <SingleSelectDropdown
                  variant="form"
                  label="Summit Year"
                  required
                  placeholder="Select Year"
                  value={data.basic.year}
                  onChange={(year) => {
                    clearFieldError("basic.year");
                    clearFieldError("basic.date");
                    let nextDate = data.basic.date;
                    if (!year) {
                      nextDate = "";
                    } else if (nextDate && validateSummitDateInYear(nextDate, year)) {
                      nextDate = "";
                    }
                    update("basic", { ...data.basic, year, date: nextDate });
                  }}
                  options={summitYearDropdownOptions}
                  searchable={false}
                  listScroll="short"
                  dropdownPosition="viewport"
                  errorMessage={fieldErrors["basic.year"]}
                  labelClassName={summitFormDropdownLabelClass}
                />
                {!fieldErrors["basic.year"] ? (
                  <FieldHelp>Used in breadcrumbs and archive filters.</FieldHelp>
                ) : null}
              </div>
              <SummitBoundedTextField
                label="Summit Title"
                required
                requiredMessage="Summit title is required."
                value={data.basic.title}
                fieldError={fieldErrors["basic.title"]}
                onClearFieldError={() => clearFieldError("basic.title")}
                onChange={(title) => update("basic", { ...data.basic, title })}
                help="Shown as the page H1 and in the browser tab."
                autoComplete="off"
              />
              <div>
                <FieldLabel required>Summit Date</FieldLabel>
                <Input
                  type="date"
                  value={data.basic.date}
                  min={summitDateBounds?.min}
                  max={summitDateBounds?.max}
                  disabled={saving || !data.basic.year.trim()}
                  onChange={(e) => {
                    clearFieldError("basic.date");
                    update("basic", { ...data.basic, date: e.target.value });
                  }}
                  aria-invalid={fieldErrors["basic.date"] ? true : undefined}
                />
                {fieldErrors["basic.date"] ? (
                  <FieldError>{fieldErrors["basic.date"]}</FieldError>
                ) : !data.basic.year.trim() ? (
                  <FieldHelp>Select a summit year before choosing the date.</FieldHelp>
                ) : (
                  <FieldHelp>
                    Only dates in {data.basic.year} can be selected.
                  </FieldHelp>
                )}
              </div>
              <SummitBoundedTextField
                label="Summit Location"
                value={data.basic.location}
                fieldError={fieldErrors["basic.location"]}
                onClearFieldError={() => clearFieldError("basic.location")}
                onChange={(location) => update("basic", { ...data.basic, location })}
                help="Venue + city shown beneath the title and on social previews."
              />
              <div>
                <SingleSelectDropdown
                  variant="form"
                  label="Status"
                  value={data.basic.status}
                  onChange={handleBasicStatusChange}
                  options={statusDropdownOptions}
                  searchable={false}
                  listScroll="short"
                  dropdownPosition="viewport"
                  labelClassName={summitFormDropdownLabelClass}
                />
                <FieldHelp>Only active summits are visible on the public site.</FieldHelp>
              </div>
            </div>
          </SectionCard>
        </div>
        ) : null}

        {activeTab === "banners" ? (
        <div key={`banners-${tabPanelEpoch}`} id="summit-panel-banners" role="tabpanel" aria-labelledby="summit-tab-banners">
          <SectionCard
            title="Hero Banners"
            description={`Carousel of banners at the top of the event page. Images are cropped to ${SUMMIT_BANNER_WIDTH}×${SUMMIT_BANNER_HEIGHT} px.`}
            icon={<ImageIcon className="h-4 w-4" />}
            sharpEdges={sharp}
            actions={
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 border-[#3d6b4f] text-[#3d6b4f]"
                onClick={() =>
                  update("banners", [
                    ...data.banners,
                    {
                      id: summitUid(),
                      sortOrder: data.banners.length,
                      title: "",
                      subtitle: "",
                      imageUrl: "",
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Banner
              </Button>
            }
          >
            {data.banners.length === 0 ? (
              <EmptyHint sharpEdges={sharp} label="No banners yet. Click 'Add Banner' to create your first one." />
            ) : null}
            <div className="space-y-3">
              {data.banners.map((b, idx) => (
                <ReorderableItem
                  key={b.id}
                  disableUp={idx === 0}
                  disableDown={idx === data.banners.length - 1}
                  onMoveUp={() => update("banners", moveListItem(data.banners, idx, idx - 1))}
                  onMoveDown={() => update("banners", moveListItem(data.banners, idx, idx + 1))}
                >
                  <div className={nestedCardClass}>
                    <div className="mb-3 flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500">Banner #{idx + 1}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="ml-auto text-red-600 hover:text-red-700"
                        onClick={() =>
                          requestItemDelete({ kind: "banner", id: b.id })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div aria-invalid={fieldErrors[`banner.${b.id}.image`] ? true : undefined}>
                      <FieldLabel className="mb-2" required>
                        Banner Image
                      </FieldLabel>
                      <FileDrop
                        variant="image"
                        accept={SUMMIT_IMAGE_ACCEPT}
                        value={b.imageUrl}
                        label="Upload banner image"
                        cropAspect={SUMMIT_BANNER_ASPECT}
                        cropOutputWidth={SUMMIT_BANNER_WIDTH}
                        cropOutputHeight={SUMMIT_BANNER_HEIGHT}
                        disabled={saving}
                        invalid={Boolean(fieldErrors[`banner.${b.id}.image`])}
                        validateFile={(file) => validateSummitImageFile(file) || null}
                        onFileRejected={(message) =>
                          setFieldError(`banner.${b.id}.image`, message)
                        }
                        onFileAccepted={() => clearFieldError(`banner.${b.id}.image`)}
                        onUpload={async (file) => {
                          const validationError = validateSummitImageFile(file);
                          if (validationError) {
                            setFieldError(`banner.${b.id}.image`, validationError);
                            throw new Error(validationError);
                          }
                          return uploadSummitFieldAsset(
                            "banner",
                            file,
                            `banner.${b.id}.image`,
                            b.id
                          );
                        }}
                        onChange={(v) => {
                          clearFieldError(`banner.${b.id}.image`);
                          update(
                            "banners",
                            data.banners.map((x) => (x.id === b.id ? { ...x, imageUrl: v ?? "" } : x))
                          );
                        }}
                      />
                      {fieldErrors[`banner.${b.id}.image`] ? (
                        <FieldError>{fieldErrors[`banner.${b.id}.image`]}</FieldError>
                      ) : (
                        <FieldHelp>Only image files are accepted (max 5MB).</FieldHelp>
                      )}
                    </div>
                  </div>
                </ReorderableItem>
              ))}
            </div>
          </SectionCard>
        </div>
        ) : null}

        {activeTab === "pdfs" ? (
        <div key={`pdfs-${tabPanelEpoch}`} id="summit-panel-pdfs" role="tabpanel" aria-labelledby="summit-tab-pdfs">
          <SectionCard
            title="Downloads"
            description="PDF files only. Up to two downloads per category: Industrial and Buildings."
            icon={<FileText className="h-4 w-4" />}
            sharpEdges={sharp}
          >
            <PdfCategory
              label="Industrial PDF"
              sharpEdges={sharp}
              open={pdfOpen.industrial}
              disabled={saving}
              onToggle={() => setPdfOpen((p) => ({ ...p, industrial: !p.industrial }))}
              items={data.industrialPdfs}
              setItems={(v) => update("industrialPdfs", v)}
              onUpload={(file, itemId) =>
                uploadSummitFieldAsset(
                  "pdf_industrial",
                  file,
                  `pdf.industrial.${itemId}.file`,
                  itemId
                )
              }
              fieldErrors={fieldErrors}
              errorPrefix="pdf.industrial"
              onClearFieldError={clearFieldError}
              onSetFieldError={setFieldError}
              onRequestRemove={(id) => requestItemDelete({ kind: "pdf-industrial", id })}
            />
            <PdfCategory
              label="Buildings PDF"
              sharpEdges={sharp}
              open={pdfOpen.buildings}
              disabled={saving}
              onToggle={() => setPdfOpen((p) => ({ ...p, buildings: !p.buildings }))}
              items={data.buildingsPdfs}
              setItems={(v) => update("buildingsPdfs", v)}
              onUpload={(file, itemId) =>
                uploadSummitFieldAsset(
                  "pdf_buildings",
                  file,
                  `pdf.buildings.${itemId}.file`,
                  itemId
                )
              }
              fieldErrors={fieldErrors}
              errorPrefix="pdf.buildings"
              onClearFieldError={clearFieldError}
              onSetFieldError={setFieldError}
              onRequestRemove={(id) => requestItemDelete({ kind: "pdf-buildings", id })}
            />
          </SectionCard>
        </div>
        ) : null}

        {activeTab === "about" ? (
        <div key={`about-${tabPanelEpoch}`} id="summit-panel-about" role="tabpanel" aria-labelledby="summit-tab-about">
          <SummitRichTextSection
            cardTitle="About GreenPro"
            description="Introductory paragraph about the GreenPro Ecolabel programme."
            icon={Info}
            sharpEdges={sharp}
            value={data.aboutGreenPro}
            onChange={(v) => update("aboutGreenPro", v)}
            editorKey={mode === "create" ? `summit-about-greenpro-create-${tabPanelEpoch}` : `summit-about-greenpro-${data.id}-${tabPanelEpoch}`}
            stripImages={stripImagesFromRichHtml}
            fieldErrorPrefix="about"
            fieldErrors={fieldErrors}
            onClearFieldError={clearFieldError}
            hiddenToolbarActions={["table", "link", "code"]}
            showCodeViewToggle={false}
          />
        </div>
        ) : null}

        {activeTab === "summit" ? (
        <div key={`summit-${tabPanelEpoch}`} id="summit-panel-summit" role="tabpanel" aria-labelledby="summit-tab-summit">
          <SummitRichTextSection
            cardTitle="About Summit"
            description="Year-specific summary of what this edition covers."
            icon={Sparkles}
            sharpEdges={sharp}
            value={data.aboutSummit}
            onChange={(v) => update("aboutSummit", v)}
            editorKey={mode === "create" ? `summit-about-summit-create-${tabPanelEpoch}` : `summit-about-summit-${data.id}-${tabPanelEpoch}`}
            titleHelp={`Typically "About GreenPro Summit ${data.basic.year}".`}
            contentHelp="Keep this concise — 3 to 5 sentences works best."
            stripImages={stripImagesFromRichHtml}
            fieldErrorPrefix="summit"
            fieldErrors={fieldErrors}
            onClearFieldError={clearFieldError}
            hiddenToolbarActions={["table", "link", "code"]}
            showCodeViewToggle={false}
          />
        </div>
        ) : null}

        {activeTab === "highlights" ? (
        <div key={`highlights-${tabPanelEpoch}`} id="summit-panel-highlights" role="tabpanel" aria-labelledby="summit-tab-highlights">
          <SummitBulletSection
            cardTitle="Highlights Section"
            description="Bullet-point highlights showcased on the event page."
            icon={ListChecks}
            sharpEdges={sharp}
            sectionTitle={data.highlightsTitle}
            onSectionTitleChange={(t) => update("highlightsTitle", t)}
            sectionTitleError={fieldErrors["highlights.title"]}
            onClearSectionTitleError={() => clearFieldError("highlights.title")}
            items={data.highlights}
            onItemsChange={(items) => update("highlights", items)}
            titleHelp="Heading above the list of highlights."
            addLabel="Add Highlight"
            rowPlaceholder="Highlight text"
            rowLabel="Highlight"
            rowLabelRequired
            emptyLabel="No highlights yet."
            itemErrorPrefix="highlight"
            fieldErrors={fieldErrors}
            onClearItemError={clearFieldError}
            onRemoveItem={(item) => requestItemDelete({ kind: "highlight", id: item.id })}
          />
        </div>
        ) : null}

        {activeTab === "focused-area" ? (
        <div key={`focused-area-${tabPanelEpoch}`} id="summit-panel-focused-area" role="tabpanel" aria-labelledby="summit-tab-focused-area">
          <SummitBulletSection
            cardTitle="Focused Area"
            description="Key focus areas highlighted on the event page."
            icon={Target}
            sharpEdges={sharp}
            sectionTitle={data.focusedAreaTitle}
            onSectionTitleChange={(t) => update("focusedAreaTitle", t)}
            sectionTitleError={fieldErrors["focused-area.title"]}
            onClearSectionTitleError={() => clearFieldError("focused-area.title")}
            items={data.areaPoints}
            onItemsChange={(items) => update("areaPoints", items)}
            titleHelp="Heading above the list of focus areas."
            addLabel="Add Focus Area"
            rowPlaceholder="Focus area text"
            rowLabel="Focus Area"
            rowLabelRequired
            emptyLabel="No focus areas yet."
            itemErrorPrefix="focus-area"
            fieldErrors={fieldErrors}
            onClearItemError={clearFieldError}
            onRemoveItem={(item) => requestItemDelete({ kind: "focus-area", id: item.id })}
          />
        </div>
        ) : null}

        {activeTab === "event-outcomes" ? (
        <div key={`event-outcomes-${tabPanelEpoch}`} id="summit-panel-event-outcomes" role="tabpanel" aria-labelledby="summit-tab-event-outcomes">
          <SummitBulletSection
            cardTitle="Event Outcomes"
            description="Outcomes and takeaways showcased on the event page."
            icon={LineChart}
            sharpEdges={sharp}
            sectionTitle={data.eventOutcomesTitle}
            onSectionTitleChange={(t) => update("eventOutcomesTitle", t)}
            sectionTitleError={fieldErrors["event-outcomes.title"]}
            onClearSectionTitleError={() => clearFieldError("event-outcomes.title")}
            items={data.eventOutcomes}
            onItemsChange={(items) => update("eventOutcomes", items)}
            titleHelp="Heading above the list of outcomes."
            addLabel="Add Outcome"
            rowPlaceholder="Outcome text"
            rowLabel="Event Outcome"
            rowLabelRequired
            emptyLabel="No outcomes yet."
            itemErrorPrefix="event-outcome"
            fieldErrors={fieldErrors}
            onClearItemError={clearFieldError}
            onRemoveItem={(item) => requestItemDelete({ kind: "event-outcome", id: item.id })}
          />
        </div>
        ) : null}

        {activeTab === "speakers" ? (
        <div key={`speakers-${tabPanelEpoch}`} id="summit-panel-speakers" role="tabpanel" aria-labelledby="summit-tab-speakers">
          <SectionCard
            title="Speaker Highlights"
            description="Featured speaker cards with image, name, role and tagged expertise."
            icon={<Users className="h-4 w-4" />}
            sharpEdges={sharp}
            actions={
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 border-[#3d6b4f] text-[#3d6b4f]"
                onClick={() =>
                  update("speakers", [
                    ...data.speakers,
                    {
                      id: summitUid(),
                      sortOrder: data.speakers.length,
                      name: "",
                      sub: "",
                      keyPoint: "",
                      tags: [],
                      imageUrl: "",
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Speaker
              </Button>
            }
          >
            {data.speakers.length === 0 ? <EmptyHint sharpEdges={sharp} label="No speakers added yet." /> : null}
            <div className="grid gap-4 lg:grid-cols-2">
              {data.speakers.map((s, idx) => (
                <ReorderableItem
                  key={s.id}
                  disableUp={idx === 0}
                  disableDown={idx === data.speakers.length - 1}
                  onMoveUp={() => update("speakers", moveListItem(data.speakers, idx, idx - 1))}
                  onMoveDown={() => update("speakers", moveListItem(data.speakers, idx, idx + 1))}
                >
                  <div className={nestedCardClass}>
                    <div className="mb-3 flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500">Speaker #{idx + 1}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="ml-auto text-red-600"
                        onClick={() =>
                          requestItemDelete({ kind: "speaker", id: s.id })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid gap-4 md:grid-cols-[minmax(140px,200px)_1fr]">
                      <div>
                        <FieldLabel className="mb-2" required>
                          Speaker Photo
                        </FieldLabel>
                        <div aria-invalid={fieldErrors[`speaker.${s.id}.image`] ? true : undefined}>
                          <FileDrop
                            variant="image"
                            accept={SUMMIT_IMAGE_ACCEPT}
                            value={s.imageUrl}
                            label="Upload speaker photo"
                            cropAspect={SUMMIT_SQUARE_IMAGE_ASPECT}
                            cropOutputWidth={SUMMIT_SQUARE_IMAGE_SIZE}
                            cropOutputHeight={SUMMIT_SQUARE_IMAGE_SIZE}
                            disabled={saving}
                            validateFile={(file) => validateSummitImageFile(file) || null}
                            onFileRejected={(message) =>
                              setFieldError(`speaker.${s.id}.image`, message)
                            }
                            onFileAccepted={() => clearFieldError(`speaker.${s.id}.image`)}
                            onUpload={async (file) => {
                              const validationError = validateSummitImageFile(file);
                              if (validationError) {
                                setFieldError(`speaker.${s.id}.image`, validationError);
                                throw new Error(validationError);
                              }
                              return uploadSummitFieldAsset(
                                "speaker",
                                file,
                                `speaker.${s.id}.image`,
                                s.id
                              );
                            }}
                            onChange={(v) => {
                              clearFieldError(`speaker.${s.id}.image`);
                              update(
                                "speakers",
                                data.speakers.map((x) => (x.id === s.id ? { ...x, imageUrl: v ?? "" } : x))
                              );
                            }}
                          />
                          {fieldErrors[`speaker.${s.id}.image`] ? (
                            <FieldError>{fieldErrors[`speaker.${s.id}.image`]}</FieldError>
                          ) : (
                            <FieldHelp>Only image files are accepted (max 5MB).</FieldHelp>
                          )}
                        </div>
                      </div>
                      <div className="space-y-3">
                        <SummitBoundedTextField
                          label="Speaker Name / Heading"
                          required
                          requiredMessage="Speaker name is required."
                          value={s.name}
                          fieldError={fieldErrors[`speaker.${s.id}.name`]}
                          onClearFieldError={() => clearFieldError(`speaker.${s.id}.name`)}
                          onChange={(name) =>
                            update(
                              "speakers",
                              data.speakers.map((x) => (x.id === s.id ? { ...x, name } : x))
                            )
                          }
                          help="Bold heading on the speaker card."
                          disabled={saving}
                        />
                        <SummitBoundedTextField
                          label="Sub Heading"
                          required
                          requiredMessage="Sub heading is required."
                          value={s.sub}
                          fieldError={fieldErrors[`speaker.${s.id}.sub`]}
                          onClearFieldError={() => clearFieldError(`speaker.${s.id}.sub`)}
                          onChange={(sub) =>
                            update(
                              "speakers",
                              data.speakers.map((x) => (x.id === s.id ? { ...x, sub } : x))
                            )
                          }
                          help="Role, organisation or audience descriptor."
                          disabled={saving}
                        />
                        <SummitBoundedTextField
                          label="Key Points"
                          required
                          requiredMessage="Key points are required."
                          value={s.keyPoint}
                          fieldError={fieldErrors[`speaker.${s.id}.keyPoints`]}
                          onClearFieldError={() => clearFieldError(`speaker.${s.id}.keyPoints`)}
                          onChange={(keyPoint) =>
                            update(
                              "speakers",
                              data.speakers.map((x) => (x.id === s.id ? { ...x, keyPoint } : x))
                            )
                          }
                          help="Plain text shown on the speaker card."
                          disabled={saving}
                        />
                        <div>
                          <FieldLabel required>Tags</FieldLabel>
                          <div aria-invalid={fieldErrors[`speaker.${s.id}.tags`] ? true : undefined}>
                            <TagInput
                              value={s.tags}
                              disabled={saving}
                              invalid={Boolean(fieldErrors[`speaker.${s.id}.tags`])}
                              onChange={(v) => {
                                clearFieldError(`speaker.${s.id}.tags`);
                                update(
                                  "speakers",
                                  data.speakers.map((x) => (x.id === s.id ? { ...x, tags: v } : x))
                                );
                              }}
                              placeholder="Type a tag and press Enter"
                            />
                            {fieldErrors[`speaker.${s.id}.tags`] ? (
                              <FieldError>{fieldErrors[`speaker.${s.id}.tags`]}</FieldError>
                            ) : (
                              <FieldHelp>Additional topic tags displayed as pills under the speaker.</FieldHelp>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </ReorderableItem>
              ))}
            </div>
          </SectionCard>
        </div>
        ) : null}

        {activeTab === "agenda" ? (
        <div key={`agenda-${tabPanelEpoch}`} id="summit-panel-agenda" role="tabpanel" aria-labelledby="summit-tab-agenda">
          <SummitRichTextSection
            cardTitle="Agenda"
            description="Rich-text agenda content shown at the bottom of the event page."
            icon={CalendarDays}
            sharpEdges={sharp}
            value={data.agenda}
            onChange={(v) => update("agenda", v)}
            editorKey={mode === "create" ? `summit-agenda-create-${tabPanelEpoch}` : `summit-agenda-${data.id}-${tabPanelEpoch}`}
            titleHelp="Heading rendered above the agenda content."
            stripImages={stripImagesFromRichHtml}
            fieldErrorPrefix="agenda"
            fieldErrors={fieldErrors}
            onClearFieldError={clearFieldError}
            hiddenToolbarActions={["table", "link", "code"]}
            showCodeViewToggle={false}
          />
        </div>
        ) : null}

        {activeTab === "sponsors" ? (
        <div key={`sponsors-${tabPanelEpoch}`} id="summit-panel-sponsors" role="tabpanel" aria-labelledby="summit-tab-sponsors">
          <SectionCard
            title="Sponsors & Partners"
            description="Logos of the companies sponsoring or supporting the summit, grouped by tier."
            icon={<Award className="h-4 w-4" />}
            sharpEdges={sharp}
            actions={
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 border-[#3d6b4f] text-[#3d6b4f]"
                onClick={() =>
                  update("sponsors", [
                    ...data.sponsors,
                    {
                      id: summitUid(),
                      sortOrder: data.sponsors.length,
                      name: "",
                      tier: "",
                      logoUrl: "",
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Sponsor
              </Button>
            }
          >
            <SummitBoundedTextField
              label="Section Title"
              required
              requiredMessage="Section title is required when sponsors are added."
              value={data.sponsorsTitle}
              fieldError={fieldErrors["sponsors.title"]}
              onClearFieldError={() => clearFieldError("sponsors.title")}
              onChange={(sponsorsTitle) => update("sponsorsTitle", sponsorsTitle)}
              help="Heading shown above the sponsor grid."
            />
            {data.sponsors.length === 0 ? <EmptyHint sharpEdges={sharp} label="No sponsors added yet." /> : null}
            <div className="grid gap-3 md:grid-cols-2">
              {data.sponsors.map((s, idx) => (
                <ReorderableItem
                  key={s.id}
                  disableUp={idx === 0}
                  disableDown={idx === data.sponsors.length - 1}
                  onMoveUp={() => update("sponsors", moveListItem(data.sponsors, idx, idx - 1))}
                  onMoveDown={() => update("sponsors", moveListItem(data.sponsors, idx, idx + 1))}
                >
                  <div className={nestedCardClass}>
                    <div className="mb-3 flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500">Sponsor #{idx + 1}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="ml-auto text-red-600"
                        onClick={() =>
                          requestItemDelete({ kind: "sponsor", id: s.id })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="space-y-4">
                      <div className="min-w-0 w-full max-w-[180px]">
                        <FieldLabel className="mb-2" required>
                          Sponsor Logo
                        </FieldLabel>
                        <div aria-invalid={fieldErrors[`sponsor.${s.id}.logo`] ? true : undefined}>
                          <FileDrop
                            variant="image"
                            accept={SUMMIT_IMAGE_ACCEPT}
                            value={s.logoUrl}
                            label="Upload sponsor logo"
                            cropAspect={SUMMIT_SQUARE_IMAGE_ASPECT}
                            cropOutputWidth={SUMMIT_SQUARE_IMAGE_SIZE}
                            cropOutputHeight={SUMMIT_SQUARE_IMAGE_SIZE}
                            disabled={saving}
                            invalid={Boolean(fieldErrors[`sponsor.${s.id}.logo`])}
                            validateFile={(file) => validateSummitImageFile(file) || null}
                            onFileRejected={(message) =>
                              setFieldError(`sponsor.${s.id}.logo`, message)
                            }
                            onFileAccepted={() => clearFieldError(`sponsor.${s.id}.logo`)}
                            onUpload={async (file) => {
                              const validationError = validateSummitImageFile(file);
                              if (validationError) {
                                setFieldError(`sponsor.${s.id}.logo`, validationError);
                                throw new Error(validationError);
                              }
                              return uploadSummitFieldAsset(
                                "sponsor",
                                file,
                                `sponsor.${s.id}.logo`,
                                s.id
                              );
                            }}
                            onChange={(v) => {
                              clearFieldError(`sponsor.${s.id}.logo`);
                              update(
                                "sponsors",
                                data.sponsors.map((x) => (x.id === s.id ? { ...x, logoUrl: v ?? "" } : x))
                              );
                            }}
                          />
                          {fieldErrors[`sponsor.${s.id}.logo`] ? (
                            <FieldError>{fieldErrors[`sponsor.${s.id}.logo`]}</FieldError>
                          ) : (
                            <FieldHelp>Only image files are accepted (max 5MB).</FieldHelp>
                          )}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <SummitBoundedTextField
                          label="Sponsor Name"
                          required
                          requiredMessage="Sponsor name is required."
                          value={s.name}
                          fieldError={fieldErrors[`sponsor.${s.id}.name`]}
                          onClearFieldError={() => clearFieldError(`sponsor.${s.id}.name`)}
                          onChange={(name) =>
                            update(
                              "sponsors",
                              data.sponsors.map((x) => (x.id === s.id ? { ...x, name } : x))
                            )
                          }
                          help="Company name shown beneath the logo."
                        />
                      </div>
                      <div className="min-w-0">
                        <SingleSelectDropdown
                          variant="form"
                          label="Tier"
                          required
                          placeholder="Select Tier"
                          value={s.tier}
                          onChange={(tier) => {
                            clearFieldError(`sponsor.${s.id}.tier`);
                            update(
                              "sponsors",
                              data.sponsors.map((x) => (x.id === s.id ? { ...x, tier } : x))
                            );
                          }}
                          options={sponsorTierDropdownOptions}
                          searchable={false}
                          listScroll="short"
                          dropdownPosition="viewport"
                          errorMessage={fieldErrors[`sponsor.${s.id}.tier`]}
                          labelClassName={summitFormDropdownLabelClass}
                        />
                        <FieldHelp>Label displayed under the logo (e.g. Gold Sponsor).</FieldHelp>
                      </div>
                    </div>
                  </div>
                </ReorderableItem>
              ))}
            </div>
          </SectionCard>
        </div>
        ) : null}

        <div className="relative z-0 flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 pb-10 pt-4 dark:border-gray-800">
          <Button
            variant="primary"
            size="sm"
            className="gap-1.5"
            type="button"
            disabled={saving}
            onClick={() => void saveAndNext()}
          >
            <Save className="h-4 w-4" aria-hidden />
            {activeTab === "sponsors" ? "Save" : isLastTab ? "Publish" : "Save and Next"}
            {activeTab === "sponsors" ? null : !isLastTab ? (
              <ChevronRight className="h-4 w-4" aria-hidden />
            ) : (
              <CheckCircle2 className="h-4 w-4" aria-hidden />
            )}
          </Button>
        </div>
      </div>

      <ConfirmActionModal
        open={confirmOpen}
        title="Are you sure you want to publish?"
        description={
          <>
            This will save and publish{" "}
            <span className="font-semibold">{data.basic.title || "this summit"}</span> and open the full
            website preview.
          </>
        }
        cancelLabel="Cancel"
        confirmLabel="Yes, publish summit"
        confirmVariant="primary"
        isLoading={saving}
        loadingConfirmLabel="Publishing..."
        closeOnBackdropClick={!saving}
        onCancel={() => {
          if (saving) return;
          setConfirmOpen(false);
        }}
        onConfirm={() => void finalSubmit()}
      />

      <ConfirmActionModal
        open={!!pendingItemDelete}
        title={pendingItemDelete ? summitItemDeleteTitle(pendingItemDelete.kind) : "Delete item?"}
        description={pendingItemDelete ? "Are you sure you want to delete?" : null}
        cancelLabel="No"
        confirmLabel="Yes, Delete"
        confirmVariant="danger"
        isLoading={saving}
        loadingConfirmLabel="Deleting..."
        closeOnBackdropClick={!saving}
        onCancel={() => {
          if (saving) return;
          setPendingItemDelete(null);
        }}
        onConfirm={confirmItemDelete}
      />
    </div>
  );
}

function summitPdfTitleFromFileName(fileName: string): string {
  return clampSummitPdfTitleInput(fileName.replace(/\.pdf$/i, "").trim() || "Download");
}

function PdfCategory({
  label,
  sharpEdges = false,
  open,
  onToggle,
  items,
  setItems,
  onUpload,
  disabled = false,
  fieldErrors = {},
  errorPrefix,
  onClearFieldError,
  onSetFieldError,
  onRequestRemove,
}: {
  label: string;
  sharpEdges?: boolean;
  open: boolean;
  onToggle: () => void;
  items: SummitPdfItem[];
  setItems: (v: SummitPdfItem[]) => void;
  onUpload: (file: File, itemId: string) => Promise<{ url: string; fileName?: string }>;
  disabled?: boolean;
  fieldErrors?: SummitFieldErrors;
  errorPrefix: string;
  onClearFieldError?: (key: string) => void;
  onSetFieldError?: (key: string, message: string) => void;
  onRequestRemove?: (id: string) => void;
}) {
  const fileCount = items.length;
  const canAddMore = fileCount < SUMMIT_PDF_MAX_PER_CATEGORY;

  const addPdf = () => {
    if (!canAddMore) return;
    const next: SummitPdfItem = {
      id: summitUid(),
      sortOrder: fileCount,
      title: "",
      fileUrl: "",
      fileName: "",
    };
    setItems([...items, next]);
  };

  const updatePdf = (id: string, patch: Partial<SummitPdfItem>) => {
    setItems(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removePdf = (id: string) => {
    setItems(items.filter((item) => item.id !== id).map((item, index) => ({ ...item, sortOrder: index })));
  };

  const fileCountLabel =
    fileCount === 0 ? "None" : fileCount === 1 ? "1 file" : `${fileCount} files`;

  return (
    <div
      className={cn(
        "border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900",
        sharpEdges ? "rounded-none" : "rounded-xl"
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-3 px-4 py-3 text-left"
      >
        <FileText className="h-4 w-4 text-[#3d6b4f]" />
        <span className="flex-1 font-medium text-gray-900 dark:text-gray-100">{label}</span>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium",
            fileCount > 0
              ? "bg-[#3d6b4f]/10 text-[#3d6b4f] dark:bg-emerald-500/15 dark:text-emerald-400"
              : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
          )}
        >
          {fileCountLabel}
        </span>
        <ChevronDown className={cn("h-4 w-4 text-gray-500 transition-transform", open && "rotate-180")} />
      </button>
      {open ? (
        <div className="space-y-3 border-t border-gray-200 px-4 pb-4 pt-3 dark:border-gray-700">
          <p className="text-xs text-gray-500">
            Up to {SUMMIT_PDF_MAX_PER_CATEGORY} PDFs are allowed for this category.
          </p>
          {items.map((pdf, index) => {
            const itemPrefix = `${errorPrefix}.${pdf.id}`;
            const titleError = fieldErrors[`${itemPrefix}.title`];
            const fileError = fieldErrors[`${itemPrefix}.file`];
            const titleFieldKey = `${itemPrefix}.title`;
            const fileFieldKey = `${itemPrefix}.file`;

            return (
              <div
                key={pdf.id}
                className={cn(
                  "border border-gray-200 p-3 dark:border-gray-700",
                  sharpEdges ? "rounded-none" : "rounded-lg"
                )}
              >
                <div className="mb-3 flex items-center">
                  <span className="text-xs font-medium text-gray-500">
                    PDF {items.length > 1 ? `#${index + 1}` : "entry"}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto text-red-600"
                    onClick={() => {
                      if (onRequestRemove) {
                        onRequestRemove(pdf.id);
                        return;
                      }
                      removePdf(pdf.id);
                    }}
                    disabled={disabled}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="space-y-4">
                  <SummitPdfTitleField
                    value={pdf.title}
                    fieldError={titleError}
                    onClearFieldError={() => onClearFieldError?.(titleFieldKey)}
                    onChange={(title) => updatePdf(pdf.id, { title })}
                    disabled={disabled}
                  />
                  <div>
                    <FieldLabel required>PDF File</FieldLabel>
                    <div aria-invalid={fileError ? true : undefined}>
                      <FileDrop
                        variant="file"
                        accept={STANDARD_DOCUMENT_ACCEPT_STRING}
                        value={pdf.fileUrl}
                        fileName={pdf.fileName}
                        disabled={disabled}
                        validateFile={(file) => validateStandardPdfFile(file) || null}
                        onFileRejected={(message) => onSetFieldError?.(fileFieldKey, message)}
                        onFileAccepted={() => onClearFieldError?.(fileFieldKey)}
                        onUpload={async (file) => {
                          const validationError = validateStandardPdfFile(file);
                          if (validationError) {
                            onSetFieldError?.(fileFieldKey, validationError);
                            throw new Error(validationError);
                          }
                          return onUpload(file, pdf.id);
                        }}
                        onChange={(v, name) => {
                          onClearFieldError?.(fileFieldKey);
                          const nextFileName = name ?? pdf.fileName;
                          const suggestedTitle =
                            v && nextFileName && !pdf.title.trim()
                              ? summitPdfTitleFromFileName(nextFileName)
                              : pdf.title;
                          updatePdf(pdf.id, {
                            fileUrl: v ?? "",
                            fileName: nextFileName,
                            title: v ? suggestedTitle : "",
                          });
                        }}
                      />
                      {fileError ? <FieldError>{fileError}</FieldError> : (
                        <FieldHelp>{STANDARD_DOCUMENT_USER_MESSAGE} (max 5MB).</FieldHelp>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {canAddMore ? (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={disabled}
              onClick={addPdf}
            >
              <Plus className="h-3.5 w-3.5" /> Add PDF
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
