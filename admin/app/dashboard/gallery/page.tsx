"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import { useRouter } from "next/navigation";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import {
  FiUploadCloud,
  FiX,
} from "react-icons/fi";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/Button";
import { GalleryCategoryTable } from "@/components/gallery/GalleryCategoryTable";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { buildTotalActiveInactiveStats, portalStatCardsToBannerStats } from "@/lib/portalStatCards";
import { Images } from "lucide-react";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import {
  clearStoredTokens,
  getPublicApiBaseUrl,
  setAuthToken,
} from "@/lib/api";
import { extractApiMessageFromBody, formatApiError } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import { useModuleActions } from "@/hooks/useModuleActions";
import { cn } from "@/lib/cn";
import { useDashboardScrollLock } from "@/hooks/useDashboardScrollLock";
import { useImageCropFlow } from "@/hooks/useImageCropFlow";
import { ADMIN_IMAGE_CROP_PRESETS } from "@/lib/adminImageCropPresets";
import {
  createGalleryItem,
  deleteGalleryItem,
  editGalleryItem,
  getGalleryItemById,
  listGalleryItems,
  updateGalleryStatus,
} from "@/lib/galleryApi";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";

type GalleryRow = {
  id: string;
  title: string;
  createdOn: string;
  galleryType: string;
  status: "active" | "inactive";
  imageUrl: string | null;
  imageUrls: string[];
};

type GallerySortKey = "title" | null;
type GallerySortDir = "asc" | "desc";

type UnknownRecord = Record<string, unknown>;

const GALLERY_TYPE_OPTIONS = [
  "Summits",
  "Awards",
  "Site Audits",
  "Workshops",
  "Trainings",
  "Other",
] as const;
const GALLERY_TYPE_DROPDOWN_OPTIONS = [
  { value: "", label: "Select gallery type" },
  ...GALLERY_TYPE_OPTIONS.map((opt) => ({ value: opt, label: opt })),
];
const STATUS_FILTER_OPTIONS = [
  { value: "", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
] as const;
const GALLERY_TITLE_MIN_LENGTH = 3;
const GALLERY_TITLE_MAX_LENGTH = 75;

const GALLERY_NAME_DUPLICATE_FIELD_MESSAGE = "Gallery name already exists";

/** Create/edit API may return 409 or a body mentioning gallery/title + duplicate wording. */
function isGalleryNameAlreadyExistsError(message: string, httpStatus?: number): boolean {
  if (httpStatus === 409) return true;
  const m = message.trim().toLowerCase();
  if (!m) return false;
  const duplicateLike =
    /\balready\s+exists?\b/.test(m) ||
    /\balready\s+in\s+use\b/.test(m) ||
    /\bduplicate\b/.test(m) ||
    /\bnot\s+unique\b/.test(m) ||
    /\bmust\s+be\s+unique\b/.test(m) ||
    /\btaken\b/.test(m);
  if (!duplicateLike) return false;
  return (
    /\bgallery\b/.test(m) ||
    /\btitle\b/.test(m) ||
    /\bname\b/.test(m) ||
    /\bslug\b/.test(m)
  );
}
const ALLOWED_IMAGE_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "bmp",
  "svg",
  "avif",
]);

type GalleryFilters = {
  status: "" | "active" | "inactive";
  galleryType: string;
  date: string;
};

const EMPTY_GALLERY_FILTERS: GalleryFilters = {
  status: "",
  galleryType: "",
  date: "",
};

const formatDateToDdMmYyyy = (value: string): string => {
  const raw = String(value ?? "").trim();
  if (!raw || raw === "—") return "—";

  const ymd = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymd) {
    const [, yyyy, mm, dd] = ymd;
    return `${dd}-${mm}-${yyyy}`;
  }

  const dmy = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (dmy) return raw;

  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = String(d.getFullYear());
  return `${dd}-${mm}-${yyyy}`;
};

const getGalleryTitleValidationError = (value: string): string | undefined => {
  const title = String(value ?? "").trim();
  if (!title) return "Title is required";
  if (title.length < GALLERY_TITLE_MIN_LENGTH)
    return `Min ${GALLERY_TITLE_MIN_LENGTH} characters required`;
  if (/^\d+$/.test(title)) return "Title can't be only numbers";
  if (title.length > GALLERY_TITLE_MAX_LENGTH)
    return `Max ${GALLERY_TITLE_MAX_LENGTH} character limit`;
  return undefined;
};

const isStrictlyImageFile = (file: File): boolean => {
  const mime = String(file.type || "").toLowerCase();
  if (mime.startsWith("image/")) return true;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return ALLOWED_IMAGE_EXTENSIONS.has(ext);
};

export default function GalleryPage() {
  const { requestCrop, cropModal, dimensionLabel } = useImageCropFlow(
    ADMIN_IMAGE_CROP_PRESETS.gallery
  );
  const { can: canGallery } = useModuleActions("gallery");
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<GalleryRow[]>([]);
  const [sortKey, setSortKey] = useState<GallerySortKey>(null);
  const [sortDir, setSortDir] = useState<GallerySortDir>("asc");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filtersDraft, setFiltersDraft] = useState<GalleryFilters>(EMPTY_GALLERY_FILTERS);
  const [filtersApplied, setFiltersApplied] = useState<GalleryFilters>(EMPTY_GALLERY_FILTERS);
  const [listLoading, setListLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [pendingStatusRow, setPendingStatusRow] = useState<GalleryRow | null>(null);
  const [pendingDeleteRow, setPendingDeleteRow] = useState<GalleryRow | null>(null);
  const [editTarget, setEditTarget] = useState<GalleryRow | null>(null);
  const [viewTarget, setViewTarget] = useState<GalleryRow | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formGalleryType, setFormGalleryType] = useState("");
  const [formImages, setFormImages] = useState<File[]>([]);
  const [formExistingImageUrls, setFormExistingImageUrls] = useState<string[]>([]);
  const [initialExistingImageUrls, setInitialExistingImageUrls] = useState<string[]>([]);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const drawerBodyRef = useRef<HTMLDivElement | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    date?: string;
    galleryType?: string;
    image?: string;
  }>({});
  const pageSize = 10;
  const isAnyGalleryDrawerOpen = drawerOpen || !!viewTarget;
  const [overlayPortalReady, setOverlayPortalReady] = useState(false);

  useEffect(() => {
    setOverlayPortalReady(true);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, saving]);

  const imagePreviewUrls = useMemo(() => {
    if (!formImages.length) return [];
    return formImages
      .map((f) => {
        try {
          return URL.createObjectURL(f);
        } catch {
          return "";
        }
      })
      .filter(Boolean);
  }, [formImages]);

  useEffect(() => {
    return () => {
      imagePreviewUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [imagePreviewUrls]);

  useDashboardScrollLock(isAnyGalleryDrawerOpen);

  const toRenderableImageUrl = (raw: string): string => {
    if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
    // Prefer backend-rooted absolute URL for uploaded files to avoid basePath/rewrite edge cases.
    const apiBase = getPublicApiBaseUrl().replace(/\/+$/, "");
    const backendRoot = apiBase.replace(/\/api$/i, "");
    const p = raw.startsWith("/") ? raw : `/${raw}`;
    if (backendRoot.startsWith("http://") || backendRoot.startsWith("https://")) {
      return `${backendRoot}${p}`;
    }
    if (typeof window !== "undefined") {
      const rootPath = backendRoot.startsWith("/") ? backendRoot : `/${backendRoot}`;
      return new URL(`${rootPath}${p}`.replace(/\/{2,}/g, "/"), window.location.origin).toString();
    }
    return p;
  };

  const normalizeImageUrl = (value: unknown): string | null => {
    if (typeof value !== "string") return null;
    const raw = value.trim();
    if (!raw) return null;
    return toRenderableImageUrl(raw);
  };

  const toUnknownArray = (value: unknown): unknown[] => {
    if (Array.isArray(value)) return value;
    if (typeof value === "string" && value.trim()) {
      // Some APIs return a CSV string for multi-image fields.
      if (value.includes(",")) {
        return value
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean);
      }
      return [value];
    }
    return [];
  };

  const firstString = (...values: unknown[]): string => {
    for (const value of values) {
      if (typeof value === "string" && value.trim()) return value.trim();
    }
    return "";
  };

  const normalizeDate = (value: unknown): string => {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return value.toISOString().slice(0, 10);
    }

    if (value && typeof value === "object") {
      const o = value as Record<string, unknown>;
      // Common serialized date shapes from APIs/ORMs.
      const nested =
        o.$date ??
        o.date ??
        o.value ??
        o.iso ??
        o.createdAt ??
        o.created_at ??
        o.createdDate;
      if (nested != null && nested !== value) return normalizeDate(nested);
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      const d = new Date(value);
      if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
      return "";
    }

    const raw = typeof value === "string" ? value.trim() : "";
    if (!raw) return "";

    // Handle dd-mm-yyyy directly (common backend response shape).
    const ddMmYyyy = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (ddMmYyyy) {
      const [, dd, mm, yyyy] = ddMmYyyy;
      return `${yyyy}-${mm}-${dd}`;
    }

    // Handle dd/mm/yyyy directly.
    const ddMmYyyySlash = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (ddMmYyyySlash) {
      const [, dd, mm, yyyy] = ddMmYyyySlash;
      return `${yyyy}-${mm}-${dd}`;
    }

    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return raw;
    return d.toISOString().slice(0, 10);
  };

  const pickDateLikeValue = (record: UnknownRecord): unknown => {
    const prioritizedKeys = [
      "date",
      "eventDate",
      "event_date",
      "galleryDate",
      "gallery_date",
      "galleryCreatedDate",
      "gallery_created_date",
      "createdDate",
      "created_date",
      "createdOn",
      "created_on",
      "createdAt",
      "created_at",
      "updatedDate",
      "updated_date",
      "updatedAt",
      "updated_at",
    ];

    for (const key of prioritizedKeys) {
      if (record[key] != null && String(record[key]).trim() !== "") return record[key];
    }

    // Fallback: case-insensitive match for any key containing "date".
    for (const [k, v] of Object.entries(record)) {
      if (v == null) continue;
      if (!/date/i.test(k)) continue;
      const s = typeof v === "string" ? v.trim() : String(v).trim();
      if (s) return v;
    }

    // One-level nested fallback (common API wrappers).
    for (const v of Object.values(record)) {
      if (!v || typeof v !== "object" || Array.isArray(v)) continue;
      const nested = v as UnknownRecord;
      for (const [k, nv] of Object.entries(nested)) {
        if (nv == null) continue;
        if (!/date/i.test(k)) continue;
        const s = typeof nv === "string" ? nv.trim() : String(nv).trim();
        if (s) return nv;
      }
    }

    return "";
  };

  const extractImageCandidates = (r: UnknownRecord): unknown[] => {
    const nestedImages = [
      ...toUnknownArray(r.images),
      ...toUnknownArray(r["image[]"]),
      ...toUnknownArray(r.gallery_images),
      ...toUnknownArray(r.galleryImages),
      ...toUnknownArray(r.gallery),
      ...toUnknownArray(r.photos),
    ];

    const fromNestedObjects = nestedImages.flatMap((entry) => {
      if (entry && typeof entry === "object") {
        const o = entry as UnknownRecord;
        return [o.image, o.image_url, o.imageUrl, o.url, o.path];
      }
      return [entry];
    });

    if (fromNestedObjects.length) {
      return fromNestedObjects;
    }

    const directFields = [
      r.image,
      r.image_url,
      r.imageUrl,
      r.gallery_image,
      r.galleryImage,
      r.thumbnail,
      r.thumb,
      r.path,
      r.url,
    ];

    return [...fromNestedObjects, ...directFields];
  };

  const parseGalleryItem = (raw: unknown, idx = 0): GalleryRow => {
    const r = raw && typeof raw === "object" ? (raw as UnknownRecord) : {};
    const idRaw = r.id ?? r._id;
    const id = idRaw != null && String(idRaw).trim() ? String(idRaw) : `row-${idx}`;
    const title = firstString(r.title, r.eventTitle, r.name);
    const createdOn = normalizeDate(pickDateLikeValue(r));
    const galleryType = firstString(
      r.galleryType,
      r.gallery_type,
      r.type,
      r.category,
      r.eventType
    );
    const normalizedImages = extractImageCandidates(r)
      .map((v) => normalizeImageUrl(v))
      .filter((v): v is string => !!v);
    const imageUrl = normalizedImages[0] ?? null;
    // Accept common backend response shapes:
    // - `images: [...]`
    // - `image[]: [...]`
    // - repeated `image` normalized as array by parser/proxy
    // - single `image` string
    const statusRaw = r.is_active ?? r.isActive ?? r.status;
    const status =
      statusRaw === 0 ||
      statusRaw === "0" ||
      statusRaw === "inactive" ||
      statusRaw === "false" ||
      statusRaw === false
        ? "inactive"
        : "active";
    return {
      id,
      title,
      createdOn: createdOn || "—",
      galleryType,
      status,
      imageUrl,
      imageUrls: normalizedImages.length
        ? normalizedImages
        : imageUrl
          ? [imageUrl]
          : [],
    };
  };

  const parseGalleryList = (data: unknown): GalleryRow[] => {
    let list: unknown[] = [];
    if (Array.isArray(data)) list = data;
    else if (data && typeof data === "object") {
      const o = data as Record<string, unknown>;
      if (Array.isArray(o.data)) list = o.data;
      else if (Array.isArray(o.items)) list = o.items;
      else if (o.data && typeof o.data === "object") {
        const d = o.data as Record<string, unknown>;
        if (Array.isArray(d.items)) list = d.items;
        else if (Array.isArray(d.data)) list = d.data;
      }
    }

    return list.map((raw, idx) => parseGalleryItem(raw, idx));
  };

  const fetchGallery = async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setListLoading(true);
    try {
      const listData = await listGalleryItems();
      setRows(parseGalleryList(listData));
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        router.push("/login");
        return;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      setRows([]);
    } finally {
      if (!opts?.silent) setListLoading(false);
    }
  };

  useEffect(() => {
    fetchGallery();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openAdd = () => {
    setEditTarget(null);
    setFormTitle("");
    setFormDate("");
    setFormGalleryType("");
    setFormImages([]);
    setFormExistingImageUrls([]);
    setInitialExistingImageUrls([]);
    setFieldErrors({});
    setDrawerOpen(true);
  };

  const fetchGalleryById = async (id: string): Promise<GalleryRow | null> => {
    try {
      const payload = await getGalleryItemById(id);
      const item =
        payload && typeof payload === "object" && (payload as Record<string, unknown>).data
          ? (payload as Record<string, unknown>).data
          : payload;
      return parseGalleryItem(item);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        router.push("/login");
        return null;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Failed to fetch gallery details");
      return null;
    }
  };

  const openEdit = async (row: GalleryRow) => {
    setDetailLoading(true);
    const detail = await fetchGalleryById(row.id);
    setDetailLoading(false);
    if (!detail) return;
    setEditTarget(detail);
    setFormTitle(detail.title);
    setFormDate(detail.createdOn && detail.createdOn !== "—" ? detail.createdOn : "");
    setFormGalleryType(detail.galleryType);
    setFormImages([]);
    setFormExistingImageUrls(detail.imageUrls);
    setInitialExistingImageUrls(detail.imageUrls);
    setFieldErrors({});
    setDrawerOpen(true);
  };

  const openView = async (row: GalleryRow) => {
    setDetailLoading(true);
    const detail = await fetchGalleryById(row.id);
    setDetailLoading(false);
    if (!detail) return;
    setViewTarget(detail);
  };

  const validateForm = () => {
    const next: {
      title?: string;
      date?: string;
      galleryType?: string;
      image?: string;
    } = {};
    const titleError = getGalleryTitleValidationError(formTitle);
    if (titleError) next.title = titleError;
    if (!formDate.trim()) next.date = "Date is required";
    else {
      const selected = new Date(`${formDate}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (!Number.isNaN(selected.getTime()) && selected > today) {
        next.date = "Future date is not allowed";
      }
    }
    if (!formGalleryType.trim()) next.galleryType = "Gallery type is required";
    const hasImage =
      formImages.length > 0 || (editTarget ? formExistingImageUrls.length > 0 : false);
    if (!hasImage) next.image = "At least one image is required";
    setFieldErrors(next);
    if (Object.keys(next).length > 0) {
      drawerBodyRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }
    return Object.keys(next).length === 0;
  };

  const normalizeSingleSpace = (value: string): string =>
    value
      .replace(/\s+/g, " ")
      .replace(/^\s+/, "");

  const handlePickImages = async (files: FileList | null) => {
    if (!files?.length) return;
    const allPicked = Array.from(files);
    const picked = allPicked.filter((file) => isStrictlyImageFile(file));
    if (picked.length !== allPicked.length) {
      setFieldErrors((prev) => ({
        ...prev,
        image:
          "Only image files are allowed (jpg, jpeg, png, webp, gif, bmp, svg, avif). PDFs and other file types are not allowed.",
      }));
    }
    if (!picked.length) return;
    const croppedFiles: File[] = [];
    for (const file of picked) {
      const cropped = await requestCrop(file);
      if (cropped) croppedFiles.push(cropped);
    }
    if (!croppedFiles.length) return;
    setFormImages((prev) => [...prev, ...croppedFiles]);
    if (fieldErrors.image) setFieldErrors((prev) => ({ ...prev, image: undefined }));
  };

  const removeImageAt = (index: number) => {
    setFormImages((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingImageAt = (index: number) => {
    setFormExistingImageUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const clearAllImages = () => {
    setFormImages([]);
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("title", formTitle.trim());
      fd.append("date", formDate.trim());
      fd.append("galleryType", formGalleryType.trim());
      // Backend edit/create API accepts repeated `images` keys for multi-upload.
      formImages.forEach((file) => fd.append("images", file));

      if (editTarget) {
        const existingImages = [...formExistingImageUrls];
        const removeImages = initialExistingImageUrls.filter(
          (url) => !formExistingImageUrls.includes(url)
        );
        fd.append("existingImages", JSON.stringify(existingImages));
        fd.append("removeImages", JSON.stringify(removeImages));
        await editGalleryItem(editTarget.id, fd);
        toast.success("Gallery updated successfully");
      } else {
        await createGalleryItem(fd);
        toast.success("Gallery created successfully");
      }
      setDrawerOpen(false);
      setFormImages([]);
      setFormExistingImageUrls([]);
      setInitialExistingImageUrls([]);
      await resetAdminListSearchAfterAction(
        { search, setSearch, setPage },
        () => fetchGallery({ silent: true })
      );
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        router.push("/login");
        return;
      }
      if (axios.isAxiosError(err)) {
        const apiMsg = extractApiMessageFromBody(err.response?.data);
        if (isGalleryNameAlreadyExistsError(apiMsg, err.response?.status)) {
          setFieldErrors((p) => ({
            ...p,
            title: GALLERY_NAME_DUPLICATE_FIELD_MESSAGE,
          }));
          drawerBodyRef.current?.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        toast.error(formatApiError(err));
      } else {
        toast.error("Failed to save gallery");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (row: GalleryRow) => {
    if (isTogglingStatus) return;
    setIsTogglingStatus(true);
    try {
      const nextStatus = row.status === "active" ? "inactive" : "active";
      const payload = await updateGalleryStatus(row.id, { status: nextStatus });
      const responseData =
        payload && typeof payload === "object" && (payload as Record<string, unknown>).data
          ? ((payload as Record<string, unknown>).data as Record<string, unknown>)
          : null;
      const updatedStatus =
        responseData && "is_active" in responseData
          ? parseGalleryItem(responseData).status
          : nextStatus;
      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: updatedStatus } : r)));
      await resetAdminListSearchAfterAction(
        { search, setSearch, setPage },
        () => fetchGallery({ silent: true })
      );
      toast.success("Gallery status updated");
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        router.push("/login");
        return;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Failed to update gallery status");
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const handleDeleteGallery = async (row: GalleryRow) => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteGalleryItem(row.id);
      toast.success("Gallery deleted successfully");
      await resetAdminListSearchAfterAction(
        { search, setSearch, setPage },
        () => fetchGallery({ silent: true })
      );
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        router.push("/login");
        return;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Failed to delete gallery");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!pendingStatusRow) return;
    await handleToggleStatus(pendingStatusRow);
    setPendingStatusRow(null);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteRow) return;
    await handleDeleteGallery(pendingDeleteRow);
    setPendingDeleteRow(null);
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesSearch =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.createdOn.includes(q) ||
        r.status.toLowerCase().includes(q);
      const matchesStatus = !filtersApplied.status || r.status === filtersApplied.status;
      const matchesGalleryType =
        !filtersApplied.galleryType ||
        r.galleryType.toLowerCase() === filtersApplied.galleryType.toLowerCase();
      const matchesDate = !filtersApplied.date || r.createdOn === filtersApplied.date;
      return matchesSearch && matchesStatus && matchesGalleryType && matchesDate;
    });
  }, [filtersApplied, rows, search]);

  const filtersActive =
    !!filtersApplied.status || !!filtersApplied.galleryType || !!filtersApplied.date;

  const sortedRows = useMemo(() => {
    const data = [...filteredRows];
    if (sortKey === "title") {
      const collator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });
      data.sort((a, b) => {
        const cmp = collator.compare(a.title, b.title);
        return sortDir === "asc" ? cmp : -cmp;
      });
      return data;
    }

    data.sort((a, b) => {
      const ta = Date.parse(a.createdOn) || 0;
      const tb = Date.parse(b.createdOn) || 0;
      if (tb !== ta) return tb - ta;
      return b.id.localeCompare(a.id, undefined, { numeric: true });
    });
    return data;
  }, [filteredRows, sortDir, sortKey]);

  const totalItems = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const pageRows = sortedRows.slice(startIndex, startIndex + pageSize);
  const displayUploadItems = [
    ...formExistingImageUrls.map((url, idx) => ({ kind: "existing" as const, url, idx })),
    ...imagePreviewUrls.map((url, idx) => ({ kind: "new" as const, url, idx })),
  ];

  const handleExportExcel = async () => {
    if (!ensureAdminExportHasData(sortedRows.length)) return;

    const toastId = toast.loading("Exporting gallery...");
    try {
      const exportRows = sortedRows.map((row, idx) => ({
        "S.No": idx + 1,
        Title: row.title || "",
        "Gallery Type": row.galleryType || "",
        Status: row.status === "active" ? "Active" : "Inactive",
        "Image Count": row.imageUrls.length,
      }));

      const XLSX = await import("xlsx");
      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Gallery");
      const safeDate = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `gallery-${safeDate}.xlsx`);

      toast.update(toastId, {
        render: "Gallery exported successfully",
        type: "success",
        isLoading: false,
        autoClose: 2000,
      });
    } catch {
      toast.update(toastId, {
        render: "Export failed. Please try again.",
        type: "error",
        isLoading: false,
        autoClose: 2500,
      });
    }
  };

  const activeFilterCount =
    (filtersApplied.status ? 1 : 0) +
    (filtersApplied.galleryType ? 1 : 0) +
    (filtersApplied.date ? 1 : 0);

  const galleryFilterPanel = (
    <AdminFilterShell
      showButton={false}
      open={filtersOpen}
      onOpenChange={(open) => {
        setFiltersOpen(open);
        if (open) setFiltersDraft(filtersApplied);
      }}
      activeFilterCount={activeFilterCount}
      isActive={filtersActive}
      title="Gallery Filters"
      onClear={() => {
        setFiltersDraft(EMPTY_GALLERY_FILTERS);
        setFiltersApplied(EMPTY_GALLERY_FILTERS);
        setPage(1);
        setFiltersOpen(false);
      }}
      onApply={() => {
        setFiltersApplied(filtersDraft);
        setPage(1);
        setFiltersOpen(false);
      }}
    >
      <FilterGrid>
        <FilterField label="Status">
          <SingleSelectDropdown
            className="w-full min-w-0"
            label="Status"
            value={filtersDraft.status}
            onChange={(v) =>
              setFiltersDraft((prev) => ({
                ...prev,
                status: v === "active" || v === "inactive" ? v : "",
              }))
            }
            options={STATUS_FILTER_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            searchable
            listScroll="short"
            labelClassName="mb-1 block text-[12px] font-medium normal-case tracking-wide text-slate-600 dark:text-gray-400"
          />
        </FilterField>
        <FilterField label="Gallery Type">
          <SingleSelectDropdown
            className="w-full min-w-0"
            label="Gallery Type"
            value={filtersDraft.galleryType}
            onChange={(v) => setFiltersDraft((prev) => ({ ...prev, galleryType: v }))}
            options={GALLERY_TYPE_DROPDOWN_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            searchable
            searchPlaceholder="Search gallery type..."
            listScroll="short"
            labelClassName="mb-1 block text-[12px] font-medium normal-case tracking-wide text-slate-600 dark:text-gray-400"
          />
        </FilterField>
        <FilterField label="Date">
          <input
            type="date"
            value={filtersDraft.date}
            onChange={(e) =>
              setFiltersDraft((prev) => ({
                ...prev,
                date: e.target.value,
              }))
            }
            className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]"
          />
        </FilterField>
      </FilterGrid>
    </AdminFilterShell>
  );

  const stats = useMemo(() => {
    const active = rows.filter((r) => r.status === "active").length;
    return buildTotalActiveInactiveStats({
      totalLabel: "Total Galleries",
      totalIcon: Images,
      total: rows.length,
      active,
      inactive: rows.length - active,
    });
  }, [rows]);

  return (
    <>
      {cropModal}
      <PortalPage>
        <PortalListPage
          bannerStats={portalStatCardsToBannerStats(stats)}
        breadcrumbLabel="Gallery"
        title="Gallery"
        subtitle="Manage photo galleries by type"
        search={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder="Search gallery"
        onExport={handleExportExcel}
        onAdd={openAdd}
        showAdd={canGallery("add")}
        addLabel="Add Gallery"
        showFilters
        filtersOpen={filtersOpen}
        onFiltersClick={() => setFiltersOpen((v) => !v)}
        filtersActive={filtersActive}
        activeFilterCount={activeFilterCount}
        filterPanel={galleryFilterPanel}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={totalItems}
        startIndex={startIndex}
        pageItemCount={pageRows.length}
        paginationDisabled={listLoading}
      >
        {listLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
            Loading gallery records…
          </p>
        ) : (
          <GalleryCategoryTable
            rows={pageRows}
            startIndex={startIndex}
            sortKey={sortKey}
            sortDir={sortDir}
            onSortChange={(next) => {
              setPage(1);
              setSortKey(next.key);
              setSortDir(next.dir);
            }}
            onView={openView}
            onEdit={canGallery("update") ? openEdit : undefined}
            onDelete={canGallery("delete") ? setPendingDeleteRow : undefined}
            onToggleStatus={canGallery("update") ? setPendingStatusRow : undefined}
            actionsDisabled={detailLoading}
          />
        )}
      </PortalListPage>
      </PortalPage>

      {overlayPortalReady
        ? createPortal(
            <>
              <div
                className={cn("fixed inset-0 z-50", drawerOpen ? "pointer-events-auto" : "pointer-events-none")}
                aria-hidden={!drawerOpen}
              >
        <div
          className={cn("absolute inset-0 bg-black/50 transition-opacity duration-300", drawerOpen ? "opacity-100" : "opacity-0")}
          onClick={() => {
            if (!saving) setDrawerOpen(false);
          }}
        />
        <aside
          className={cn(
            "absolute right-0 top-0 flex h-dvh max-h-dvh w-full flex-col overflow-x-hidden border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[560px]",
            drawerOpen ? "translate-x-0" : "translate-x-full"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
              {editTarget ? "Edit Gallery" : "Add Gallery"}
            </h2>
            <Button variant="icon" onClick={() => setDrawerOpen(false)} aria-label="Close" disabled={saving}>
              <FiX className="h-5 w-5" />
            </Button>
          </div>
          <div
            ref={drawerBodyRef}
            aria-busy={saving}
            className={cn(
              "min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 [scrollbar-gutter:stable]",
              saving && "pointer-events-none select-none opacity-[0.88]"
            )}
          >
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                value={formTitle}
                onChange={(e) => {
                  const next = normalizeSingleSpace(e.target.value);
                  setFormTitle(next);
                  const nextTitleError = getGalleryTitleValidationError(next);
                  setFieldErrors((p) => ({ ...p, title: nextTitleError }));
                }}
                className={cn(
                  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                  fieldErrors.title && "border-red-500 focus:border-red-500 focus:ring-red-500"
                )}
                placeholder="Enter title"
              />
              {fieldErrors.title ? (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{fieldErrors.title}</p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <SingleSelectDropdown
                  label="Gallery Type"
                  required
                  value={formGalleryType}
                  labelClassName="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  onChange={(v) => {
                    setFormGalleryType(v);
                    if (fieldErrors.galleryType) {
                      setFieldErrors((p) => ({ ...p, galleryType: undefined }));
                    }
                  }}
                  options={GALLERY_TYPE_DROPDOWN_OPTIONS}
                  searchable
                  searchPlaceholder="Search gallery type..."
                  listScroll="short"
                  dropdownPosition="viewport"
                  variant="form"
                  className="w-full [&>button]:h-[41px]"
                  errorMessage={fieldErrors.galleryType || undefined}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    setFormDate(nextDate);
                    const selected = nextDate ? new Date(`${nextDate}T00:00:00`) : null;
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const nextError =
                      selected && !Number.isNaN(selected.getTime()) && selected > today
                        ? "Future date is not allowed"
                        : undefined;
                    if (fieldErrors.date || nextError) {
                      setFieldErrors((p) => ({ ...p, date: nextError }));
                    }
                  }}
                  className={cn(
                    "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                    fieldErrors.date && "border-red-500 focus:border-red-500 focus:ring-red-500"
                  )}
                />
                {fieldErrors.date ? (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{fieldErrors.date}</p>
                ) : null}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Images (crop to {dimensionLabel}) <span className="text-red-500">*</span>
              </label>
              <div className="rounded-lg border-2 border-dashed border-[#5b9bd5] bg-[#f2f2f2] p-3 transition-colors hover:bg-[#ececec] dark:bg-gray-900/60 dark:hover:bg-gray-900">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    void handlePickImages(e.target.files);
                    if (imageInputRef.current) imageInputRef.current.value = "";
                  }}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  <FiUploadCloud size={14} />
                  Upload images
                </button>
                {displayUploadItems.length ? (
                  <>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {displayUploadItems.map((item, idx) => (
                        <div key={`${item.kind}-${item.url}-${idx}`} className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              if (item.kind === "new") removeImageAt(item.idx);
                              else removeExistingImageAt(item.idx);
                            }}
                            className="absolute -left-1 -top-1 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white shadow hover:bg-red-700"
                            aria-label={`Remove image ${idx + 1}`}
                          >
                            <FiX size={12} />
                          </button>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block"
                            aria-label={`Open image ${idx + 1} in new tab`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.url}
                              alt={`Preview ${idx + 1}`}
                              className="h-20 w-full rounded-md object-cover ring-1 ring-gray-200 transition-opacity hover:opacity-90 dark:ring-gray-700"
                            />
                          </a>
                        </div>
                      ))}
                    </div>
                    {displayUploadItems.length ? (
                      <div className="mt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            clearAllImages();
                            setFormExistingImageUrls([]);
                          }}
                          className="text-xs font-medium text-red-600 underline underline-offset-2 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                        >
                          Remove all
                        </button>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
              {fieldErrors.image ? (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{fieldErrors.image}</p>
              ) : null}
            </div>
          </div>
          <div className="border-t border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDrawerOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </aside>
      </div>

              <div
                className={cn("fixed inset-0 z-50", viewTarget ? "pointer-events-auto" : "pointer-events-none")}
                aria-hidden={!viewTarget}
              >
        <div
          className={cn("absolute inset-0 bg-black/50 transition-opacity duration-300", viewTarget ? "opacity-100" : "opacity-0")}
          onClick={() => setViewTarget(null)}
        />
        <aside
          className={cn(
            "absolute right-0 top-0 flex h-dvh max-h-dvh w-full flex-col overflow-x-hidden border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[520px]",
            viewTarget ? "translate-x-0" : "translate-x-full"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">View Gallery</h2>
            <Button variant="icon" onClick={() => setViewTarget(null)} aria-label="Close">
              <FiX className="h-5 w-5" />
            </Button>
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 text-[14px] [&_*]:!text-[14px]">
            <div>
              <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Title</p>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                {viewTarget?.title ?? "—"}
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Date</p>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                {formatDateToDdMmYyyy(viewTarget?.createdOn ?? "—")}
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Gallery Type</p>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                {viewTarget?.galleryType || "—"}
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Images</p>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                {viewTarget?.imageUrls?.length ? (
                  <div className="grid grid-cols-2 gap-2">
                    {viewTarget.imageUrls.map((url, idx) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={`${viewTarget.id}-img-${idx}`}
                        src={url}
                        alt={`${viewTarget.title} ${idx + 1}`}
                        className="h-28 w-full rounded-md object-cover"
                      />
                    ))}
                  </div>
                ) : (
                  "—"
                )}
              </div>
            </div>
          </div>
          <div className="border-t border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setViewTarget(null)}>
                Close
              </Button>
            </div>
          </div>
        </aside>
      </div>
            </>,
            document.body,
          )
        : null}

      <ConfirmActionModal
        open={!!pendingStatusRow}
        title={
          pendingStatusRow?.status === "active"
            ? "Deactivate gallery item?"
            : "Activate gallery item?"
        }
        description={
          pendingStatusRow ? (
            <span>
              Are you sure you want to{" "}
              {pendingStatusRow.status === "active" ? "deactivate" : "activate"}{" "}
              <span className="font-semibold">{pendingStatusRow.title}</span>?
            </span>
          ) : null
        }
        cancelLabel="No"
        confirmLabel={
          pendingStatusRow?.status === "active"
            ? "Yes, Deactivate"
            : "Yes, Activate"
        }
        confirmVariant={pendingStatusRow?.status === "active" ? "danger" : "primary"}
        onCancel={() => {
          if (isTogglingStatus) return;
          setPendingStatusRow(null);
        }}
        onConfirm={handleConfirmToggleStatus}
        isLoading={isTogglingStatus}
        loadingConfirmLabel="Saving..."
      />

      <ConfirmActionModal
        open={!!pendingDeleteRow}
        title="Delete gallery item?"
        description={
          pendingDeleteRow ? (
            <span>
              Are you sure you want to delete{" "}
              <span className="font-semibold">{pendingDeleteRow.title}</span>?
              <br />
              You won't be able to revert this.
            </span>
          ) : null
        }
        cancelLabel="No"
        confirmLabel="Yes, Delete"
        confirmVariant="danger"
        onCancel={() => {
          if (isDeleting) return;
          setPendingDeleteRow(null);
        }}
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
        loadingConfirmLabel="Deleting..."
      />
    </>
  );
}
