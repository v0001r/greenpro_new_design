"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import {
  FiChevronDown,
  FiChevronUp,
  FiFileText,
  FiTrash2,
  FiUploadCloud,
  FiX,
} from "react-icons/fi";
import { toast } from "@/lib/toast";
import { CategoryStatusSwitch } from "@/components/admin/CategoryStatusSwitch";
import { Button } from "@/components/ui/Button";
import { ClampedReadMoreCell } from "@/components/ui/ClampedReadMoreCell";
import RichTextEditor from "@/components/ui/RichTextEditor";
import { MultiSelectFilter } from "@/components/ui/filters/MultiSelectFilter";
import { DatePickerField } from "@/components/ui/DatePickerField";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { Switch } from "@/components/ui/Switch";
import { PortalListToolbar } from "@/components/portal/portal-list-toolbar";
import { PageBanner } from "@/components/ds/page-banner";
import { EmbeddedFilterPanel, FilterField, FilterGrid } from "@/components/ds/filter-panel";
import { PortalPage } from "@/components/portal/portal-page";
import { PortalPagination } from "@/components/portal/portal-pagination";
import { buildTotalActiveInactiveStats, portalStatCardsToBannerStats } from "@/lib/portalStatCards";
import { FileText } from "lucide-react";
import {
  api,
  clearStoredTokens,
  getPublicApiBaseUrl,
  getStoredToken,
  patchMultipart,
  postMultipart,
  setAuthToken,
} from "@/lib/api";
import { extractApiMessageFromBody, formatApiError } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import { cn } from "@/lib/cn";
import { ImageCropModal } from "@/components/summit/ImageCropModal";
import { PortalActionCell, PortalRowActions, PortalStatusCell } from "@/components/portal/portal-actions";
import {
  PortalTableCard,
  PortalTableFooter,
  PortalTableHead,
  PortalTableIndexCell,
  PortalTableRow,
  PortalTableTh,
  PortalTableWrap,
} from "@/components/portal/portal-table";
import { useDashboardScrollLock } from "@/hooks/useDashboardScrollLock";
import { useModuleActions } from "@/hooks/useModuleActions";
import {
  HERO_BANNER_CROP_ASPECT,
  HERO_BANNER_CROP_HEIGHT,
  HERO_BANNER_CROP_WIDTH,
} from "@/lib/heroBannerCrop";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";
import {
  isStandardDocumentFileAllowed,
  STANDARD_DOCUMENT_ACCEPT_STRING,
  STANDARD_DOCUMENT_USER_MESSAGE,
} from "@/lib/standardDocumentUpload";

type ArticleRow = {
  id: string;
  sNo?: number;
  title: string;
  description: string;
  date: string;
  imageUrl: string | null;
  pdfUrl: string | null;
  url: string;
  externalUrlEnabled: boolean;
  status: "active" | "inactive";
};

type ArticleFieldErrors = {
  title?: string;
  date?: string;
  url?: string;
  description?: string;
  image?: string;
  pdf?: string;
};

type ArticleSortKey = "title" | null;
type ArticleSortDir = "asc" | "desc";

const ARTICLE_TITLE_MIN_LENGTH = 3;
const ARTICLE_TITLE_MAX_LENGTH = 150;
const ARTICLE_URL_MAX_LENGTH = 2048;
const ARTICLE_DESCRIPTION_MAX_PLAIN = 5000;

const ARTICLE_TITLE_DUPLICATE_FIELD_MESSAGE = "Article name already exists";

/** API often returns 409 or a body like "Article title already exists" / "already exists" on create/edit. */
function isArticleTitleAlreadyExistsError(message: string, httpStatus?: number): boolean {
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
    /\barticle\b/.test(m) ||
    /\btitle\b/.test(m) ||
    /\bname\b/.test(m) ||
    /\bslug\b/.test(m)
  );
}

const isRichTextEffectivelyEmpty = (value: string): boolean => {
  const plain = value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length === 0;
};

const parseRichTextHtml = (value: string): string => {
  const raw = String(value ?? "");
  if (!raw.trim()) return "";
  if (typeof window === "undefined") return raw;
  try {
    const doc = new DOMParser().parseFromString(raw, "text/html");
    doc.querySelectorAll<HTMLElement>("*").forEach((el) => {
      const alignFromStyle = (el.style.textAlign || "").trim().toLowerCase();
      const alignFromData = String(el.getAttribute("data-gp-align-value") ?? "")
        .trim()
        .toLowerCase();
      const align =
        alignFromStyle || (alignFromData === "left" || alignFromData === "center" || alignFromData === "right" || alignFromData === "justify" ? alignFromData : "");
      if (align) {
        el.style.textAlign = align;
      }
    });
    return doc.body.innerHTML;
  } catch {
    return raw;
  }
};

const getUrlValidationError = (value: string): string | undefined => {
  const url = value.trim();
  if (!url) return "URL is required";
  if (url.length > ARTICLE_URL_MAX_LENGTH) {
    return `Maximum ${ARTICLE_URL_MAX_LENGTH} characters are allowed in the URL.`;
  }
  if (/\s/.test(url)) return "Spaces are not allowed in URL";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "URL must start with http:// or https://";
    }
  } catch {
    return "Enter a valid URL";
  }
  return undefined;
};

const stripHtmlToPlainText = (value: string): string => {
  const raw = String(value ?? "");
  if (!raw.trim()) return "";
  if (typeof window === "undefined") {
    return raw.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }
  try {
    const doc = new DOMParser().parseFromString(raw, "text/html");
    return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim();
  } catch {
    return raw.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }
};

function stripImagesFromRichHtml(value: string): string {
  const raw = String(value ?? "");
  if (!raw || !raw.includes("<img")) return raw;
  try {
    const doc = new DOMParser().parseFromString(raw, "text/html");
    doc.querySelectorAll("img").forEach((img) => img.remove());
    return doc.body.innerHTML;
  } catch {
    return raw.replace(/<img\b[^>]*>/gi, "");
  }
}

/** Normalize article row `date` to YYYY-MM-DD for comparison with `<input type="date" />`. */
function getIsoDateFromArticle(row: ArticleRow): string | null {
  const raw = String(row.date ?? "").trim();
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  if (/^\d{2}-\d{2}-\d{4}$/.test(raw)) {
    const [dd, mm, yyyy] = raw.split("-");
    return `${yyyy}-${mm}-${dd}`;
  }
  const d = new Date(raw.includes("T") ? raw : `${raw}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const yyyy = String(d.getFullYear());
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

const toDdMmYyyy = (value: string): string => {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return raw;
  const [, yyyy, mm, dd] = match;
  return `${dd}-${mm}-${yyyy}`;
};

const isPdfFile = (file: File): boolean => isStandardDocumentFileAllowed(file);

const isImageFile = (file: File): boolean => file.type.toLowerCase().startsWith("image/");

const formatExportDate = (value: string): string => {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  // Keep already formatted dd-mm-yyyy.
  if (/^\d{2}-\d{2}-\d{4}$/.test(raw)) return raw;
  // Convert yyyy-mm-dd to dd-mm-yyyy.
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [yyyy, mm, dd] = raw.split("-");
    return `${dd}-${mm}-${yyyy}`;
  }
  const d = new Date(raw.includes("T") ? raw : `${raw}T00:00:00`);
  if (Number.isNaN(d.getTime())) return raw;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = String(d.getFullYear());
  return `${dd}-${mm}-${yyyy}`;
};

export default function ArticlesPage() {
  const { can: canArticle } = useModuleActions("articles");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [rows, setRows] = React.useState<ArticleRow[]>([]);
  const [sortKey, setSortKey] = React.useState<ArticleSortKey>(null);
  const [sortDir, setSortDir] = React.useState<ArticleSortDir>("asc");
  const [filtersOpen, setFiltersOpen] = React.useState(false);

  const [statusFilterDraft, setStatusFilterDraft] = React.useState<Array<"active" | "inactive">>([]);
  const [statusFilterApplied, setStatusFilterApplied] = React.useState<Array<"active" | "inactive">>(
    [],
  );
  const [dateFilterDraft, setDateFilterDraft] = React.useState("");
  const [dateFilterApplied, setDateFilterApplied] = React.useState("");

  const [listLoading, setListLoading] = React.useState(true);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [pendingStatusRow, setPendingStatusRow] = React.useState<ArticleRow | null>(null);
  const [pendingDeleteRow, setPendingDeleteRow] = React.useState<ArticleRow | null>(null);
  const [pendingExternalUrlToggle, setPendingExternalUrlToggle] = React.useState<boolean | null>(null);
  const [editTarget, setEditTarget] = React.useState<ArticleRow | null>(null);
  const [viewTarget, setViewTarget] = React.useState<ArticleRow | null>(null);
  const [descriptionPopupRow, setDescriptionPopupRow] = React.useState<ArticleRow | null>(null);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [formTitle, setFormTitle] = React.useState("");
  const [formDescription, setFormDescription] = React.useState("");
  const [formDate, setFormDate] = React.useState("");
  const [formUrl, setFormUrl] = React.useState("");
  const [formExternalUrlEnabled, setFormExternalUrlEnabled] = React.useState(false);
  const [formImage, setFormImage] = React.useState<File | null>(null);
  const [formExistingImageUrl, setFormExistingImageUrl] = React.useState<string | null>(null);
  const [formPdf, setFormPdf] = React.useState<File | null>(null);
  const [formExistingPdfUrl, setFormExistingPdfUrl] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<ArticleFieldErrors>({});
  const pageSize = 10;
  const [overlayPortalReady, setOverlayPortalReady] = React.useState(false);

  React.useEffect(() => {
    setOverlayPortalReady(true);
  }, []);

  React.useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, saving]);

  const imageInputRef = React.useRef<HTMLInputElement | null>(null);
  const pdfInputRef = React.useRef<HTMLInputElement | null>(null);
  const articleFormScrollRef = React.useRef<HTMLDivElement | null>(null);
  const [articleCropPreview, setArticleCropPreview] = React.useState<{
    src: string;
    fileName: string;
  } | null>(null);

  const scrollToFirstArticleError = React.useCallback((errors: ArticleFieldErrors) => {
    const formEl = document.getElementById("article-form");
    if (!formEl) return;
    const order: Array<keyof ArticleFieldErrors> = [
      "title",
      "date",
      "url",
      "image",
      "pdf",
      "description",
    ];
    const selectors: Record<keyof ArticleFieldErrors, string> = {
      title: "#article-title",
      date: "#article-date",
      url: "#article-url",
      image: "#article-image-area",
      pdf: "#article-pdf-area",
      description: "#article-description",
    };
    const firstIndex = order.findIndex((k) => Boolean(errors[k]));
    if (firstIndex < 0) return;
    requestAnimationFrame(() => {
      const keyWithExistingTarget = order
        .slice(firstIndex)
        .find((k) => Boolean(errors[k]) && !!formEl.querySelector<HTMLElement>(selectors[k]));
      const target = keyWithExistingTarget
        ? formEl.querySelector<HTMLElement>(selectors[keyWithExistingTarget])
        : formEl.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (!target) return;
      const scrollContainer = articleFormScrollRef.current;
      if (scrollContainer) {
        const containerRect = scrollContainer.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        const top = scrollContainer.scrollTop + (targetRect.top - containerRect.top) - 24;
        scrollContainer.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      }
      try {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch {}
      try {
        target.focus?.();
      } catch {}
    });
  }, []);

  const previewObjectUrl = React.useMemo(() => {
    if (!formImage) return null;
    try {
      return URL.createObjectURL(formImage);
    } catch {
      return null;
    }
  }, [formImage]);

  React.useEffect(() => {
    return () => {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    };
  }, [previewObjectUrl]);

  const pdfPreviewObjectUrl = React.useMemo(() => {
    if (!formPdf) return null;
    try {
      return URL.createObjectURL(formPdf);
    } catch {
      return null;
    }
  }, [formPdf]);

  React.useEffect(() => {
    return () => {
      if (pdfPreviewObjectUrl) URL.revokeObjectURL(pdfPreviewObjectUrl);
    };
  }, [pdfPreviewObjectUrl]);

  const toRenderableImageUrl = (raw: string): string => {
    if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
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
    const raw = String(value ?? "").trim();
    if (!raw) return null;
    // Common upload path variants
    if (raw.startsWith("/uploads/")) return toRenderableImageUrl(raw);
    if (raw.startsWith("uploads/")) return toRenderableImageUrl(`/${raw}`);
    // Backend can return article_image as `articles/<file>`; map it to `/uploads/articles/<file>`.
    if (raw.startsWith("articles/")) return toRenderableImageUrl(`/uploads/${raw}`);
    if (raw.startsWith("/articles/")) return toRenderableImageUrl(`/uploads${raw}`);
    // Some APIs return only the filename for article image.
    if (!raw.includes("/") && /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(raw)) {
      return toRenderableImageUrl(`/uploads/articles/${raw}`);
    }
    return toRenderableImageUrl(raw);
  };

  const parseArticleItem = (raw: unknown, idx = 0): ArticleRow => {
    const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
    const idRaw = r.id ?? r._id;
    const id = idRaw != null && String(idRaw).trim() ? String(idRaw) : `article-${idx}`;
    const sNo = Number(r.s_no ?? idx + 1);
    const title = String(r.title ?? "").trim();
    const description = String(r.description ?? "").trim();
    const date = String(r.date ?? r.export_date ?? r.exportDate ?? "").trim();
    const imageUrl =
      normalizeImageUrl(r.image) ??
      normalizeImageUrl(r.article_image) ??
      normalizeImageUrl(r.articleImage) ??
      normalizeImageUrl(r.image_url) ??
      normalizeImageUrl(r.imageUrl);
    const pdfUrl =
      normalizeImageUrl(r.file) ??
      normalizeImageUrl(r.pdf) ??
      normalizeImageUrl(r.pdf_url) ??
      normalizeImageUrl(r.pdfUrl) ??
      normalizeImageUrl(r.document) ??
      normalizeImageUrl(r.document_url) ??
      normalizeImageUrl(r.documentUrl);
    const url = String(r.url ?? "").trim();
    const externalUrlRaw =
      r.external_url ??
      r.externalUrl ??
      r.is_external_url ??
      r.isExternalUrl ??
      r.is_external ??
      r.isExternal;
    const externalUrlEnabled =
      externalUrlRaw === 1 ||
      externalUrlRaw === "1" ||
      externalUrlRaw === true ||
      String(externalUrlRaw).toLowerCase() === "true" ||
      String(externalUrlRaw).toLowerCase() === "yes" ||
      String(externalUrlRaw).toLowerCase() === "external" ||
      Boolean(url);
    const activeRaw = r.is_active ?? r.status;
    const status =
      activeRaw === 0 ||
      activeRaw === "0" ||
      activeRaw === false ||
      String(activeRaw).toLowerCase() === "inactive"
        ? "inactive"
        : "active";
    return { id, sNo, title, description, date, imageUrl, pdfUrl, url, externalUrlEnabled, status };
  };

  const parseArticleList = (payload: unknown): ArticleRow[] => {
    const extractRows = (value: unknown, depth = 0): unknown[] => {
      if (Array.isArray(value)) return value;
      if (!value || typeof value !== "object" || depth > 4) return [];
      const obj = value as Record<string, unknown>;

      const directArrayKeys = ["data", "items", "rows", "list", "results", "records"] as const;
      for (const key of directArrayKeys) {
        if (Array.isArray(obj[key])) return obj[key] as unknown[];
      }

      const nestedObjectKeys = ["data", "result", "payload"] as const;
      for (const key of nestedObjectKeys) {
        const rows = extractRows(obj[key], depth + 1);
        if (rows.length) return rows;
      }

      const hasArticleShape =
        Object.prototype.hasOwnProperty.call(obj, "title") ||
        Object.prototype.hasOwnProperty.call(obj, "description") ||
        Object.prototype.hasOwnProperty.call(obj, "date");
      if (hasArticleShape) return [obj];

      return [];
    };

    const list = extractRows(payload);
    return list.map((it, idx) => parseArticleItem(it, idx));
  };

  const fetchArticles = React.useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setListLoading(true);
    try {
      const token = getStoredToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
      const { data } = await api.get<unknown>("/admin/articles/list", { headers });
      setRows(parseArticleList(data));
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        return;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      setRows([]);
    } finally {
      if (!opts?.silent) setListLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  useDashboardScrollLock(drawerOpen || !!viewTarget);

  const fetchArticleById = async (id: string): Promise<ArticleRow | null> => {
    try {
      const token = getStoredToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
      const { data } = await api.get<unknown>(`/admin/articles/${encodeURIComponent(id)}`, { headers });
      const item =
        data && typeof data === "object" && (data as Record<string, unknown>).data
          ? (data as Record<string, unknown>).data
          : data;
      return parseArticleItem(item);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        return null;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Failed to fetch article details");
      return null;
    }
  };

  const openAdd = () => {
    setEditTarget(null);
    setFormTitle("");
    setFormDescription("");
    setFormDate("");
    setFormUrl("");
    setFormExternalUrlEnabled(false);
    setFormImage(null);
    setFormExistingImageUrl(null);
    setFormPdf(null);
    setFormExistingPdfUrl(null);
    setFieldErrors({});
    setDrawerOpen(true);
  };

  const openEdit = async (row: ArticleRow) => {
    setDetailLoading(true);
    const detail = await fetchArticleById(row.id);
    setDetailLoading(false);
    if (!detail) return;
    setEditTarget(detail);
    setFormTitle(detail.title);
    setFormDescription(detail.description);
    setFormDate(detail.date);
    setFormUrl(detail.url);
    setFormExternalUrlEnabled(detail.externalUrlEnabled);
    setFormImage(null);
    setFormExistingImageUrl(detail.imageUrl);
    setFormPdf(null);
    setFormExistingPdfUrl(detail.pdfUrl);
    setFieldErrors({});
    setDrawerOpen(true);
  };

  const openView = async (row: ArticleRow) => {
    setDetailLoading(true);
    const detail = await fetchArticleById(row.id);
    setDetailLoading(false);
    if (!detail) return;
    setViewTarget(detail);
  };

  const validateForm = (): boolean => {
    const next: ArticleFieldErrors = {};
    const title = formTitle.trim();
    const date = formDate.trim();
    const url = formUrl.trim();
    const parsedDescription = parseRichTextHtml(formDescription);
    const descriptionEmpty = isRichTextEffectivelyEmpty(parsedDescription);

    if (!title) next.title = "Title is required";
    else if (title.length < ARTICLE_TITLE_MIN_LENGTH) {
      next.title = `Minimum ${ARTICLE_TITLE_MIN_LENGTH} characters are required`;
    }
    else if (/^\d+$/.test(title)) {
      next.title = "Article name should not contain only numbers";
    } else if (title.length > ARTICLE_TITLE_MAX_LENGTH) {
      next.title = `Maximum ${ARTICLE_TITLE_MAX_LENGTH} characters are allowed`;
    }

    if (!date) next.date = "Date is required";
    else {
      const selected = new Date(`${date}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (!Number.isNaN(selected.getTime()) && selected > today) {
        next.date = "Future date is not allowed";
      }
    }

    if (formExternalUrlEnabled) {
      const urlError = getUrlValidationError(url);
      if (urlError) next.url = urlError;
    } else if (descriptionEmpty) {
      next.description = "Description is required";
    } else {
      const descPlain = stripHtmlToPlainText(parsedDescription);
      if (descPlain.length > ARTICLE_DESCRIPTION_MAX_PLAIN) {
        next.description = `Maximum ${ARTICLE_DESCRIPTION_MAX_PLAIN} characters are allowed in the description.`;
      }
    }

    if (!formPdf && !formExistingPdfUrl) {
      next.pdf = "PDF file is required";
    }

    if (!formImage && !formExistingImageUrl) {
      next.image = "Image file is required";
    }

    if (formPdf && formPdf.size > 5 * 1024 * 1024) {
      next.pdf = "Maximum PDF size is 5MB.";
    }

    setFieldErrors(next);
    if (Object.keys(next).length > 0) {
      scrollToFirstArticleError(next);
    }
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    setSaving(true);
    try {
      const fd = new FormData();
      const parsedDescription = parseRichTextHtml(formDescription);
      fd.append("title", formTitle.trim());
      if (!formExternalUrlEnabled && !isRichTextEffectivelyEmpty(parsedDescription)) {
        fd.append("description", parsedDescription);
      } else {
        fd.append("description", "");
      }
      fd.append("date", toDdMmYyyy(formDate));
      const externalUrlFlag = formExternalUrlEnabled ? "1" : "0";
      // Send common key variants so backend can persist the toggle state.
      fd.append("external_url", externalUrlFlag);
      fd.append("is_external_url", externalUrlFlag);
      if (formImage) fd.append("image", formImage);
      if (formPdf) fd.append("file", formPdf);
      fd.append("url", formExternalUrlEnabled ? formUrl.trim() : "");
      // Keep status behavior aligned with other pages.
      fd.append("status", editTarget ? editTarget.status : "active");

      if (editTarget) {
        await patchMultipart(`/admin/articles/${encodeURIComponent(editTarget.id)}/edit`, fd);
        toast.success("Article updated successfully");
      } else {
        await postMultipart("/admin/articles/create", fd);
        toast.success("Article created successfully");
      }

      setDrawerOpen(false);
      await resetAdminListSearchAfterAction(
        { search, setSearch, setPage },
        () => fetchArticles({ silent: true })
      );
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        return;
      }
      if (axios.isAxiosError(err)) {
        const apiMsg = extractApiMessageFromBody(err.response?.data);
        if (isArticleTitleAlreadyExistsError(apiMsg, err.response?.status)) {
          const nextErrors: ArticleFieldErrors = {
            ...fieldErrors,
            title: ARTICLE_TITLE_DUPLICATE_FIELD_MESSAGE,
          };
          setFieldErrors(nextErrors);
          scrollToFirstArticleError(nextErrors);
          return;
        }
        toast.error(formatApiError(err));
      } else {
        toast.error("Failed to save article");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (row: ArticleRow) => {
    if (isTogglingStatus) return;
    setIsTogglingStatus(true);
    try {
      const nextStatus = row.status === "active" ? "inactive" : "active";
      const { data } = await api.patch<unknown>(`/admin/articles/${encodeURIComponent(row.id)}/status`, {
        status: nextStatus,
      });
      const payload =
        data && typeof data === "object" && (data as Record<string, unknown>).data
          ? ((data as Record<string, unknown>).data as Record<string, unknown>)
          : null;
      const finalStatus =
        payload && typeof payload.is_active === "boolean"
          ? payload.is_active
            ? "active"
            : "inactive"
          : nextStatus;
      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: finalStatus } : r)));
      await resetAdminListSearchAfterAction(
        { search, setSearch, setPage },
        () => fetchArticles({ silent: true })
      );
      toast.success("Article status updated");
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        return;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Failed to update article status");
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const handleDeleteArticle = async (row: ArticleRow) => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await api.delete(`/admin/articles/${encodeURIComponent(row.id)}`);
      toast.success("Article deleted successfully");
      await resetAdminListSearchAfterAction(
        { search, setSearch, setPage },
        () => fetchArticles({ silent: true })
      );
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        return;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Failed to delete article");
    } finally {
      setIsDeleting(false);
    }
  };

  const statusOptions = React.useMemo(
    () => [
      { value: "active", label: "Active" },
      { value: "inactive", label: "Inactive" },
    ],
    [],
  );

  const handleStatusFilterDraftChange = React.useCallback((v: string[]) => {
    setStatusFilterDraft(v as Array<"active" | "inactive">);
  }, []);

  const handleDateFilterDraftChange = React.useCallback((value: string) => {
    setDateFilterDraft(value);
  }, []);

  const isFiltersFilled = Boolean(statusFilterApplied.length > 0 || dateFilterApplied);
  const activeFilterCount =
    statusFilterApplied.length + (dateFilterApplied.trim() ? 1 : 0);

  const filteredRows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilterApplied.length > 0 && !statusFilterApplied.includes(r.status)) {
        return false;
      }
      if (dateFilterApplied) {
        const iso = getIsoDateFromArticle(r);
        if (!iso || iso !== dateFilterApplied) return false;
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.date.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilterApplied, dateFilterApplied]);

  const sortedRows = React.useMemo(() => {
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
      const ta = Date.parse(a.date) || 0;
      const tb = Date.parse(b.date) || 0;
      if (tb !== ta) return tb - ta;
      const sa = a.sNo ?? 0;
      const sb = b.sNo ?? 0;
      if (sb !== sa) return sb - sa;
      return b.id.localeCompare(a.id, undefined, { numeric: true });
    });
    return data;
  }, [filteredRows, sortKey, sortDir]);

  const totalItems = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const pageRows = sortedRows.slice(startIndex, startIndex + pageSize);

  const uploadPreviewUrl = previewObjectUrl ?? formExistingImageUrl;
  const uploadPdfPreviewUrl = pdfPreviewObjectUrl ?? formExistingPdfUrl;

  const handleExport = () => {
    try {
      if (!ensureAdminExportHasData(sortedRows.length)) return;

      // Match table: search + applied status/date filters + current sort (not a fresh unfiltered list fetch).
      const rowsToExport = sortedRows;

      const header = ["S.No", "Title", "Description", "URL", "Status"];
      const lines = [header.join(",")];
      rowsToExport.forEach((row, idx) => {
        const cells = [
          String(idx + 1),
          row.title,
          row.description,
          row.url,
          row.status,
        ].map((value) => {
          const v = value ?? "";
          if (/[",\n]/.test(v)) {
            return `"${v.replace(/"/g, '""')}"`;
          }
          return v;
        });
        lines.push(cells.join(","));
      });

      const csvContent = lines.join("\r\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `articles-export-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        return;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Failed to export articles");
    }
  };

  const closeArticleCrop = React.useCallback(() => {
    setArticleCropPreview((prev) => {
      if (prev?.src) URL.revokeObjectURL(prev.src);
      return null;
    });
    if (imageInputRef.current) imageInputRef.current.value = "";
  }, []);

  const handleArticleCropComplete = React.useCallback(
    (file: File) => {
      closeArticleCrop();
      setFieldErrors((prev) => ({ ...prev, image: undefined }));
      setFormImage(file);
    },
    [closeArticleCrop]
  );

  React.useEffect(() => {
    return () => {
      if (articleCropPreview?.src) URL.revokeObjectURL(articleCropPreview.src);
    };
  }, [articleCropPreview?.src]);

  const handleArticleImageChange = (files: FileList | null) => {
    const file = files?.[0] ?? null;
    if (!file) {
      setFormImage(null);
      setFieldErrors((prev) => ({ ...prev, image: undefined }));
      return;
    }
    if (!isImageFile(file)) {
      setFormImage(null);
      setFieldErrors((prev) => ({ ...prev, image: "Only image files are accepted." }));
      return;
    }
    setFieldErrors((prev) => ({ ...prev, image: undefined }));
    setArticleCropPreview((prev) => {
      if (prev?.src) URL.revokeObjectURL(prev.src);
      return { src: URL.createObjectURL(file), fileName: file.name };
    });
  };

  const handleArticlePdfChange = (files: FileList | null) => {
    const file = files?.[0] ?? null;
    if (!file) {
      setFormPdf(null);
      return;
    }
    const isPdf = isPdfFile(file);
    const isWithinSize = file.size <= 5 * 1024 * 1024;
    if (!isPdf) {
      setFieldErrors((prev) => ({ ...prev, pdf: STANDARD_DOCUMENT_USER_MESSAGE }));
      if (pdfInputRef.current) pdfInputRef.current.value = "";
      return;
    }
    if (!isWithinSize) {
      setFieldErrors((prev) => ({ ...prev, pdf: "Maximum PDF size is 5MB." }));
      if (pdfInputRef.current) pdfInputRef.current.value = "";
      return;
    }
    setFieldErrors((prev) => ({ ...prev, pdf: undefined }));
    setFormPdf(file);
    setFormExistingPdfUrl(null);
  };

  const handleClearSelectedImage = () => {
    setFormImage(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const handleClearSelectedPdf = () => {
    setFormPdf(null);
    setFormExistingPdfUrl(null);
    if (pdfInputRef.current) pdfInputRef.current.value = "";
  };

  const normalizeSingleSpace = (value: string): string =>
    value
      .replace(/\s+/g, " ")
      .replace(/^\s+/, "")
      .slice(0, ARTICLE_TITLE_MAX_LENGTH);

  const formatDisplayDate = (value: string): string => {
    const raw = String(value ?? "").trim();
    if (!raw || raw === "—") return "—";
    const source = raw.includes("T") ? raw : `${raw}T00:00:00`;
    const d = new Date(source);
    if (Number.isNaN(d.getTime())) return raw;
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = String(d.getFullYear());
    return `${dd}-${mm}-${yyyy}`;
  };

  const toggleSort = (key: "title") => {
    setPage(1);
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDir("asc");
  };

  const SortChevron = ({ k }: { k: "title" }) => (
    <span className="inline-flex shrink-0 text-gray-500 dark:text-gray-400" aria-hidden>
      {sortKey === k && sortDir === "asc" ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
    </span>
  );

  const SortableHeader = ({ label, k }: { label: string; k: "title" }) => (
    <span className="inline-flex items-center gap-1.5">
      <span>{label}</span>
      <SortChevron k={k} />
    </span>
  );

  const openFiltersPanel = () => {
    setStatusFilterDraft(statusFilterApplied);
    setDateFilterDraft(dateFilterApplied);
    setFiltersOpen((prev) => !prev);
  };

  const stats = React.useMemo(() => {
    const active = rows.filter((r) => r.status === "active").length;
    return buildTotalActiveInactiveStats({
      totalLabel: "Total Articles",
      totalIcon: FileText,
      total: rows.length,
      active,
      inactive: rows.length - active,
    });
  }, [rows]);

  return (
    <PortalPage>
      <PageBanner
        title="Articles"
        subtitle="Manage news and resource articles"
        breadcrumb={["Home", "Articles"]}
        stats={portalStatCardsToBannerStats(stats)}
      />

      <PortalTableCard>
        <PortalListToolbar
          title="Articles"
          hidePageHeader
          search={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          showFilters
          filtersActive={isFiltersFilled}
          filtersOpen={filtersOpen}
          activeFilterCount={activeFilterCount}
          onFiltersClick={openFiltersPanel}
          onExport={handleExport}
          onAdd={openAdd}
          showAdd={canArticle("add")}
          addLabel="Add Article"
        />

        <EmbeddedFilterPanel
          open={filtersOpen}
          title="More filters"
          description="Filter articles by status or date."
          onClear={() => {
            setStatusFilterDraft([]);
            setDateFilterDraft("");
            setStatusFilterApplied([]);
            setDateFilterApplied("");
            setFiltersOpen(false);
            setPage(1);
          }}
          onCancel={() => setFiltersOpen(false)}
          onApply={() => {
            setPage(1);
            setStatusFilterApplied(statusFilterDraft);
            setDateFilterApplied(dateFilterDraft);
            setFiltersOpen(false);
          }}
        >
          <FilterGrid className="lg:grid-cols-2">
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
            <FilterField label="Date">
              <DatePickerField
                label="Date"
                value={dateFilterDraft}
                onChange={handleDateFilterDraftChange}
              />
            </FilterField>
          </FilterGrid>
        </EmbeddedFilterPanel>

        <PortalTableWrap minWidth="900px">
          <PortalTableHead>
            {["#", "Title", "Description", "Date", "Status", "Actions"].map((header) => (
              <PortalTableTh
                key={header}
                align={header === "Status" || header === "Actions" ? "center" : "left"}
                className={header === "#" ? "w-14" : undefined}
                onClick={header === "Title" ? () => toggleSort("title") : undefined}
              >
                {header === "Title" ? <SortableHeader label="Title" k="title" /> : header}
              </PortalTableTh>
            ))}
          </PortalTableHead>
          <tbody>
            {listLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
                  Loading article records...
                </td>
              </tr>
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
                  No article records found
                </td>
              </tr>
            ) : (
              pageRows.map((row, idx) => (
                <PortalTableRow key={row.id}>
                  <PortalTableIndexCell index={startIndex + idx} />
                  <td className="px-4 py-3 align-middle font-semibold text-[#1C1C1E] dark:text-gray-100">
                    <span className="block min-w-0 whitespace-normal break-words">{row.title}</span>
                  </td>
                  <td className="max-w-xs px-4 py-3 align-middle text-[#8E8E93] dark:text-gray-400">
                    <ClampedReadMoreCell
                      className="max-w-[220px] [&_button]:font-medium [&_button]:text-[#15803D] [&_button]:hover:underline dark:[&_button]:text-emerald-400"
                      textClassName="text-[14px] text-[#8E8E93] dark:text-gray-400"
                      text={row.description ? stripHtmlToPlainText(row.description) : ""}
                      onReadMore={() => setDescriptionPopupRow(row)}
                    />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 align-middle text-[#8E8E93] dark:text-gray-400">
                    {formatDisplayDate(row.date)}
                  </td>
                  <PortalStatusCell>
                    {canArticle("update") ? (
                      <CategoryStatusSwitch
                        checked={row.status === "active"}
                        onCheckedChange={() => setPendingStatusRow(row)}
                      />
                    ) : (
                      <span className="text-sm text-[#8E8E93]">-</span>
                    )}
                  </PortalStatusCell>
                  <PortalActionCell>
                    <PortalRowActions
                      disabled={detailLoading}
                      showEdit={canArticle("update")}
                      showDelete={canArticle("delete")}
                      onView={() => openView(row)}
                      onEdit={() => openEdit(row)}
                      onDelete={() => setPendingDeleteRow(row)}
                    />
                  </PortalActionCell>
                </PortalTableRow>
              ))
            )}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter
          summary={`Showing ${totalItems === 0 ? 0 : Math.min(startIndex + pageRows.length, totalItems)} of ${totalItems} entries`}
          page={currentPage}
        >
          <PortalPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </PortalTableFooter>
      </PortalTableCard>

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
            "absolute right-0 top-0 flex h-dvh max-h-dvh w-full flex-col overflow-x-hidden border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[680px]",
            drawerOpen ? "translate-x-0" : "translate-x-full"
          )}
          role="dialog"
          aria-modal="true"
          aria-label={editTarget ? "Edit article" : "Add article"}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
              {editTarget ? "Edit Article" : "Add Article"}
            </h2>
            <Button
              variant="icon"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close"
              disabled={saving}
            >
              <FiX className="h-5 w-5" />
            </Button>
          </div>
          <form
            id="article-form"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              handleSave();
            }}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <div
              ref={articleFormScrollRef}
              aria-busy={saving}
              className={cn(
                "min-h-0 flex-1 space-y-4 overflow-y-auto p-4",
                saving && "pointer-events-none select-none opacity-[0.88]"
              )}
            >
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="article-title"
                    value={formTitle}
                    onChange={(e) => {
                      const nextTitle = normalizeSingleSpace(e.target.value);
                      setFormTitle(nextTitle);
                      let titleError: string | undefined;
                      const trimmedTitle = nextTitle.trim();
                      if (!trimmedTitle) titleError = undefined;
                      else if (trimmedTitle.length < ARTICLE_TITLE_MIN_LENGTH) {
                        titleError = `Minimum ${ARTICLE_TITLE_MIN_LENGTH} characters are required`;
                      } else if (/^\d+$/.test(trimmedTitle)) {
                        titleError = "Article name should not contain only numbers";
                      } else if (trimmedTitle.length >= ARTICLE_TITLE_MAX_LENGTH) {
                        titleError = `Maximum ${ARTICLE_TITLE_MAX_LENGTH} characters are allowed`;
                      }
                      setFieldErrors((p) => ({ ...p, title: titleError }));
                    }}
                    maxLength={ARTICLE_TITLE_MAX_LENGTH}
                    aria-invalid={!!fieldErrors.title}
                    className={cn(
                      "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                      fieldErrors.title && "border-red-500 focus:border-red-500 focus:ring-red-500"
                    )}
                    placeholder="Enter title"
                  />
                  {fieldErrors.title ? (
                    <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                      {fieldErrors.title}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="article-date"
                    type="date"
                    value={formDate}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setFormDate(nextDate);
                      const selected = nextDate ? new Date(`${nextDate}T00:00:00`) : null;
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      const dateError =
                        selected && !Number.isNaN(selected.getTime()) && selected > today
                          ? "Future date is not allowed"
                          : undefined;
                      setFieldErrors((p) => ({ ...p, date: dateError }));
                    }}
                    aria-invalid={!!fieldErrors.date}
                    className={cn(
                      "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                      fieldErrors.date && "border-red-500 focus:border-red-500 focus:ring-red-500"
                    )}
                  />
                  {fieldErrors.date ? (
                    <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                      {fieldErrors.date}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    External URL
                  </label>
                  <div className="flex h-10 items-center justify-between rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700">
                    <label htmlFor="article-external-url-toggle" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      External URL
                    </label>
                    <Switch
                      id="article-external-url-toggle"
                      checked={formExternalUrlEnabled}
                      onClick={() => setPendingExternalUrlToggle(!formExternalUrlEnabled)}
                    />
                  </div>
                </div>

                <div>
                  {formExternalUrlEnabled ? (
                    <>
                      <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        URL <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="article-url"
                        type="url"
                        value={formUrl}
                        onChange={(e) => {
                          const nextUrl = e.target.value.replace(/\s+/g, "");
                          setFormUrl(nextUrl);
                          setFieldErrors((p) => ({
                            ...p,
                            url: getUrlValidationError(nextUrl),
                          }));
                        }}
                        aria-invalid={!!fieldErrors.url}
                        className={cn(
                          "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                          fieldErrors.url && "border-red-500 focus:border-red-500 focus:ring-red-500"
                        )}
                        placeholder="https://..."
                      />
                      {fieldErrors.url ? (
                        <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                          {fieldErrors.url}
                        </p>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Image (crop to {HERO_BANNER_CROP_WIDTH}×{HERO_BANNER_CROP_HEIGHT} px){" "}
                  <span className="text-red-500">*</span>
                </label>
                <div className="space-y-2">
                  <div
                    id="article-image-area"
                    className="relative h-50 w-full rounded-md border-2 border-dashed border-[#5b9bd5] bg-[#f2f2f2] transition-colors hover:bg-[#ececec] dark:bg-gray-900/60 dark:hover:bg-gray-900"
                    onClick={(event) => {
                      const target = event.target as HTMLElement | null;
                      if (target?.closest('[data-skip-preview-click="true"]')) return;
                      if (uploadPreviewUrl) {
                        const newTab = window.open(uploadPreviewUrl, "_blank", "noopener,noreferrer");
                        if (newTab) newTab.opener = null;
                        return;
                      }
                      imageInputRef.current?.click();
                    }}
                    role="button"
                    tabIndex={0}
                    aria-invalid={!!fieldErrors.image}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (uploadPreviewUrl) {
                          const newTab = window.open(uploadPreviewUrl, "_blank", "noopener,noreferrer");
                          if (newTab) newTab.opener = null;
                          return;
                        }
                        imageInputRef.current?.click();
                      }
                    }}
                    aria-label={uploadPreviewUrl ? "Open article image preview in new tab" : "Upload article image"}
                  >
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      data-skip-preview-click="true"
                      onChange={(e) => {
                        void handleArticleImageChange(e.target.files);
                        if (imageInputRef.current) imageInputRef.current.value = "";
                      }}
                      className="sr-only"
                    />
                    <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
                      {uploadPreviewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={uploadPreviewUrl}
                          alt="Article preview"
                          className="max-h-[84px] max-w-[170px] object-contain"
                        />
                      ) : (
                        <>
                          <FiUploadCloud size={32} className="text-[#1976d2]" />
                          <p className="mt-1 text-base font-semibold text-[#1976d2]">Upload</p>
                        </>
                      )}
                    </div>
                    {(formImage || formExistingImageUrl) ? (
                      <div className="absolute inset-x-0 top-1 z-20 flex justify-end gap-3 pr-3">
                        {formImage ? (
                          <button
                            type="button"
                            data-skip-preview-click="true"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClearSelectedImage();
                            }}
                            className="text-xs font-medium text-red-600 underline underline-offset-2 transition-colors hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                          >
                            Remove
                          </button>
                        ) : null}
                        <button
                          type="button"
                          data-skip-preview-click="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            imageInputRef.current?.click();
                          }}
                          className="text-xs font-medium text-[#1976d2] underline underline-offset-2 transition-colors hover:text-[#145fb1] dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          Replace
                        </button>
                      </div>
                    ) : null}
                  </div>
                  {fieldErrors.image ? (
                    <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                      {fieldErrors.image}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Images are cropped to {HERO_BANNER_CROP_WIDTH}×{HERO_BANNER_CROP_HEIGHT} px before upload.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  PDF File (Max 5MB) <span className="text-red-500">*</span>
                </label>
                <div className="space-y-2">
                  <div
                    id="article-pdf-area"
                    className="relative h-50 w-full rounded-md border-2 border-dashed border-[#5b9bd5] bg-[#f2f2f2] transition-colors hover:bg-[#ececec] dark:bg-gray-900/60 dark:hover:bg-gray-900"
                    onClick={(event) => {
                      const target = event.target as HTMLElement | null;
                      if (target?.closest('[data-skip-preview-click="true"]')) return;
                      if (uploadPdfPreviewUrl) {
                        const newTab = window.open(uploadPdfPreviewUrl, "_blank", "noopener,noreferrer");
                        if (newTab) newTab.opener = null;
                        return;
                      }
                      pdfInputRef.current?.click();
                    }}
                    role="button"
                    tabIndex={0}
                    aria-invalid={!!fieldErrors.pdf}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (uploadPdfPreviewUrl) {
                          const newTab = window.open(uploadPdfPreviewUrl, "_blank", "noopener,noreferrer");
                          if (newTab) newTab.opener = null;
                          return;
                        }
                        pdfInputRef.current?.click();
                      }
                    }}
                    aria-label={uploadPdfPreviewUrl ? "Open article pdf in new tab" : "Upload article pdf"}
                  >
                    <input
                      ref={pdfInputRef}
                      type="file"
                      accept={STANDARD_DOCUMENT_ACCEPT_STRING}
                      data-skip-preview-click="true"
                      onChange={(e) => {
                        handleArticlePdfChange(e.target.files);
                        if (pdfInputRef.current) pdfInputRef.current.value = "";
                      }}
                      className="sr-only"
                    />
                    <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
                      {uploadPdfPreviewUrl ? (
                        <>
                          <FiFileText size={34} className="text-red-500" />
                          <span className="mt-1 text-xl font-bold leading-none text-gray-800">
                            PDF
                          </span>
                          <p className="mt-1 max-w-[180px] truncate text-sm font-medium text-gray-900">
                            {formPdf?.name ? formPdf.name.replace(/\.pdf$/i, "") : "PDF"}
                          </p>
                        </>
                      ) : (
                        <>
                          <FiUploadCloud size={32} className="text-[#1976d2]" />
                          <p className="mt-1 text-base font-semibold text-[#1976d2]">Upload PDF</p>
                        </>
                      )}
                    </div>
                    {uploadPdfPreviewUrl ? (
                      <div className="absolute inset-x-0 top-1 z-20 flex justify-end gap-3 pr-3">
                        <button
                          type="button"
                          data-skip-preview-click="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearSelectedPdf();
                          }}
                          className="text-xs font-medium text-red-600 underline underline-offset-2 transition-colors hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          data-skip-preview-click="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            pdfInputRef.current?.click();
                          }}
                          className="text-xs font-medium text-[#1976d2] underline underline-offset-2 transition-colors hover:text-[#145fb1] dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          Replace
                        </button>
                      </div>
                    ) : null}
                  </div>
                  {fieldErrors.pdf ? (
                    <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                      {fieldErrors.pdf}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            {!formExternalUrlEnabled ? (
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Description <span className="text-red-500">*</span>
                </label>
                <div
                  id="article-description"
                  className={cn(
                    "min-w-0 max-w-full overflow-x-auto rounded-lg border bg-white p-1 dark:bg-gray-950",
                    fieldErrors.description ? "border-red-500 dark:border-red-500" : "border-gray-300 dark:border-gray-700"
                  )}
                  aria-invalid={!!fieldErrors.description}
                >
                  <RichTextEditor
                    key={editTarget?.id ? `article-editor-edit-${editTarget.id}` : "article-editor-add"}
                    pasteAsPlainText
                    value={formDescription}
                    onChange={(val) => {
                      const next = stripImagesFromRichHtml(val ?? "");
                      setFormDescription(next);
                      const parsed = parseRichTextHtml(next);
                      const plain = stripHtmlToPlainText(parsed);
                      let descError: string | undefined;
                      if (plain.length > ARTICLE_DESCRIPTION_MAX_PLAIN) {
                        descError = `Maximum ${ARTICLE_DESCRIPTION_MAX_PLAIN} characters are allowed in the description.`;
                      }
                      setFieldErrors((prev) => ({ ...prev, description: descError }));
                    }}
                    className="w-full max-w-full"
                  />
                </div>
                {fieldErrors.description ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    {fieldErrors.description}
                  </p>
                ) : null}
              </div>
            ) : null}
            </div>
            </div>
            <div className="shrink-0 border-t border-gray-100 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setDrawerOpen(false)} disabled={saving}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save"}
                </Button>
              </div>
            </div>
          </form>
        </aside>
      </div>

      <div className={cn("fixed inset-0 z-50", viewTarget ? "pointer-events-auto" : "pointer-events-none")} aria-hidden={!viewTarget}>
        <div
          className={cn("absolute inset-0 bg-black/50 transition-opacity duration-300", viewTarget ? "opacity-100" : "opacity-0")}
          onClick={() => setViewTarget(null)}
        />
        <aside
          className={cn(
            "absolute right-0 top-0 flex h-dvh max-h-dvh w-full flex-col overflow-x-hidden border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[520px]",
            viewTarget ? "translate-x-0" : "translate-x-full"
          )}
          role="dialog"
          aria-modal="true"
          aria-label="View article"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">View Article</h2>
            <Button variant="icon" onClick={() => setViewTarget(null)} aria-label="Close">
              <FiX className="h-5 w-5" />
            </Button>
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 pt-0 text-[14px] [&_*]:!text-[14px]">
            <div>
              <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Title</p>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                {viewTarget?.title ?? "—"}
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Description</p>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                {viewTarget?.description ? (
                  <div
                    className="article-rich-description text-sm leading-relaxed text-gray-800 dark:text-gray-100"
                    dangerouslySetInnerHTML={{ __html: String(viewTarget.description) }}
                  />
                ) : (
                  "—"
                )}
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Date</p>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                {formatDisplayDate(viewTarget?.date ?? "—")}
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Image</p>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                {viewTarget?.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={viewTarget.imageUrl} alt={viewTarget.title} className="h-36 w-full rounded-md object-cover" />
                ) : (
                  "—"
                )}
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">PDF</p>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                {viewTarget?.pdfUrl ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const newTab = window.open(viewTarget.pdfUrl!, "_blank", "noopener,noreferrer");
                      if (newTab) newTab.opener = null;
                    }}
                  >
                    View PDF
                  </Button>
                ) : (
                  "—"
                )}
              </div>
            </div>
          </div>
          <div className="shrink-0 border-t border-gray-100 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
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
        title={pendingStatusRow?.status === "active" ? "Deactivate article?" : "Activate article?"}
        description={
          pendingStatusRow ? (
            <span>
              Are you sure you want to {pendingStatusRow.status === "active" ? "deactivate" : "activate"}{" "}
              <span className="font-semibold">{pendingStatusRow.title}</span>?
            </span>
          ) : null
        }
        cancelLabel="No"
        confirmLabel={pendingStatusRow?.status === "active" ? "Yes, Deactivate" : "Yes, Activate"}
        confirmVariant={pendingStatusRow?.status === "active" ? "danger" : "primary"}
        onCancel={() => {
          if (isTogglingStatus) return;
          setPendingStatusRow(null);
        }}
        onConfirm={async () => {
          if (!pendingStatusRow) return;
          await handleToggleStatus(pendingStatusRow);
          setPendingStatusRow(null);
        }}
        isLoading={isTogglingStatus}
        loadingConfirmLabel="Saving..."
      />

      <ConfirmActionModal
        open={!!pendingDeleteRow}
        title="Delete article?"
        description={
          pendingDeleteRow ? (
            <span>
              Are you sure you want to delete <span className="font-semibold">{pendingDeleteRow.title}</span>?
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
        onConfirm={async () => {
          if (!pendingDeleteRow) return;
          await handleDeleteArticle(pendingDeleteRow);
          setPendingDeleteRow(null);
        }}
        isLoading={isDeleting}
        loadingConfirmLabel="Deleting..."
      /> 

      <ConfirmActionModal
        open={pendingExternalUrlToggle !== null}
        title={pendingExternalUrlToggle ? "Enable external URL?" : "Disable external URL?"}
        description={
          pendingExternalUrlToggle ? (
            <span>
              Description field will be hidden and URL will be required. Do you want to continue?
            </span>
          ) : (
            <span>
              URL field will be hidden and Description will be required. Do you want to continue?
            </span>
          )
        }
        cancelLabel="No"
        confirmLabel="Yes, Continue"
        confirmVariant="primary"
        onCancel={() => setPendingExternalUrlToggle(null)}
        onConfirm={() => {
          if (pendingExternalUrlToggle === null) return;
          setFormExternalUrlEnabled(pendingExternalUrlToggle);
          setFieldErrors((prev) => ({
            ...prev,
            url: undefined,
            description: undefined,
          }));
          setPendingExternalUrlToggle(null);
        }}
      />

      <div
        className={cn("fixed inset-0 z-50", descriptionPopupRow ? "pointer-events-auto" : "pointer-events-none")}
        aria-hidden={!descriptionPopupRow}
      >
        <div
          className={cn(
            "absolute inset-0 bg-black/50 transition-opacity duration-300",
            descriptionPopupRow ? "opacity-100" : "opacity-0"
          )}
          onClick={() => setDescriptionPopupRow(null)}
        />
        <aside
          className={cn(
            "absolute left-1/2 top-1/2 w-[92vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 rounded-xl border border-gray-200 bg-white shadow-xl transition-all duration-300 dark:border-gray-800 dark:bg-gray-900",
            descriptionPopupRow ? "opacity-100 scale-100" : "opacity-0 scale-95"
          )}
          role="dialog"
          aria-modal="true"
          aria-label="Article description"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
            <h3 className="text-base font-semibold text-gray-800 dark:text-gray-200">Description</h3>
            <Button variant="icon" onClick={() => setDescriptionPopupRow(null)} aria-label="Close description popup">
              <FiX className="h-5 w-5" />
            </Button>
          </div>
          <div className="max-h-[65vh] overflow-y-auto px-4 py-3">
            {descriptionPopupRow?.description ? (
              <div
                className="article-rich-description break-words text-sm text-gray-700 dark:text-gray-200"
                dangerouslySetInnerHTML={{ __html: String(descriptionPopupRow.description) }}
              />
            ) : (
              <p className="text-sm text-gray-700 dark:text-gray-200">—</p>
            )}
          </div>
        </aside>
      </div>

      {articleCropPreview ? (
        <ImageCropModal
          open
          imageSrc={articleCropPreview.src}
          fileName={articleCropPreview.fileName}
          aspect={HERO_BANNER_CROP_ASPECT}
          outputWidth={HERO_BANNER_CROP_WIDTH}
          outputHeight={HERO_BANNER_CROP_HEIGHT}
          onClose={closeArticleCrop}
          onComplete={handleArticleCropComplete}
        />
      ) : null}
    </PortalPage>
  );
}
