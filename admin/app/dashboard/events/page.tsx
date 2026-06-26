"use client";

import * as React from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { buildTotalActiveInactiveStats, portalStatCardsToBannerStats } from "@/lib/portalStatCards";
import { CalendarDays } from "lucide-react";
import { toast } from "@/lib/toast";
import { EVENT_IMAGE_FALLBACK_SRC } from "@/lib/publicPath";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import {
  FiEye,
  FiEdit2,
  FiFileText,
  FiTrash2,
  FiUploadCloud,
  FiCalendar,
  FiClock,
  FiMapPin,
  FiInfo,
  FiX,
} from "react-icons/fi";
import { Tooltip } from "@/components/ui/Tooltip";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { Button } from "@/components/ui/Button";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { MultiSelectFilter } from "@/components/ui/filters/MultiSelectFilter";
import { DatePickerField } from "@/components/ui/DatePickerField";
import RichTextEditor from "@/components/ui/RichTextEditor";
import {
  EventsCategoryTable,
  type EventsSortDir,
  type EventsSortKey,
} from "@/components/events/EventsCategoryTable";
import { ImageCropModal } from "@/components/summit/ImageCropModal";
import { cn } from "@/lib/cn";
import { scrollToFirstInvalidField } from "@/lib/scrollToFirstInvalid";
import {
  clearStoredTokens,
  getPublicApiBaseUrl,
  getStoredToken,
  setAuthToken,
} from "@/lib/api";
import {
  createEvent,
  deleteEvent,
  editEvent as editEventApi,
  getEventById,
  listEvents,
} from "@/lib/eventsApi";
import {
  eventOccursOnIsoDate,
  isEventVisibleOnWebsite,
  normalizeEventDateToIso,
} from "@/lib/eventLifecycle";
import { formatApiError } from "@/lib/formatApiError";
import { useDashboardScrollLock } from "@/hooks/useDashboardScrollLock";
import { useModuleActions } from "@/hooks/useModuleActions";
import {
  buildEventFormErrors,
  clampEventNameInput,
  EVENT_IMAGE_MAX_BYTES,
  EVENT_NAME_MAX,
  filterLettersAndSpacesOnly,
  isLikelyImageFile,
  type EventFormErrors,
} from "@/lib/eventFormValidation";
import {
  HERO_BANNER_CROP_ASPECT,
  HERO_BANNER_CROP_HEIGHT,
  HERO_BANNER_CROP_WIDTH,
} from "@/lib/heroBannerCrop";
import { resolveMediaUrl } from "@/lib/resolveMediaUrl";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";

type EventRow = {
  id: string;
  imageUrl: string | null;
  name: string;
  eventDateTime: string; // combined display or ISO string
  location: string;
  status: boolean;
  description?: string;
  eventDate?: string;
  eventEndDate?: string;
  eventStartTime?: string;
  eventEndTime?: string;
  contactPersonName?: string;
  contactPersonDesignation?: string;
  contactPersonEmail?: string;
  contactPersonPhone?: string;
};

const toDdMmYyyy = (value: string): string => {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return raw;
  const [, yyyy, mm, dd] = match;
  return `${dd}-${mm}-${yyyy}`;
};

const INITIAL_EVENTS: EventRow[] = [
  {
    id: "evt-1",
    imageUrl: null,
    name: "Green Product Awareness Webinar",
    eventDateTime: "17 August, 2023 10:00 AM",
    eventDate: "17 August, 2023",
    eventStartTime: "10:00 AM",
    eventEndTime: "6:00 PM",
    location: "India",
    status: true,
    description:
      "IGBC Green Building Congress has been a springboard for advancing the green building movement in India. The annual Green Building Congress for this year has been conceptualized differently to pave way for new opportunities for the building sector, in view of the ongoing pandemic and the challenges ahead, The event has also been designed to be a platform to discover new ways of working for the sector. To further advance the green building movement in the Country and to create a platform to showcase green building products, materials & technologies, Indian Green Building Council (IGBC) is organising its 18th flagship event ‘Green Building Congress’ during 29, 30 & 31 October 2020 virtually on the CII Digital Events Platform. In line with the global spotlight on people and health, the theme for this year is :’Hygiene, Health and Well-being’ in Green Built Environment. Green Building Congress 2020 features 3-day Virtual Conference & 30 day Virtual Expo showcasing the latest Green Building Products, Materials, Technologies & Services.",
    contactPersonName: "Mr Veera Chakra",
    contactPersonDesignation: "Executive Officer",
    contactPersonEmail: "veera.chakra@cii.in",
    contactPersonPhone: "9848073884",
  },
  {
    id: "evt-2",
    imageUrl: null,
    name: "Vendor Onboarding Session",
    eventDateTime: "2026-03-25T15:00",
    location: "Mumbai",
    status: false,
    description:
      "A focused session to guide new vendors through the GreenPro registration, documentation, and compliance requirements.",
  },
  {
    id: "evt-3",
    imageUrl: "/event2.jpg",
    name: "GreenPro Virtual Summit & Expo",
    eventDateTime: "2026-04-07T14:00",
    eventDate: "07 April, 2026",
    eventStartTime: "02:00 PM",
    eventEndTime: "05:00 PM",
    location: "Online",
    status: true,
    description:
      "<p><strong>GreenPro Virtual Summit &amp; Expo</strong> for green products, materials and technologies. Join industry experts, product showcases, and Q&amp;A sessions.</p>",
    contactPersonName: "Summit Desk",
    contactPersonDesignation: "Events Team",
    contactPersonEmail: "events@greenpro.com",
    contactPersonPhone: "+91 90000 00001",
  },
  {
    id: "evt-4",
    imageUrl: "/event3.jpg",
    name: "GreenPro Certification Orientation",
    eventDateTime: "2026-04-12T11:00",
    eventDate: "12 April, 2026",
    eventStartTime: "11:00 AM",
    eventEndTime: "12:30 PM",
    location: "Chennai",
    status: true,
    description:
      "<p>Walkthrough of <em>eligibility</em>, documentation, and the end-to-end certification flow. Ideal for first-time applicants.</p>",
    contactPersonName: "Certification Desk",
    contactPersonDesignation: "Support",
    contactPersonEmail: "certifications@greenpro.com",
    contactPersonPhone: "+91 90000 00002",
  },
  {
    id: "evt-5",
    imageUrl: "/event4.jpg",
    name: "Green Building Congress: Partner Showcase",
    eventDateTime: "2026-04-18T10:30",
    eventDate: "18 April, 2026",
    eventStartTime: "10:30 AM",
    eventEndTime: "01:30 PM",
    location: "Hyderabad",
    status: true,
    description:
      "<p>Partner showcase featuring certified products, success stories, and procurement best practices.</p>",
    contactPersonName: "Mr. Rakesh Kumar",
    contactPersonDesignation: "Program Coordinator",
    contactPersonEmail: "programs@greenpro.com",
    contactPersonPhone: "+91 90000 00003",
  },
  {
    id: "evt-6",
    imageUrl: "/event5.jpg",
    name: "GreenPro Buyer–Seller Connect",
    eventDateTime: "2026-04-22T16:00",
    eventDate: "22 April, 2026",
    eventStartTime: "04:00 PM",
    eventEndTime: "06:00 PM",
    location: "Bengaluru",
    status: true,
    description:
      "<p>Meet procurement teams and product manufacturers. Bring your catalog and compliance documents for quick reviews.</p>",
    contactPersonName: "Ms. Ananya Rao",
    contactPersonDesignation: "Partnerships",
    contactPersonEmail: "partnerships@greenpro.com",
    contactPersonPhone: "+91 90000 00004",
  },
  {
    id: "evt-7",
    imageUrl: "/event6.jpg",
    name: "GreenPro Product Compliance Clinic",
    eventDateTime: "2026-04-26T12:00",
    eventDate: "26 April, 2026",
    eventStartTime: "12:00 PM",
    eventEndTime: "02:00 PM",
    location: "Pune",
    status: true,
    description:
      "<p>Bring your questions on test reports, declarations, and labeling. Get 1:1 guidance from the compliance team.</p>",
    contactPersonName: "Compliance Helpdesk",
    contactPersonDesignation: "Support",
    contactPersonEmail: "compliance@greenpro.com",
    contactPersonPhone: "+91 90000 00005",
  },
  {
    id: "evt-8",
    imageUrl: "/event2.jpg",
    name: "Green Materials: Vendor Training",
    eventDateTime: "2026-05-03T15:30",
    eventDate: "03 May, 2026",
    eventStartTime: "03:30 PM",
    eventEndTime: "05:00 PM",
    location: "Online",
    status: true,
    description:
      "<p>Training session for vendors on submitting product data, managing renewals, and responding to reviewer comments.</p>",
    contactPersonName: "Vendor Support",
    contactPersonDesignation: "Training",
    contactPersonEmail: "vendorsupport@greenpro.com",
    contactPersonPhone: "+91 90000 00006",
  },
  {
    id: "evt-9",
    imageUrl: "/event3.jpg",
    name: "Sustainable Procurement Roundtable",
    eventDateTime: "2026-05-09T10:00",
    eventDate: "09 May, 2026",
    eventStartTime: "10:00 AM",
    eventEndTime: "12:00 PM",
    location: "Delhi",
    status: true,
    description:
      "<p>Roundtable with procurement leaders on adopting certified green products at scale and improving supply chain transparency.</p>",
    contactPersonName: "Roundtable Desk",
    contactPersonDesignation: "Events Team",
    contactPersonEmail: "roundtable@greenpro.com",
    contactPersonPhone: "+91 90000 00007",
  },
  {
    id: "evt-10",
    imageUrl: "/event4.jpg",
    name: "GreenPro Certified Products Showcase",
    eventDateTime: "2026-05-15T13:00",
    eventDate: "15 May, 2026",
    eventStartTime: "01:00 PM",
    eventEndTime: "04:00 PM",
    location: "Kolkata",
    status: true,
    description:
      "<p>Live demos and product pitches from certified manufacturers. Includes a networking hour and Q&amp;A.</p>",
    contactPersonName: "Showcase Desk",
    contactPersonDesignation: "Coordinator",
    contactPersonEmail: "showcase@greenpro.com",
    contactPersonPhone: "+91 90000 00008",
  },
];

function formatEventDateTime(val: string) {
  const raw = String(val ?? "").trim();
  if (!raw) return "—";
  try {
    const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](.*))?$/);
    if (iso?.[1] && iso[2] && iso[3]) {
      const formattedDate = `${iso[3]}-${iso[2]}-${iso[1]}`;
      const timePart = String(iso[4] ?? "").trim();
      if (!timePart) return formattedDate;
      const ampmTime = timePart.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
      if (ampmTime) return `${formattedDate} ${ampmTime[1].padStart(2, "0")}:${ampmTime[2]} ${ampmTime[3].toUpperCase()}`;
      const hhmm = timePart.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
      if (hhmm) {
        const h24 = Number(hhmm[1]);
        const mins = hhmm[2];
        if (Number.isFinite(h24) && h24 >= 0 && h24 <= 23) {
          const ampm = h24 >= 12 ? "PM" : "AM";
          const h12 = h24 % 12 || 12;
          return `${formattedDate} ${String(h12).padStart(2, "0")}:${mins} ${ampm}`;
        }
      }
      return formattedDate;
    }

    const dmy = raw.match(/^(\d{2})-(\d{2})-(\d{4})(?:\s+(.*))?$/);
    if (dmy?.[1] && dmy[2] && dmy[3]) {
      return `${dmy[1]}-${dmy[2]}-${dmy[3]}${dmy[4] ? ` ${String(dmy[4]).trim()}` : ""}`;
    }

    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return raw;
    const day = String(parsed.getDate()).padStart(2, "0");
    const month = String(parsed.getMonth() + 1).padStart(2, "0");
    const year = parsed.getFullYear();
    const hasTime = /(\d{1,2}:\d{2})|([AP]M)/i.test(raw);
    if (!hasTime) return `${day}-${month}-${year}`;
    let hours = parsed.getHours();
    const minutes = String(parsed.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${day}-${month}-${year} ${String(hours).padStart(2, "0")}:${minutes} ${ampm}`;
  } catch {
    return raw;
  }
}

function withWebsiteEventStatus(row: EventRow): EventRow {
  return { ...row, status: isEventVisibleOnWebsite(row) };
}

function formatDescriptionHtml(desc: string): string {
  // Description now stored as HTML from RichTextEditor.
  // Return as-is so formatting (bold, underline, bullets, etc.) is preserved.
  return desc || "";
}

function parseRichDescriptionToText(value: string): string {
  const raw = String(value ?? "");
  if (!raw) return "";
  return raw
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function stripImagesFromRichHtml(value: string): string {
  const raw = String(value ?? "");
  if (!raw || !/<img[\s>]/i.test(raw)) return raw;
  return raw.replace(/<img\b[^>]*>/gi, "");
}

function normalizeEventDescriptionHtmlForSave(value: string): string {
  const raw = String(value ?? "");
  if (!raw.trim() || typeof window === "undefined") return raw;
  try {
    const doc = new DOMParser().parseFromString(raw, "text/html");
    doc.querySelectorAll("img").forEach((img) => img.remove());
    doc.querySelectorAll<HTMLElement>("*").forEach((el) => {
      const alignFromStyle = (el.style.textAlign || "").trim().toLowerCase();
      const alignFromData = String(el.getAttribute("data-gp-align-value") ?? "")
        .trim()
        .toLowerCase();
      const align =
        alignFromStyle ||
        (alignFromData === "left" ||
        alignFromData === "center" ||
        alignFromData === "right" ||
        alignFromData === "justify"
          ? alignFromData
          : "");
      if (align) {
        el.style.textAlign = align;
      }
    });
    return doc.body.innerHTML;
  } catch {
    return stripImagesFromRichHtml(raw);
  }
}

function normalizePhoneDigits(value: string): string {
  return String(value ?? "").replace(/\D/g, "").slice(-10);
}

function normalizeEditableLocation(value: string): string {
  const v = String(value ?? "").trim();
  return v === "—" || v === "-" ? "" : v;
}

function getFileNameFromUrl(url: string): string {
  try {
    const u = url.startsWith("http") ? new URL(url) : new URL(url, "http://x");
    const path = u.pathname || "";
    const name = path.split("/").filter(Boolean).pop() || "";
    return decodeURIComponent(name);
  } catch {
    const safe = String(url || "");
    const name = safe.split("?")[0].split("#")[0].split("/").filter(Boolean).pop() || "";
    return name;
  }
}

const TIME_OPTIONS = [
  { value: "", label: "Select" },
  ...Array.from({ length: 48 }, (_, i) => {
    const totalMinutes = i * 30;
    const h24 = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    const ampm = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 || 12;
    const label = `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ampm}`;
    return { value: label, label };
  }),
];

// Sorting types are shared via EventsCategoryTable

function Drawer({
  open,
  title,
  children,
  onClose,
  footer,
  footerClassName,
  disableClose = false,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  footer?: React.ReactNode;
  footerClassName?: string;
  /** When true, backdrop / header close / Escape do not dismiss (e.g. while saving). */
  disableClose?: boolean;
}) {
  const contentRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !disableClose) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, disableClose]);

  React.useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const resetScrollToTop = () => {
      if (contentRef.current) contentRef.current.scrollTop = 0;
    };
    resetScrollToTop();
    const raf = window.requestAnimationFrame(resetScrollToTop);
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 cursor-pointer bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={() => {
          if (!disableClose) onClose();
        }}
      />
      <aside
        className={`absolute right-0 top-0 flex h-dvh max-h-dvh w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[720px] ${open ? "translate-x-0" : "translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            {title}
          </h2>
          <Button variant="icon" aria-label="Close" onClick={onClose} disabled={disableClose}>
            <FiX size={18} />
          </Button>
        </div>

        <div ref={contentRef} className="flex-1 overflow-y-auto p-4 pt-0 pb-2">
          {children}
        </div>

        <div
          className={cn(
            "border-t border-gray-100 px-4 py-3 dark:border-gray-800",
            footerClassName
          )}
        >
          <div className="flex justify-end">
            {footer ?? (
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

export default function EventsPage() {
  const { can: canEvent } = useModuleActions("events");
  const router = useRouter();
  type EventFormDraft = {
    name: string;
    eventDate: string;
    eventEndDate: string;
    startTime: string;
    endTime: string;
    location: string;
    description: string;
    contactName: string;
    contactDesignation: string;
    contactEmail: string;
    contactPhone: string;
    image: File | null;
    removeExistingImage: boolean;
  };
  // Drafts keyed by "add" or "edit:<id>" to prevent form values clearing on re-render/detail refresh.
  const eventFormDraftsRef = React.useRef<Map<string, EventFormDraft>>(new Map());
  // Track whether a draft was actually edited by the user.
  const eventFormDirtyRef = React.useRef<Map<string, boolean>>(new Map());
  const [events, setEvents] = React.useState<EventRow[]>([]);
  const [listLoading, setListLoading] = React.useState(true);
  const [page, setPage] = React.useState(1);
  const pageSize = 10;
  const [searchQuery, setSearchQuery] = React.useState("");
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  // Draft (UI) filter values
  const [statusFilterDraft, setStatusFilterDraft] = React.useState<
    Array<"active" | "inactive">
  >([]);
  const [locationFilterDraft, setLocationFilterDraft] = React.useState<string[]>(
    []
  );
  const [dateFilterDraft, setDateFilterDraft] = React.useState(""); // YYYY-MM-DD

  // Applied filter values (used for data filtering)
  const [statusFilterApplied, setStatusFilterApplied] = React.useState<
    Array<"active" | "inactive">
  >([]);
  const [locationFilterApplied, setLocationFilterApplied] = React.useState<
    string[]
  >([]);
  const [dateFilterApplied, setDateFilterApplied] = React.useState(""); // YYYY-MM-DD

  const [sortKey, setSortKey] = React.useState<EventsSortKey>("eventDateTime");
  const [sortDir, setSortDir] = React.useState<EventsSortDir>("desc");
  const [recentlyAddedEventIds, setRecentlyAddedEventIds] = React.useState<string[]>([]);

  const [pendingDelete, setPendingDelete] = React.useState<EventRow | null>(null);
  const [deletingEvent, setDeletingEvent] = React.useState(false);

  const [viewEvent, setViewEvent] = React.useState<EventRow | null>(null);
  const [viewEventDetail, setViewEventDetail] = React.useState<EventRow | null>(null);
  const [viewLoading, setViewLoading] = React.useState(false);
  const [editEvent, setEditEvent] = React.useState<EventRow | null>(null);
  const [editDetailLoading, setEditDetailLoading] = React.useState(false);
  const [addEventOpen, setAddEventOpen] = React.useState(false);

  useDashboardScrollLock(addEventOpen || !!editEvent || !!viewEvent);

  const [editName, setEditName] = React.useState("");
  const [editEventDate, setEditEventDate] = React.useState("");
  const [editEventEndDate, setEditEventEndDate] = React.useState("");
  const [editStartTime, setEditStartTime] = React.useState("");
  const [editEndTime, setEditEndTime] = React.useState("");
  const [editLocation, setEditLocation] = React.useState("");
  const [editDescription, setEditDescription] = React.useState("");
  const [editContactName, setEditContactName] = React.useState("");
  const [editContactDesignation, setEditContactDesignation] = React.useState("");
  const [editContactEmail, setEditContactEmail] = React.useState("");
  const [editContactPhone, setEditContactPhone] = React.useState("");
  const [editImage, setEditImage] = React.useState<File | null>(null);
  const [eventImageError, setEventImageError] = React.useState<string | null>(null);
  const [eventImageFieldTouched, setEventImageFieldTouched] = React.useState(false);
  const [removeExistingEventImage, setRemoveExistingEventImage] = React.useState(false);
  const [locationChanged, setLocationChanged] = React.useState(false);
  const [contactNameChanged, setContactNameChanged] = React.useState(false);
  const [contactDesignationChanged, setContactDesignationChanged] = React.useState(false);
  const [contactEmailChanged, setContactEmailChanged] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [eventCropPreview, setEventCropPreview] = React.useState<{
    src: string;
    fileName: string;
  } | null>(null);
  const [isSavingEvent, setIsSavingEvent] = React.useState(false);
  const [submitAttempted, setSubmitAttempted] = React.useState(false);
  const isEventDrawerOpen = addEventOpen || !!editEvent;

  const formErrors = React.useMemo((): EventFormErrors => {
    // Avoid validation flicker while drawer is opening/closing.
    if (!isEventDrawerOpen) return {};
    const base = buildEventFormErrors({
      submit: submitAttempted,
      editName,
      editLocation,
      editEventDate,
      editEventEndDate,
      editStartTime,
      editEndTime,
      editContactName,
      editContactDesignation,
      editContactEmail,
      editContactPhone,
      events,
      excludeEventId: addEventOpen ? undefined : editEvent?.id,
      showContactEmailRequired: submitAttempted || contactEmailChanged,
    });
    const hasEventCoverImage =
      Boolean(editImage) || Boolean(editEvent?.imageUrl && !removeExistingEventImage);
    const shouldShowImageRequired =
      !hasEventCoverImage &&
      !eventImageError &&
      (submitAttempted ||
        eventImageFieldTouched ||
        (Boolean(editEvent) && removeExistingEventImage));
    const imageFieldError =
      eventImageError ?? (shouldShowImageRequired ? "Event image is required." : undefined);

    if (imageFieldError) {
      return { ...base, image: imageFieldError };
    }
    return base;
  }, [
    isEventDrawerOpen,
    submitAttempted,
    editName,
    editLocation,
    editEventDate,
    editEventEndDate,
    editStartTime,
    editEndTime,
    editContactName,
    editContactDesignation,
    editContactEmail,
    editContactPhone,
    contactEmailChanged,
    events,
    addEventOpen,
    editEvent?.id,
    editEvent?.imageUrl,
    editImage,
    removeExistingEventImage,
    eventImageError,
    eventImageFieldTouched,
  ]);

  const currentDraftKey = React.useMemo(() => {
    if (addEventOpen) return "add";
    if (editEvent?.id) return `edit:${String(editEvent.id)}`;
    return "";
  }, [addEventOpen, editEvent?.id]);

  const upsertEventDraft = React.useCallback(
    (patch: Partial<EventFormDraft>) => {
      if (!currentDraftKey) return;
      const drafts = eventFormDraftsRef.current;
      const base: EventFormDraft =
        drafts.get(currentDraftKey) ?? {
          name: editName,
          eventDate: editEventDate,
          eventEndDate: editEventEndDate,
          startTime: editStartTime,
          endTime: editEndTime,
          location: editLocation,
          description: editDescription,
          contactName: editContactName,
          contactDesignation: editContactDesignation,
          contactEmail: editContactEmail,
          contactPhone: editContactPhone,
          image: editImage,
          removeExistingImage: removeExistingEventImage,
        };
      drafts.set(currentDraftKey, { ...base, ...patch });
      eventFormDirtyRef.current.set(currentDraftKey, true);
    },
    [
      currentDraftKey,
      editContactDesignation,
      editContactEmail,
      editContactName,
      editContactPhone,
      editDescription,
      editEventDate,
      editEventEndDate,
      editImage,
      removeExistingEventImage,
      editLocation,
      editName,
      editEndTime,
      editStartTime,
    ]
  );

  const clearEventDraft = React.useCallback(() => {
    if (!currentDraftKey) return;
    eventFormDraftsRef.current.delete(currentDraftKey);
    eventFormDirtyRef.current.delete(currentDraftKey);
  }, [currentDraftKey]);

  const handleSearchQueryChange = React.useCallback((value: string) => {
    setSearchQuery(value);
    setPage(1);
  }, []);

  const handleStatusFilterDraftChange = React.useCallback((v: string[]) => {
    setStatusFilterDraft(v as Array<"active" | "inactive">);
  }, []);

  const handleLocationFilterDraftChange = React.useCallback((v: string[]) => {
    setLocationFilterDraft(v);
  }, []);

  const handleDateFilterDraftChange = React.useCallback((v: string) => {
    setDateFilterDraft(v);
  }, []);

  const validateEventForm = React.useCallback(() => {
    const hasEventCoverImage =
      Boolean(editImage) || Boolean(editEvent?.imageUrl && !removeExistingEventImage);
    if (!hasEventCoverImage || eventImageError) return false;
    const errs = buildEventFormErrors({
      submit: true,
      editName,
      editLocation,
      editEventDate,
      editEventEndDate,
      editStartTime,
      editEndTime,
      editContactName,
      editContactDesignation,
      editContactEmail,
      editContactPhone,
      events,
      excludeEventId: addEventOpen ? undefined : editEvent?.id,
    });
    return Object.keys(errs).length === 0;
  }, [
    addEventOpen,
    editContactDesignation,
    editContactEmail,
    editContactName,
    editContactPhone,
    editEvent?.id,
    editEvent?.imageUrl,
    editEventDate,
    editEventEndDate,
    editName,
    editLocation,
    events,
    editStartTime,
    editEndTime,
    editImage,
    removeExistingEventImage,
    eventImageError,
  ]);

  React.useEffect(() => {
    setEventImageError(null);
    setEventImageFieldTouched(false);
  }, [addEventOpen, editEvent?.id]);

  const resolveEventImageUrl = React.useCallback((value: unknown): string | null => {
    const url = resolveMediaUrl(value);
    return url || null;
  }, []);

  const parseEventDetailResponse = React.useCallback(
    (data: unknown): EventRow | null => {
      if (!data || typeof data !== "object") return null;
      const root = data as any;
      const raw = root?.data && typeof root.data === "object" ? root.data : root;

      const id = String(raw?.id ?? raw?._id ?? raw?.eventId ?? "").trim();
      if (!id) return null;

      const name = parseRichDescriptionToText(String(raw?.eventName ?? raw?.name ?? ""));

      const eventStartTime = String(
        raw?.eventStartTime ?? raw?.startTime ?? raw?.event_start_time ?? ""
      ).trim();
      const eventEndTime = String(
        raw?.eventEndTime ?? raw?.endTime ?? raw?.event_end_time ?? ""
      ).trim();

      const eventDate = normalizeEventDateToIso(
        raw?.eventDate ?? raw?.date ?? raw?.event_date ?? raw?.eventStartDate ?? raw?.startDate
      );
      const eventEndDate = normalizeEventDateToIso(
        raw?.eventEndDate ?? raw?.endDate ?? raw?.event_end_date ?? raw?.eventEnd ?? ""
      );

      const location = parseRichDescriptionToText(
        String(raw?.eventLocation ?? raw?.location ?? "")
      );
      const description = String(
        raw?.eventDescription ?? raw?.description ?? raw?.event_description ?? ""
      );

      const imageUrlRaw =
        (typeof raw?.imageUrl === "string" && raw.imageUrl) ||
        (typeof raw?.eventImageUrl === "string" && raw.eventImageUrl) ||
        (typeof raw?.eventImage === "string" && raw.eventImage) ||
        (typeof raw?.eventImagePath === "string" && raw.eventImagePath) ||
        (typeof raw?.eventImage === "string" && raw.eventImage) ||
        (typeof raw?.image_path === "string" && raw.image_path) ||
        (typeof raw?.image === "string" && raw.image) ||
        null;
      const imageUrl = resolveEventImageUrl(imageUrlRaw);

      const eventDateTime =
        eventDate && eventStartTime ? `${eventDate} ${eventStartTime}` : eventDate || "";

      return withWebsiteEventStatus({
        id,
        imageUrl,
        name: name || "Untitled event",
        eventDateTime,
        location: location || "—",
        status: true,
        description,
        eventDate,
        eventEndDate: eventEndDate || eventDate,
        eventStartTime,
        eventEndTime,
        contactPersonName: String(raw?.contactPersonName ?? "").trim() || undefined,
        contactPersonDesignation:
          String(raw?.contactPersonDesignation ?? "").trim() || undefined,
        contactPersonEmail: String(raw?.contactPersonEmail ?? "").trim() || undefined,
        contactPersonPhone: String(raw?.contactPersonPhone ?? "").trim() || undefined,
      });
    },
    [resolveEventImageUrl]
  );

  const parseEventsListResponse = React.useCallback((data: unknown): EventRow[] => {
    if (!data) return [];
    const root = data as any;
    const arr: unknown =
      Array.isArray(root?.data) ? root.data : Array.isArray(root?.events) ? root.events : root;
    if (!Array.isArray(arr)) return [];

    return arr
      .map((raw: any) => {
        const id = String(raw?.id ?? raw?._id ?? raw?.eventId ?? "").trim();
        if (!id) return null;
        const name = parseRichDescriptionToText(String(raw?.eventName ?? raw?.name ?? ""));
        const eventDate = normalizeEventDateToIso(
          raw?.eventDate ?? raw?.date ?? raw?.event_date ?? raw?.eventStartDate ?? raw?.startDate
        );
        const eventEndDate = normalizeEventDateToIso(
          raw?.eventEndDate ?? raw?.endDate ?? raw?.event_end_date ?? raw?.eventEnd ?? ""
        );
        const eventStartTime = String(
          raw?.eventStartTime ?? raw?.startTime ?? raw?.event_start_time ?? ""
        ).trim();
        const eventEndTime = String(
          raw?.eventEndTime ?? raw?.endTime ?? raw?.event_end_time ?? ""
        ).trim();
        const location = parseRichDescriptionToText(
          String(raw?.eventLocation ?? raw?.location ?? "")
        );
        const description = String(
          raw?.eventDescription ?? raw?.description ?? raw?.event_description ?? ""
        );
        const imageUrlRaw =
          (typeof raw?.imageUrl === "string" && raw.imageUrl) ||
          (typeof raw?.eventImageUrl === "string" && raw.eventImageUrl) ||
          (typeof raw?.eventImage === "string" && raw.eventImage) ||
          (typeof raw?.image_path === "string" && raw.image_path) ||
          (typeof raw?.image === "string" && raw.image) ||
          null;
        const imageUrl = resolveEventImageUrl(imageUrlRaw);
        // Backend list API may return a pre-formatted datetime string (e.g. "2026-04-10 12:00 AM")
        const dateTimeRaw = String(
          raw?.dateTime ?? raw?.eventDateTime ?? raw?.datetime ?? ""
        ).trim();

        // If only `dateTime` is provided, derive the edit form fields.
        let derivedDate = eventDate;
        let derivedStart = eventStartTime;
        if (!derivedDate && dateTimeRaw) {
          const m = dateTimeRaw.match(/^(\d{4}-\d{2}-\d{2})\s+(.+)$/);
          if (m) {
            derivedDate = m[1];
            if (!derivedStart) derivedStart = m[2].trim();
          }
        }

        const eventDateTime =
          dateTimeRaw ||
          (eventDate && eventStartTime ? `${eventDate} ${eventStartTime}` : eventDate || "");

        return withWebsiteEventStatus({
          id,
          imageUrl,
          name: name || "Untitled event",
          eventDateTime,
          location: location || "—",
          status: true,
          description,
          eventDate: derivedDate,
          eventEndDate: eventEndDate || derivedDate,
          eventStartTime: derivedStart,
          eventEndTime,
          contactPersonName:
            String(
              raw?.contactPersonName ??
                raw?.contact_name ??
                raw?.contactPerson ??
                raw?.contactPersonFullName ??
                ""
            ).trim() || undefined,
          contactPersonDesignation:
            String(
              raw?.contactPersonDesignation ??
                raw?.contact_designation ??
                raw?.contactPersonRole ??
                ""
            ).trim() || undefined,
          contactPersonEmail:
            String(raw?.contactPersonEmail ?? raw?.contact_email ?? "").trim() || undefined,
          contactPersonPhone:
            String(
              raw?.contactPersonPhone ??
                raw?.contact_phone ??
                raw?.contactPersonMobile ??
                raw?.contactPersonNumber ??
                ""
            ).trim() || undefined,
        });
      })
      .filter(Boolean) as EventRow[];
  }, [resolveEventImageUrl]);

  const fetchEvents = React.useCallback(
    async (opts?: { silent?: boolean }) => {
      const base = getPublicApiBaseUrl();
      if (!base) {
        if (!opts?.silent) setListLoading(false);
        setEvents([]);
        return;
      }
      const token = getStoredToken();
      if (!token) {
        if (!opts?.silent) setListLoading(false);
        setEvents([]);
        return;
      }

      if (!opts?.silent) setListLoading(true);
      try {
        const data = await listEvents();
        setEvents(parseEventsListResponse(data));
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          toast.error("Session expired. Please login again.");
          router.push("/login");
          return;
        }
        if (axios.isAxiosError(err)) toast.error(formatApiError(err));
        else toast.error("Could not load events.");
        setEvents([]);
      } finally {
        if (!opts?.silent) setListLoading(false);
      }
    },
    [parseEventsListResponse, router]
  );

  React.useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  React.useEffect(() => {
    if (!viewEvent?.id) {
      setViewEventDetail(null);
      setViewLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      const base = getPublicApiBaseUrl();
      const token = getStoredToken();
      if (!base || !token) {
        setViewEventDetail(null);
        return;
      }

      setViewLoading(true);
      try {
        const data = await getEventById(String(viewEvent.id));
        if (cancelled) return;
        const parsed = parseEventDetailResponse(data);
        setViewEventDetail(parsed);
      } catch (err) {
        if (cancelled) return;
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          toast.error("Session expired. Please login again.");
          router.push("/login");
          return;
        }
        setViewEventDetail(null);
      } finally {
        if (!cancelled) setViewLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [parseEventDetailResponse, router, viewEvent?.id]);

  // Load full event from API when opening Edit (list rows can omit or shape fields differently than { message, data }).
  React.useEffect(() => {
    if (!editEvent?.id || addEventOpen) {
      setEditDetailLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      const base = getPublicApiBaseUrl();
      const token = getStoredToken();
      if (!base || !token) {
        setEditDetailLoading(false);
        return;
      }

      setEditDetailLoading(true);
      try {
        const data = await getEventById(String(editEvent.id));
        if (cancelled) return;
        const parsed = parseEventDetailResponse(data);
        if (parsed) setEditEvent(parsed);
      } catch (err) {
        if (cancelled) return;
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          toast.error("Session expired. Please login again.");
          router.push("/login");
          return;
        }
        // Keep list row data in the form if detail fails
      } finally {
        if (!cancelled) setEditDetailLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [addEventOpen, editEvent?.id, parseEventDetailResponse, router]);

  React.useEffect(() => {
    if (!editEvent || addEventOpen) return;
    const key = `edit:${String(editEvent.id)}`;
    const isDirty = eventFormDirtyRef.current.get(key) === true;
    // If user already started editing, do not overwrite local inputs when detail refreshes.
    if (isDirty) return;

    setSubmitAttempted(false);
    setEditName(clampEventNameInput(editEvent.name));
    setEditEventDate(editEvent.eventDate ?? "");
    setEditEventEndDate(editEvent.eventEndDate ?? editEvent.eventDate ?? "");
    setEditStartTime(editEvent.eventStartTime ?? "");
    setEditEndTime(editEvent.eventEndTime ?? "");
    setEditLocation(normalizeEditableLocation(editEvent.location));
    setLocationChanged(false);
    setEditDescription(stripImagesFromRichHtml(editEvent.description ?? ""));
    setEditContactName(editEvent.contactPersonName ?? "");
    setEditContactDesignation(editEvent.contactPersonDesignation ?? "");
    setContactNameChanged(false);
    setContactDesignationChanged(false);
    setEditContactEmail(editEvent.contactPersonEmail ?? "");
    setContactEmailChanged(false);
    setEditContactPhone(normalizePhoneDigits(editEvent.contactPersonPhone ?? ""));
    setEditImage(null);
    setEventImageError(null);
    setRemoveExistingEventImage(false);
    setEventImageFieldTouched(false);
    if (fileInputRef.current) fileInputRef.current.value = "";

    eventFormDraftsRef.current.set(key, {
      name: clampEventNameInput(editEvent.name ?? ""),
      eventDate: editEvent.eventDate ?? "",
      eventEndDate: editEvent.eventEndDate ?? editEvent.eventDate ?? "",
      startTime: editEvent.eventStartTime ?? "",
      endTime: editEvent.eventEndTime ?? "",
      location: normalizeEditableLocation(editEvent.location ?? ""),
      description: editEvent.description ?? "",
      contactName: editEvent.contactPersonName ?? "",
      contactDesignation: editEvent.contactPersonDesignation ?? "",
      contactEmail: editEvent.contactPersonEmail ?? "",
      contactPhone: normalizePhoneDigits(editEvent.contactPersonPhone ?? ""),
      image: null,
      removeExistingImage: false,
    });
    eventFormDirtyRef.current.set(key, false);
  }, [addEventOpen, editEvent]);

  React.useEffect(() => {
    if (!addEventOpen) return;
    const key = "add";
    const draft = eventFormDraftsRef.current.get(key);
    setSubmitAttempted(false);
    if (draft) {
      setEditName(clampEventNameInput(draft.name));
      setEditEventDate(draft.eventDate);
      setEditEventEndDate(draft.eventEndDate);
      setEditStartTime(draft.startTime);
      setEditEndTime(draft.endTime);
      setEditLocation(draft.location);
      setLocationChanged(false);
      setEditDescription(stripImagesFromRichHtml(draft.description));
      setEditContactName(draft.contactName);
      setEditContactDesignation(draft.contactDesignation);
      setContactNameChanged(false);
      setContactDesignationChanged(false);
      setEditContactEmail(draft.contactEmail);
      setContactEmailChanged(false);
      setEditContactPhone(normalizePhoneDigits(draft.contactPhone));
      setEditImage(draft.image);
      setRemoveExistingEventImage(Boolean(draft.removeExistingImage));
      setEventImageFieldTouched(Boolean(draft.image) || Boolean(draft.removeExistingImage));
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    // Reset form for Add flow (first open only)
    setEditName("");
    setEditEventDate("");
    setEditEventEndDate("");
    setEditStartTime("");
    setEditEndTime("");
    setEditLocation("");
    setLocationChanged(false);
    setEditDescription("");
    setEditContactName("");
    setEditContactDesignation("");
    setContactNameChanged(false);
    setContactDesignationChanged(false);
    setEditContactEmail("");
    setContactEmailChanged(false);
    setEditContactPhone("");
    setEditImage(null);
    setEventImageError(null);
    setRemoveExistingEventImage(false);
    setEventImageFieldTouched(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    eventFormDraftsRef.current.set(key, {
      name: "",
      eventDate: "",
      eventEndDate: "",
      startTime: "",
      endTime: "",
      location: "",
      description: "",
      contactName: "",
      contactDesignation: "",
      contactEmail: "",
      contactPhone: "",
      image: null,
      removeExistingImage: false,
    });
    eventFormDirtyRef.current.set(key, false);
  }, [addEventOpen]);

  const editImageObjectUrl = React.useMemo(() => {
    if (!editImage) return null;
    try {
      return URL.createObjectURL(editImage);
    } catch {
      return null;
    }
  }, [editImage]);

  React.useEffect(() => {
    return () => {
      if (editImageObjectUrl) URL.revokeObjectURL(editImageObjectUrl);
    };
  }, [editImageObjectUrl]);

  const closeEventCrop = React.useCallback(() => {
    setEventCropPreview((prev) => {
      if (prev?.src) URL.revokeObjectURL(prev.src);
      return null;
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const handleEventCropComplete = React.useCallback(
    (file: File) => {
      closeEventCrop();
      setEventImageFieldTouched(true);
      setEventImageError(null);
      setEditImage(file);
      setRemoveExistingEventImage(false);
      upsertEventDraft({ image: file, removeExistingImage: false });
    },
    [closeEventCrop, upsertEventDraft]
  );

  React.useEffect(() => {
    return () => {
      if (eventCropPreview?.src) URL.revokeObjectURL(eventCropPreview.src);
    };
  }, [eventCropPreview?.src]);

  const handleSort = (key: EventsSortKey) => {
    setPage(1);
    setSortKey((currentKey) => {
      if (currentKey === key) {
        setSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
        return currentKey;
      }
      setSortDir("asc");
      return key;
    });
  };

  const locationOptions = React.useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => {
      const loc = (e.location ?? "").trim();
      if (loc) set.add(loc);
    });
    return Array.from(set)
      .sort((a, b) => a.localeCompare(b))
      .map((loc) => ({ value: loc, label: loc }));
  }, [events]);

  const statusOptions = React.useMemo(
    () => [
      { value: "active", label: "Upcoming / On website" },
      { value: "inactive", label: "Ended / Hidden from website" },
    ],
    []
  );

  const isFiltersFilled = Boolean(
    statusFilterApplied.length > 0 ||
      locationFilterApplied.length > 0 ||
      dateFilterApplied
  );

  const filteredEvents = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.map(withWebsiteEventStatus).filter((e) => {
      if (statusFilterApplied.length > 0) {
        const statusKey = e.status ? "active" : "inactive";
        if (!statusFilterApplied.includes(statusKey)) return false;
      }

      if (locationFilterApplied.length > 0) {
        const rowLocation = (e.location ?? "").trim();
        if (!locationFilterApplied.includes(rowLocation)) return false;
      }

      if (dateFilterApplied && !eventOccursOnIsoDate(e, dateFilterApplied)) {
        return false;
      }

      if (q) {
        const hay = `${e.name ?? ""} ${e.location ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    events,
    searchQuery,
    statusFilterApplied,
    locationFilterApplied,
    dateFilterApplied,
  ]);

  const sortedEvents = React.useMemo(() => {
    const data = [...filteredEvents];
    data.sort((a, b) => {
      let aVal: string | number | boolean = "";
      let bVal: string | number | boolean = "";

      if (sortKey === "eventDateTime") {
        const aDate = new Date(a.eventDateTime);
        const bDate = new Date(b.eventDateTime);
        const aTime = Number.isNaN(aDate.getTime()) ? 0 : aDate.getTime();
        const bTime = Number.isNaN(bDate.getTime()) ? 0 : bDate.getTime();
        aVal = aTime;
        bVal = bTime;
      } else if (sortKey === "name" || sortKey === "location") {
        aVal = a[sortKey];
        bVal = b[sortKey];
      }

      if (typeof aVal === "string" && typeof bVal === "string") {
        const cmp = aVal.localeCompare(bVal);
        return sortDir === "asc" ? cmp : -cmp;
      }

      if (typeof aVal === "boolean" && typeof bVal === "boolean") {
        const aNum = aVal ? 1 : 0;
        const bNum = bVal ? 1 : 0;
        const cmp = aNum - bNum;
        return sortDir === "asc" ? cmp : -cmp;
      }

      const cmp = (aVal as number) - (bVal as number);
      return sortDir === "asc" ? cmp : -cmp;
    });
    if (recentlyAddedEventIds.length > 0) {
      const recentIds = new Set(recentlyAddedEventIds);
      const recentRows: EventRow[] = [];
      const otherRows: EventRow[] = [];
      for (const row of data) {
        // Pin only active recent events. If latest is deactivated/deleted,
        // the previous active event should appear first.
        if (recentIds.has(row.id) && row.status) recentRows.push(row);
        else otherRows.push(row);
      }
      recentRows.sort(
        (a, b) =>
          recentlyAddedEventIds.indexOf(a.id) - recentlyAddedEventIds.indexOf(b.id)
      );
      return [...recentRows, ...otherRows];
    }
    return data;
  }, [filteredEvents, sortKey, sortDir, recentlyAddedEventIds]);

  const totalItems = sortedEvents.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginated = React.useMemo(
    () => sortedEvents.slice(startIndex, startIndex + pageSize),
    [sortedEvents, startIndex, pageSize]
  );

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    if (deletingEvent) return;

    const base = getPublicApiBaseUrl();
    if (!base) {
      toast.error(
        "API URL is not configured. Set NEXT_PUBLIC_API_BASE_URL (or NEXT_PUBLIC_API_URL) and restart the dev server."
      );
      return;
    }

    const token = getStoredToken();
    if (!token) {
      clearStoredTokens();
      setAuthToken(null);
      toast.error("Please login again.");
      router.push("/login");
      return;
    }

    try {
      setDeletingEvent(true);
      await deleteEvent(String(pendingDelete.id));
      toast.success("Event deleted successfully");
      setRecentlyAddedEventIds((prev) =>
        prev.filter((eventId) => eventId !== String(pendingDelete.id))
      );
      await resetAdminListSearchAfterAction(
        { search: searchQuery, setSearchQuery, setPage },
        () => fetchEvents({ silent: true })
      );
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        toast.error("Session expired. Please login again.");
        router.push("/login");
        return;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Could not delete event. Please try again.");
    } finally {
      setDeletingEvent(false);
      setPendingDelete(null);
    }
  };

  const handleSaveEdit = async () => {
    if (!editEvent || isSavingEvent) return;

    const base = getPublicApiBaseUrl();
    if (!base) {
      toast.error(
        "API URL is not configured. Set NEXT_PUBLIC_API_BASE_URL (or NEXT_PUBLIC_API_URL) and restart the dev server."
      );
      return;
    }

    const token = getStoredToken();
    if (!token) {
      clearStoredTokens();
      setAuthToken(null);
      toast.error("Please login again.");
      router.push("/login");
      return;
    }

    setSubmitAttempted(true);
    if (!validateEventForm()) {
      scrollToFirstInvalidField(document.getElementById("edit-event-form"));
      return;
    }

    const eventName = editName.trim();
    const eventDate = String(editEventDate ?? "").trim();
    const eventEndDate = String(editEventEndDate ?? "").trim();
    const eventDatePayload = toDdMmYyyy(eventDate);
    const eventEndDatePayload = toDdMmYyyy(eventEndDate);
    const eventStartTime = String(editStartTime ?? "").trim();
    const eventEndTime = String(editEndTime ?? "").trim();
    const eventLocation = String(editLocation ?? "").trim();
    const eventDescription = normalizeEventDescriptionHtmlForSave(String(editDescription ?? ""));
    const contactPersonName = String(editContactName ?? "").trim();
    const contactPersonDesignation = String(editContactDesignation ?? "").trim();
    const contactPersonEmail = String(editContactEmail ?? "").trim();
    const contactPersonPhone = String(editContactPhone ?? "").trim();

    const fd = new FormData();
    // Send identifier in common keys; backend can pick whichever it expects.
    fd.append("id", String(editEvent.id));
    fd.append("eventId", String(editEvent.id));

    // Primary keys (match create payload)
    fd.append("eventName", eventName);
    fd.append("eventDate", eventDatePayload);
    fd.append("eventStartDate", eventDatePayload);
    fd.append("eventEndDate", eventEndDatePayload);
    fd.append("eventStartTime", eventStartTime);
    fd.append("eventEndTime", eventEndTime);
    fd.append("eventLocation", eventLocation);
    fd.append("eventDescription", eventDescription);
    fd.append("contactPersonName", contactPersonName);
    fd.append("contactPersonDesignation", contactPersonDesignation);
    fd.append("contactPersonEmail", contactPersonEmail);
    fd.append("contactPersonPhone", contactPersonPhone);

    // Alias keys (some backends use these names)
    fd.append("name", eventName);
    fd.append("date", eventDatePayload);
    fd.append("endDate", eventEndDatePayload);
    fd.append("startTime", eventStartTime);
    fd.append("endTime", eventEndTime);
    fd.append("location", eventLocation);
    fd.append("description", eventDescription);
    fd.append("contactName", contactPersonName);
    fd.append("contactDesignation", contactPersonDesignation);
    fd.append("contactEmail", contactPersonEmail);
    fd.append("contactPhone", contactPersonPhone);

    // Image: send binary when changed; otherwise pass existing path if API supports it.
    if (editImage) {
      fd.append("eventImage", editImage);
    } else if (removeExistingEventImage) {
      // Backend compatibility: support common remove-image flags.
      fd.append("remove_image", "1");
      fd.append("delete_image", "1");
      fd.append("eventImage", "");
    } else if (editEvent.imageUrl) {
      // Do not send a file field when unchanged; backend may reject unexpected upload fields.
      // The existing image stays as-is on the server.
    }

    setIsSavingEvent(true);
    try {
      const patchBody = await editEventApi(String(editEvent.id), fd);

      const serverRow = parseEventDetailResponse(patchBody);
      const nextImageUrl = editImage
        ? URL.createObjectURL(editImage)
        : removeExistingEventImage
          ? null
        : serverRow?.imageUrl ?? editEvent.imageUrl;
      const combinedDateTime =
        eventDate && editStartTime ? `${eventDate} ${editStartTime}` : editEvent.eventDateTime;

      const mergedRow: EventRow = withWebsiteEventStatus(
        serverRow
          ? {
              ...serverRow,
              imageUrl: nextImageUrl ?? serverRow.imageUrl,
            }
          : {
              ...editEvent,
              name: eventName,
              eventDateTime: combinedDateTime,
              eventDate,
              eventEndDate,
              eventStartTime: editStartTime || "",
              eventEndTime: editEndTime || "",
              location: editLocation.trim() || "—",
              description: eventDescription || "",
              contactPersonName: editContactName || "",
              contactPersonDesignation: editContactDesignation || "",
              contactPersonEmail: editContactEmail || "",
              contactPersonPhone: editContactPhone || "",
              imageUrl: nextImageUrl,
            }
      );

      setEvents((prev) =>
        prev.map((e) =>
          e.id === editEvent.id || (serverRow && e.id === serverRow.id) ? mergedRow : e
        )
      );

      setEditEvent(null);
      toast.success("Event updated successfully");
      await resetAdminListSearchAfterAction(
        { search: searchQuery, setSearchQuery, setPage },
        () => fetchEvents({ silent: true })
      );
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        toast.error("Session expired. Please login again.");
        router.push("/login");
        return;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Could not update event. Please try again.");
    } finally {
      setIsSavingEvent(false);
    }
  };

  const handleCreateEvent = async () => {
    if (isSavingEvent) return;

    const base = getPublicApiBaseUrl();
    if (!base) {
      toast.error(
        "API URL is not configured. Set NEXT_PUBLIC_API_BASE_URL (or NEXT_PUBLIC_API_URL) and restart the dev server."
      );
      return;
    }

    const token = getStoredToken();
    if (!token) {
      clearStoredTokens();
      setAuthToken(null);
      toast.error("Please login again.");
      router.push("/login");
      return;
    }

    setSubmitAttempted(true);
    if (!validateEventForm()) {
      scrollToFirstInvalidField(document.getElementById("edit-event-form"));
      return;
    }

    const eventName = editName.trim();
    const eventDate = String(editEventDate ?? "").trim();
    const eventEndDate = String(editEventEndDate ?? "").trim();
    const eventDatePayload = toDdMmYyyy(eventDate);
    const eventEndDatePayload = toDdMmYyyy(eventEndDate);

    const fd = new FormData();
    fd.append("eventName", eventName);
    fd.append("eventDate", eventDatePayload);
    fd.append("eventStartDate", eventDatePayload);
    fd.append("eventEndDate", eventEndDatePayload);
    fd.append("endDate", eventEndDatePayload);
    fd.append("eventStartTime", String(editStartTime ?? ""));
    fd.append("eventEndTime", String(editEndTime ?? ""));
    fd.append("eventLocation", String(editLocation ?? ""));
    const eventDescription = normalizeEventDescriptionHtmlForSave(String(editDescription ?? ""));
    fd.append("eventDescription", eventDescription);
    fd.append("contactPersonName", String(editContactName ?? ""));
    fd.append("contactPersonDesignation", String(editContactDesignation ?? ""));
    fd.append("contactPersonEmail", String(editContactEmail ?? ""));
    fd.append("contactPersonPhone", String(editContactPhone ?? ""));
    if (editImage) fd.append("image", editImage);

    setIsSavingEvent(true);
    try {
      const data = await createEvent(fd);
      const createdRow = parseEventDetailResponse(data);

      const maybeId =
        data && typeof data === "object"
          ? String(
              ((data as any).data?.id ??
                (data as any).data?._id ??
                (data as any).id ??
                (data as any)._id ??
                "") as string
            ).trim()
          : "";

      const id = createdRow?.id || maybeId || `evt-${Date.now()}`;
      const imageUrl = editImage ? URL.createObjectURL(editImage) : null;
      const combinedDateTime =
        eventDate && editStartTime ? `${eventDate} ${editStartTime}` : "";

      const next: EventRow = withWebsiteEventStatus({
        ...(createdRow ?? {
          id,
          imageUrl,
          name: eventName,
          eventDateTime: combinedDateTime || eventDate,
          eventDate,
          eventEndDate,
          eventStartTime: editStartTime || "",
          eventEndTime: editEndTime || "",
          location: editLocation.trim() || "—",
          status: true,
          description: eventDescription || "",
          contactPersonName: editContactName || "",
          contactPersonDesignation: editContactDesignation || "",
          contactPersonEmail: editContactEmail || "",
          contactPersonPhone: editContactPhone || "",
        }),
        id,
        imageUrl: createdRow?.imageUrl ?? imageUrl,
      });

      setEvents((prev) => [next, ...prev.filter((e) => e.id !== id)]);
      eventFormDraftsRef.current.delete("add");
      eventFormDirtyRef.current.delete("add");
      setAddEventOpen(false);
      setRecentlyAddedEventIds((prev) => [id, ...prev.filter((x) => x !== id)]);
      toast.success("Event created successfully");
      await resetAdminListSearchAfterAction(
        { search: searchQuery, setSearchQuery, setPage },
        () => fetchEvents({ silent: true })
      );
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        toast.error("Session expired. Please login again.");
        router.push("/login");
        return;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Could not create event. Please try again.");
    } finally {
      setIsSavingEvent(false);
    }
  };

  const activeFilterCount =
    statusFilterApplied.length +
    locationFilterApplied.length +
    (dateFilterApplied ? 1 : 0);

  const handleClearEventFilters = () => {
    setStatusFilterDraft([]);
    setLocationFilterDraft([]);
    setDateFilterDraft("");
    setStatusFilterApplied([]);
    setLocationFilterApplied([]);
    setDateFilterApplied("");
    setFiltersOpen(false);
    setPage(1);
  };

  const handleApplyEventFilters = () => {
    setPage(1);
    setStatusFilterApplied(statusFilterDraft);
    setLocationFilterApplied(locationFilterDraft);
    setDateFilterApplied(dateFilterDraft);
    setFiltersOpen(false);
  };

  const stats = React.useMemo(() => {
    const active = events.filter((e) => e.status).length;
    return buildTotalActiveInactiveStats({
      totalLabel: "Total Events",
      totalIcon: CalendarDays,
      total: events.length,
      active,
      inactive: events.length - active,
    });
  }, [events]);

  return (
    <>
      <PortalPage>
        <PortalListPage
          bannerStats={portalStatCardsToBannerStats(stats)}
        breadcrumbLabel="Events"
        title="Events"
        subtitle="Manage platform events"
        search={searchQuery}
        onSearchChange={handleSearchQueryChange}
        searchPlaceholder="Search events"
        showExport={false}
        showFilters
        filtersActive={isFiltersFilled}
        filtersOpen={filtersOpen}
        activeFilterCount={activeFilterCount}
        onFiltersClick={() => setFiltersOpen((o) => !o)}
        filterPanel={
          <AdminFilterShell
            showButton={false}
            open={filtersOpen}
            onOpenChange={setFiltersOpen}
            activeFilterCount={activeFilterCount}
            isActive={isFiltersFilled}
            title="More Filters"
            onClear={handleClearEventFilters}
            onApply={handleApplyEventFilters}
          >
            <FilterGrid>
              <FilterField label="Status">
                <MultiSelectFilter
                  className="w-full"
                  label="Status"
                  values={statusFilterDraft}
                  onChange={handleStatusFilterDraftChange}
                  options={statusOptions}
                  searchable
                  searchPlaceholder="Search status..."
                  showSelectAll
                  minWidthClassName="min-w-0"
                  dropdownWidthClassName="w-full min-w-[220px]"
                />
              </FilterField>
              <FilterField label="Location">
                <MultiSelectFilter
                  className="w-full"
                  label="Location"
                  values={locationFilterDraft}
                  onChange={handleLocationFilterDraftChange}
                  options={locationOptions}
                  searchable
                  searchPlaceholder="Search location..."
                  showSelectAll
                  minWidthClassName="min-w-0"
                  dropdownWidthClassName="w-full min-w-[220px]"
                />
              </FilterField>
              <FilterField label="Date">
                <DatePickerField
                  label="Date"
                  value={dateFilterDraft}
                  onChange={handleDateFilterDraftChange}
                  className="[&>label]:!text-[12px] [&>label]:!font-medium [&>label]:!normal-case [&>label]:!tracking-wide"
                />
              </FilterField>
            </FilterGrid>
          </AdminFilterShell>
        }
        onAdd={() => {
          eventFormDraftsRef.current.delete("add");
          eventFormDirtyRef.current.delete("add");
          setEditEvent(null);
          setAddEventOpen(true);
        }}
        showAdd={canEvent("add")}
        addLabel="Add Event"
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={totalItems}
        startIndex={startIndex}
        pageItemCount={paginated.length}
        paginationDisabled={listLoading}
      >
        {listLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
            Loading events…
          </p>
        ) : (
          <EventsCategoryTable
            rows={paginated}
            startIndex={startIndex}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={handleSort}
            onView={(row) => setViewEvent(row)}
            onEdit={canEvent("update") ? (row) => setEditEvent(row) : undefined}
            onDelete={canEvent("delete") ? (row) => setPendingDelete(row) : undefined}
            formatEventDateTime={formatEventDateTime}
            imageFallbackSrc={EVENT_IMAGE_FALLBACK_SRC}
          />
        )}
      </PortalListPage>
      </PortalPage>

      <ConfirmActionModal
        open={!!pendingDelete}
        title="Delete event?"
        description={
          pendingDelete ? (
            <span>
              Are you sure you want to delete{" "}
              <span className="font-semibold">{pendingDelete.name}</span>?
              <br />
              You won't be able to revert this.
            </span>
          ) : null
        }
        cancelLabel="No"
        confirmLabel="Yes, Delete"
        confirmVariant="danger"
        onCancel={() => {
          if (deletingEvent) return;
          setPendingDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        isLoading={deletingEvent}
        loadingConfirmLabel="Please wait..."
      />

      <Drawer
        open={!!viewEvent}
        title="View Event"
        onClose={() => {
          setViewEvent(null);
          setViewEventDetail(null);
        }}
        footerClassName="py-2"
        footer={
          <Button variant="outline" size="sm" onClick={() => setViewEvent(null)}>
            Close
          </Button>
        }
      >
        {viewLoading ? (
          <p className="rounded-lg border border-gray-200 bg-white px-4 py-10 text-center text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
            Loading event…
          </p>
        ) : null}
        <div className="space-y-4">
          {/* Banner + details + description */}
          <div className="overflow-hidden rounded-xl">
            {(viewEventDetail ?? viewEvent) ? (
              <div className="flex h-[360px] w-full items-center justify-center bg-white dark:bg-gray-900 md:h-[420px]">
                <img
                  src={(viewEventDetail ?? viewEvent)?.imageUrl ?? EVENT_IMAGE_FALLBACK_SRC}
                  alt={(viewEventDetail ?? viewEvent)?.name ?? "Event"}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}

            {(viewEventDetail ?? viewEvent) && (
              <div className="border-t border-gray-200 px-4 pb-3 pt-4 dark:border-gray-800">
                <p className="mb-2 text-base font-semibold leading-snug text-gray-800 dark:text-gray-100">
                  {(viewEventDetail ?? viewEvent)?.name}
                </p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-700 dark:text-gray-100">
                  <div className="flex items-center gap-1.5">
                    <FiCalendar size={16} className="text-emerald-600 dark:text-emerald-400" />
                    <span>
                      Start:{" "}
                      {(viewEventDetail ?? viewEvent)?.eventDate
                        ? formatEventDateTime(`${(viewEventDetail ?? viewEvent)?.eventDate} 12:00 AM`)
                            .split(" ")[0]
                            ?.replace(/-/g, " ")
                        : "—"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <FiCalendar size={16} className="text-emerald-600 dark:text-emerald-400" />
                    <span>
                      End:{" "}
                      {(viewEventDetail ?? viewEvent)?.eventEndDate
                        ? formatEventDateTime(
                            `${(viewEventDetail ?? viewEvent)?.eventEndDate} 12:00 AM`
                          )
                            .split(" ")[0]
                            ?.replace(/-/g, " ")
                        : "—"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <FiClock size={16} className="text-emerald-600 dark:text-emerald-400" />
                    <span>
                      {(viewEventDetail ?? viewEvent)?.eventStartTime || "—"}
                      {(viewEventDetail ?? viewEvent)?.eventEndTime
                        ? ` – ${(viewEventDetail ?? viewEvent)?.eventEndTime}`
                        : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <FiMapPin size={16} className="text-emerald-600 dark:text-emerald-400" />
                    <span>{(viewEventDetail ?? viewEvent)?.location || "—"}</span>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-700 dark:text-gray-100">
                  <span className="flex items-center gap-1.5 font-medium text-red-500">
                    <FiInfo size={16} />
                    <span>For more details</span>
                  </span>
                  <span className="h-4 w-px bg-gray-300 dark:bg-gray-700" />
                  <span>
                    {(viewEventDetail ?? viewEvent)?.contactPersonName || "—"},{" "}
                    {(viewEventDetail ?? viewEvent)?.contactPersonDesignation || "—"}
                  </span>
                  <span className="h-4 w-px bg-gray-300 dark:bg-gray-700" />
                  <span>
                    <span className="font-semibold">Email:</span>{" "}
                    {(viewEventDetail ?? viewEvent)?.contactPersonEmail || "—"}
                  </span>
                  <span className="h-4 w-px bg-gray-300 dark:bg-gray-700" />
                  <span>
                    <span className="font-semibold">Phone:</span>{" "}
                    {(viewEventDetail ?? viewEvent)?.contactPersonPhone || "—"}
                  </span>
                </div>
                {(viewEventDetail ?? viewEvent)?.description && (
                  <div
                    className="mt-2 text-sm leading-relaxed text-gray-700 dark:text-gray-100"
                    dangerouslySetInnerHTML={{
                      __html: formatDescriptionHtml(
                        String((viewEventDetail ?? viewEvent)?.description ?? "")
                      ),
                    }}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </Drawer>

      <Drawer
        open={!!editEvent || addEventOpen}
        title={addEventOpen ? "Add Event" : "Edit Event"}
        disableClose={isSavingEvent}
        onClose={() => {
          if (isSavingEvent) return;
          // Revert unsaved image changes on cancel/close.
          setEditImage(null);
          setEventImageError(null);
          setRemoveExistingEventImage(false);
          setEventImageFieldTouched(false);
          if (fileInputRef.current) fileInputRef.current.value = "";
          clearEventDraft();
          setEditEvent(null);
          setAddEventOpen(false);
          setSubmitAttempted(false);
        }}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSavingEvent}
              onClick={() => {
                // Revert unsaved image changes on cancel.
                setEditImage(null);
                setEventImageError(null);
                setRemoveExistingEventImage(false);
                setEventImageFieldTouched(false);
                if (fileInputRef.current) fileInputRef.current.value = "";
                clearEventDraft();
                setEditEvent(null);
                setAddEventOpen(false);
                setSubmitAttempted(false);
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              form="edit-event-form"
              disabled={isSavingEvent}
            >
              {isSavingEvent ? "Saving..." : "Save"}
            </Button>
          </div>
        }
      >
        <form
          id="edit-event-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setSubmitAttempted(true);
            if (addEventOpen) {
              await handleCreateEvent();
              return;
            }
            await handleSaveEdit();
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            const target = e.target as HTMLElement | null;
            if (!target) return;
            const tag = target.tagName.toLowerCase();
            const isMultiline =
              tag === "textarea" ||
              target.isContentEditable ||
              target.closest("[contenteditable]") !== null ||
              target.closest(".ql-editor") !== null ||
              target.getAttribute("aria-multiline") === "true";
            // Prevent accidental submit from single-line controls.
            if (!isMultiline) e.preventDefault();
          }}
          className="space-y-8"
        >
          {editDetailLoading && !addEventOpen ? (
            <p className="rounded-lg border border-gray-200 bg-white px-4 py-8 text-center text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
              Loading event details…
            </p>
          ) : null}
          <fieldset
            disabled={editDetailLoading && !addEventOpen}
            className={cn(
              "min-w-0 space-y-8 border-0 p-0",
              editDetailLoading && !addEventOpen && "pointer-events-none opacity-60"
            )}
          >
          <div
            aria-busy={isSavingEvent}
            className={cn(
              isSavingEvent && "pointer-events-none select-none opacity-[0.88]"
            )}
          >
          <div className="space-y-8">
          <div className="grid items-start gap-x-6 gap-y-6 sm:grid-cols-2">
            <div className="space-y-8">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Name:<span className="ml-1 text-red-500">*</span>
                </label>
                <input
                  id="evt-name"
                  value={editName}
                  onChange={(e) => {
                    const next = clampEventNameInput(e.target.value);
                    setEditName(next);
                    upsertEventDraft({ name: next });
                  }}
                  aria-invalid={!!formErrors.name}
                  className={cn(
                    "h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                    formErrors.name &&
                      "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                  )}
                  placeholder="Enter event name"
                  maxLength={EVENT_NAME_MAX}
                  autoComplete="off"
                />
                {formErrors.name ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    {formErrors.name}
                  </p>
                ) : editName.trim().length >= EVENT_NAME_MAX ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    Maximum {EVENT_NAME_MAX} characters are allowed.
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Location:
                </label>
                <input
                  value={editLocation}
                  onChange={(e) => {
                    const next = e.target.value.replace(/\s{2,}/g, " ");
                    setLocationChanged(true);
                    setEditLocation(next);
                    upsertEventDraft({ location: next });
                  }}
                  aria-invalid={!!formErrors.location}
                  className={cn(
                    "h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                    formErrors.location &&
                      "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                  )}
                  placeholder="Enter location"
                  maxLength={75}
                />
                {formErrors.location ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    {formErrors.location}
                  </p>
                ) : locationChanged && editLocation.trim().length >= 75 ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    Maximum 75 characters are allowed.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Image (crop to {HERO_BANNER_CROP_WIDTH}×{HERO_BANNER_CROP_HEIGHT} px, max{" "}
                {EVENT_IMAGE_MAX_BYTES / (1024 * 1024)} MB):
                <span className="ml-1 text-red-500">*</span>
              </label>
              <div className="space-y-2">
                {(() => {
                  const previewSrc =
                    editImageObjectUrl ?? (!removeExistingEventImage ? editEvent?.imageUrl ?? null : null);
                  const handleImageAreaClick = () => {
                    if (previewSrc) {
                      const newTab = window.open(previewSrc, "_blank", "noopener,noreferrer");
                      if (newTab) newTab.opener = null;
                      return;
                    }
                    fileInputRef.current?.click();
                  };
                  return (
                    <div
                      id="evt-image-area"
                      aria-invalid={!!formErrors.image}
                      className={cn(
                        "relative h-36 w-full rounded-md border-2 border-dashed border-[#5b9bd5] bg-[#f2f2f2] transition-colors hover:bg-[#ececec] dark:bg-gray-900/60 dark:hover:bg-gray-900",
                        formErrors.image && "border-red-500"
                      )}
                      onClick={handleImageAreaClick}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleImageAreaClick();
                        }
                      }}
                      aria-label={previewSrc ? "Open event image preview in new tab" : "Upload event image"}
                    >
                      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
                        {previewSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={previewSrc}
                            src={previewSrc}
                            alt="Event preview"
                            className="max-h-[112px] max-w-full object-contain"
                            onLoad={(e) => {
                              e.currentTarget.className =
                                "max-h-[112px] max-w-full object-contain";
                            }}
                            onError={(e) => {
                              const target = e.currentTarget;
                              if (target.src.includes("/globe.svg")) return;
                              target.src = EVENT_IMAGE_FALLBACK_SRC;
                              target.className =
                                "max-h-[112px] max-w-full object-contain opacity-90";
                            }}
                          />
                        ) : (
                          <>
                            <FiUploadCloud size={32} className="text-[#1976d2]" />
                            <p className="mt-1.5 text-sm font-semibold text-[#1976d2]">Upload</p>
                          </>
                        )}
                      </div>
                      {(editImage || (!removeExistingEventImage && !!editEvent?.imageUrl)) ? (
                        <div className="absolute inset-x-0 top-1 z-20 flex justify-end gap-3 pr-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEventImageFieldTouched(true);
                              if (editImage) {
                                setEditImage(null);
                                setEventImageError(null);
                                upsertEventDraft({ image: null });
                              } else if (editEvent?.imageUrl && !removeExistingEventImage) {
                                setRemoveExistingEventImage(true);
                                upsertEventDraft({ removeExistingImage: true });
                              }
                              if (fileInputRef.current) fileInputRef.current.value = "";
                            }}
                            className="text-xs font-medium text-red-600 underline underline-offset-2 transition-colors hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                          >
                            Remove
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              fileInputRef.current?.click();
                            }}
                            className="text-xs font-medium text-[#1976d2] underline underline-offset-2 transition-colors hover:text-[#145fb1] dark:text-blue-400 dark:hover:text-blue-300"
                          >
                            Replace
                          </button>
                        </div>
                      ) : null}
                    </div>
                  );
                })()}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/bmp,image/svg+xml"
                  onChange={(e) => {
                    const input = e.target;
                    const f = input.files?.[0] ?? null;
                    setEventImageFieldTouched(true);
                    setEventImageError(null);
                    if (!f) {
                      setEditImage(null);
                      upsertEventDraft({ image: null });
                      input.value = "";
                      return;
                    }
                    if (!isLikelyImageFile(f)) {
                      setEventImageError(
                        "Only image files are allowed (for example PNG, JPEG, GIF, or WebP)."
                      );
                      setEditImage(null);
                      upsertEventDraft({ image: null });
                      input.value = "";
                      return;
                    }
                    if (f.size > EVENT_IMAGE_MAX_BYTES) {
                      const mbSel = (f.size / (1024 * 1024)).toFixed(2);
                      const maxMb = EVENT_IMAGE_MAX_BYTES / (1024 * 1024);
                      setEventImageError(
                        `Image must be at most ${maxMb} MB (selected file is ${mbSel} MB).`
                      );
                      setEditImage(null);
                      upsertEventDraft({ image: null });
                      input.value = "";
                      return;
                    }
                    setEventCropPreview((prev) => {
                      if (prev?.src) URL.revokeObjectURL(prev.src);
                      return { src: URL.createObjectURL(f), fileName: f.name };
                    });
                  }}
                  className="sr-only"
                />
                {formErrors.image ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    {formErrors.image}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Images are cropped to {HERO_BANNER_CROP_WIDTH}×{HERO_BANNER_CROP_HEIGHT} px before
                    upload.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Event Start Date:<span className="ml-1 text-red-500">*</span>
              </label>
              <input
                id="evt-start-date"
                value={editEventDate}
                onChange={(e) => {
                  const nextStart = e.target.value;
                  setEditEventDate(nextStart);
                  if (editEventEndDate && nextStart && editEventEndDate < nextStart) {
                    setEditEventEndDate("");
                    upsertEventDraft({ eventDate: nextStart, eventEndDate: "" });
                    return;
                  }
                  upsertEventDraft({ eventDate: nextStart });
                }}
                aria-invalid={!!formErrors.eventDate}
                className={cn(
                  "h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                  formErrors.eventDate &&
                    "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                )}
                type="date"
              />
              {formErrors.eventDate ? (
                <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                  {formErrors.eventDate}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Event End Date:<span className="ml-1 text-red-500">*</span>
              </label>
              <input
                id="evt-end-date"
                value={editEventEndDate}
                min={editEventDate || undefined}
                onChange={(e) => {
                  setEditEventEndDate(e.target.value);
                  upsertEventDraft({ eventEndDate: e.target.value });
                }}
                aria-invalid={!!formErrors.eventEndDate}
                className={cn(
                  "h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                  formErrors.eventEndDate &&
                    "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                )}
                type="date"
              />
              {formErrors.eventEndDate ? (
                <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                  {formErrors.eventEndDate}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-8">
            <div className="space-y-2">
              <SingleSelectDropdown
                variant="form"
                label="Event Start Time:"
                value={editStartTime}
                onChange={(v) => {
                  setEditStartTime(v);
                  upsertEventDraft({ startTime: v });
                }}
                options={TIME_OPTIONS}
                searchable
                listScroll="short"
                labelClassName="text-sm font-medium normal-case tracking-normal text-gray-700 dark:text-gray-300"
              />
            </div>

            <div className="space-y-2">
              <SingleSelectDropdown
                variant="form"
                label="Event End Time:"
                value={editEndTime}
                onChange={(v) => {
                  setEditEndTime(v);
                  upsertEventDraft({ endTime: v });
                }}
                options={TIME_OPTIONS}
                searchable
                listScroll="short"
                errorMessage={formErrors.eventEndTime}
                labelClassName="text-sm font-medium normal-case tracking-normal text-gray-700 dark:text-gray-300"
              />
            </div>
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Description:
            </label>
            <div className="min-w-0 max-w-full overflow-x-auto rounded-lg border border-gray-300 bg-white p-1 dark:border-gray-700 dark:bg-gray-950">
              <RichTextEditor
                key={addEventOpen ? "event-editor-add" : `event-editor-edit-${editEvent?.id ?? "new"}`}
                pasteAsPlainText
                value={editDescription}
                onChange={(val) => {
                  const next = stripImagesFromRichHtml(val ?? "");
                  setEditDescription(next);
                  upsertEventDraft({ description: next });
                }}
                className="w-full max-w-full"
              />
            </div>
          </div>

          <div className="space-y-4 rounded-lg border border-dashed border-gray-300 p-4 dark:border-gray-700">
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
              Contact Person Details
            </p>
            <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Contact Person Name:<span className="ml-1 text-red-500">*</span>
                </label>
                <input
                  id="evt-contact-name"
                  value={editContactName}
                  onChange={(e) => {
                    const next = filterLettersAndSpacesOnly(e.target.value);
                    setContactNameChanged(true);
                    setEditContactName(next);
                    upsertEventDraft({ contactName: next });
                  }}
                  aria-invalid={!!formErrors.contactName}
                  className={cn(
                    "h-9 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                    formErrors.contactName &&
                      "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                  )}
                  placeholder="Letters and single spaces only"
                  maxLength={75}
                  autoComplete="name"
                />
                {formErrors.contactName ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    {formErrors.contactName}
                  </p>
                ) : contactNameChanged && editContactName.trim().length >= 75 ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    Maximum 75 characters are allowed.
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Contact Person Designation:
                </label>
                <input
                  id="evt-contact-designation"
                  value={editContactDesignation}
                  onChange={(e) => {
                    const next = filterLettersAndSpacesOnly(e.target.value);
                    setContactDesignationChanged(true);
                    setEditContactDesignation(next);
                    upsertEventDraft({ contactDesignation: next });
                  }}
                  aria-invalid={!!formErrors.contactDesignation}
                  className={cn(
                    "h-9 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                    formErrors.contactDesignation &&
                      "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                  )}
                  placeholder="Letters and single spaces only"
                  maxLength={75}
                  autoComplete="organization-title"
                />
                {formErrors.contactDesignation ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    {formErrors.contactDesignation}
                  </p>
                ) : contactDesignationChanged && editContactDesignation.trim().length >= 75 ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    Maximum 75 characters are allowed.
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Contact Person Email:<span className="ml-1 text-red-500">*</span>
                </label>
                <input
                  id="evt-contact-email"
                  value={editContactEmail}
                  onChange={(e) => {
                    const next = e.target.value.replace(/\s/g, "");
                    setContactEmailChanged(true);
                    setEditContactEmail(next);
                    upsertEventDraft({ contactEmail: next });
                  }}
                  aria-invalid={!!formErrors.contactEmail}
                  className={cn(
                    "h-9 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                    formErrors.contactEmail &&
                      "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                  )}
                  placeholder="name@company.com"
                  inputMode="email"
                  autoComplete="email"
                />
                {formErrors.contactEmail ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    {formErrors.contactEmail}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Contact Person Phone:<span className="ml-1 text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-700 dark:text-gray-300">
                    +91
                  </span>
                  <input
                    id="evt-contact-phone"
                    value={editContactPhone}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setEditContactPhone(digitsOnly);
                      upsertEventDraft({ contactPhone: digitsOnly });
                    }}
                    aria-invalid={!!formErrors.contactPhone}
                    className={cn(
                      "h-9 w-full rounded-lg border border-gray-300 bg-white py-1.5 pl-12 pr-3 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                      formErrors.contactPhone &&
                        "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                    )}
                    placeholder="10-digit mobile number"
                    inputMode="numeric"
                    maxLength={10}
                    autoComplete="tel"
                  />
                </div>
                {formErrors.contactPhone ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    {formErrors.contactPhone}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
          </div>
          </div>
          </fieldset>
        </form>
      </Drawer>

      {eventCropPreview ? (
        <ImageCropModal
          open
          imageSrc={eventCropPreview.src}
          fileName={eventCropPreview.fileName}
          aspect={HERO_BANNER_CROP_ASPECT}
          outputWidth={HERO_BANNER_CROP_WIDTH}
          outputHeight={HERO_BANNER_CROP_HEIGHT}
          onClose={closeEventCrop}
          onComplete={handleEventCropComplete}
        />
      ) : null}
    </>
  );
}

