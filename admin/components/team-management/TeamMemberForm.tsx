"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import {
  collectClientTeamMemberDuplicateErrors,
  type TeamMemberDuplicateFieldErrors,
} from "@/lib/teamMemberCreate";
import { scrollToFirstInvalidField } from "@/lib/scrollToFirstInvalid";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { MultiSelectFilter } from "@/components/ui/filters/MultiSelectFilter";
import {
  normalizeTeamMemberSectorSelection,
  TEAM_MEMBER_SECTOR_OPTIONS,
} from "@/lib/teamMemberSectors";
import type { RbacRole } from "@/lib/rbac";
import { FiUploadCloud } from "react-icons/fi";
import { publicPath } from "@/lib/publicPath";
import {
  formatIndiaMobileDisplay,
  indiaMobileNationalDigits,
  INDIA_MOBILE_NATIONAL_REGEX,
} from "@/lib/indiaMobile";
import { validateAdminPortalEmail } from "@/lib/authClientHelpers";
import { useImageCropFlow } from "@/hooks/useImageCropFlow";
import { ADMIN_IMAGE_CROP_PRESETS } from "@/lib/adminImageCropPresets";

export type TeamMemberFormValues = {
  name: string;
  designation: string;
  email: string;
  mobile: string;
  image: File | null;
  displayOrder: string;
  team: string;
  facebookUrl: string;
  twitterUrl: string;
  linkedinUrl: string;
  portalAccess: boolean;
  roleIds: string[];
  sectorIds: string[];
};

export type TeamMemberFormHandle = {
  reset: () => void;
  submit: () => void;
};

export type TeamMemberExistingRow = {
  id: string;
  email: string;
  mobile: string;
  /** Used to block duplicate display orders (other members only). */
  displayOrder?: number;
};

export const TEAM_OPTIONS = [
  "Administrative",
  "Technical",
  "Finance",
  "Marketing",
] as const;

type TeamMemberFormProps = {
  onSubmit: (values: TeamMemberFormValues) => void;
  initialValues?: Partial<TeamMemberFormValues>;
  /** Existing image url to preview when editing (no new file chosen). */
  existingImageUrl?: string | null;
  /** For duplicate email / mobile checks (client-side). */
  existingMembers?: TeamMemberExistingRow[];
  /** Vendor portal mobiles (10-digit national) — must not be reused on team members. */
  existingVendorMobiles?: ReadonlySet<string>;
  /** Vendor portal emails — must not be reused on team members. */
  existingVendorEmails?: ReadonlySet<string>;
  /** Current row when editing — excluded from duplicate checks. */
  editingMemberId?: string | null;
  /** API duplicate errors shown under fields until cleared. */
  serverFieldErrors?: TeamMemberDuplicateFieldErrors;
  onClearServerFieldErrors?: (field?: "email" | "mobile") => void;
  roles?: RbacRole[];
  onOpenAddRole?: () => void;
  /** When true (e.g. parent saving), all fields are non-interactive. */
  disabled?: boolean;
};

type FieldErrors = Partial<Record<keyof TeamMemberFormValues, string>>;

const MIN_TEXT_LENGTH = 3;
const MAX_TEXT_LENGTH = 75;
/** Email rules match admin login / forgot-password ({@link validateAdminPortalEmail}). */
const EMAIL_INPUT_MAX_LENGTH = 254;
const FACEBOOK_URL_REGEX = /^https?:\/\/(www\.)?facebook\.com\/[A-Za-z0-9._-]+\/?$/i;
const TWITTER_URL_REGEX = /^https?:\/\/(www\.)?(twitter\.com|x\.com)\/[A-Za-z0-9_]+\/?$/i;
const LINKEDIN_DOMAIN_REGEX = /^https?:\/\/(www\.)?linkedin\.com\/(in|company)\/[A-Za-z0-9-_%]+\/?$/i;
const GREENPRO_FALLBACK_IMAGE = publicPath("/logo.png");
const ALLOWED_TEAM_MEMBER_IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png"]);

const TEAM_MEMBER_IMAGE_TYPE_ERROR =
  "Only .jpg, .jpeg, and .png images are allowed.";

function isAllowedImageFile(file: File): boolean {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_TEAM_MEMBER_IMAGE_EXTENSIONS.has(ext)) return false;
  const mime = String(file.type || "").toLowerCase();
  if (!mime) return true;
  if (ext === "png") return mime === "image/png";
  if (ext === "jpg" || ext === "jpeg") {
    return mime === "image/jpeg" || mime === "image/jpg" || mime === "image/pjpeg";
  }
  return false;
}

/** Portrait slot on team cards; larger uploads are rejected (add + edit). */
const TEAM_MEMBER_IMAGE_MAX_WIDTH = 300;
const TEAM_MEMBER_IMAGE_MAX_HEIGHT = 400;

function getTeamMemberImageDimensionError(width: number, height: number): string | undefined {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
    return "Could not read image dimensions. Try a JPG or PNG file.";
  }
  if (width > TEAM_MEMBER_IMAGE_MAX_WIDTH || height > TEAM_MEMBER_IMAGE_MAX_HEIGHT) {
    return `Image must be at most ${TEAM_MEMBER_IMAGE_MAX_WIDTH}×${TEAM_MEMBER_IMAGE_MAX_HEIGHT}px (this file is ${width}×${height}px).`;
  }
  return undefined;
}

function readImageDimensionsFromFile(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode"));
    };
    img.src = url;
  });
}

function digitsOnly(s: string) {
  return s.replace(/\D/g, "");
}

function collapseSpaces(value: string): string {
  return value.replace(/\s{2,}/g, " ");
}

function hasConsecutiveSpaces(value: string): boolean {
  return /\s{2,}/.test(value);
}

/** Letters (any script) and whitespace only; other characters stripped on input. */
function sanitizeNameInput(raw: string): string {
  let s = String(raw).replace(/\u00a0/g, " ");
  s = s.replace(/[^\p{L}\s]/gu, "");
  s = collapseSpaces(s);
  return s.replace(/^ +/, "");
}

/** Submit-time: trimmed name is one or more letter-only tokens separated by a single space. */
const NAME_LETTERS_AND_SPACES_REGEX = /^[\p{L}]+(?: [\p{L}]+)*$/u;

/** Shown when the user types digits/symbols (sanitization strips them, so we detect from raw input). */
const NAME_DISALLOWED_CHARS_MESSAGE =
  "Special character and number not allowed";

function nameRawContainsDisallowedCharacters(raw: string): boolean {
  const s = String(raw ?? "").replace(/\u00a0/g, " ");
  return /[^\p{L}\s]/u.test(s);
}

function getEmailValidationError(rawEmail: string): string | undefined {
  const v = validateAdminPortalEmail(rawEmail);
  if (!v.valid) return v.message;
  return undefined;
}

function getNameValidationError(rawName: string): string | undefined {
  const name = rawName.trim();
  if (!name) return "Name is required";
  if (name.length < MIN_TEXT_LENGTH)
    return `Name must be at least ${MIN_TEXT_LENGTH} characters`;
  if (name.length > MAX_TEXT_LENGTH)
    return `Name must be ${MAX_TEXT_LENGTH} characters or less`;
  if (hasConsecutiveSpaces(rawName)) return "Only one space is allowed at a time";
  if (!NAME_LETTERS_AND_SPACES_REGEX.test(name)) {
    return NAME_DISALLOWED_CHARS_MESSAGE;
  }
  return undefined;
}

function getDesignationValidationError(rawDesignation: string): string | undefined {
  const designation = rawDesignation.trim();
  // Designation remains optional; enforce length/format only when user enters it.
  if (!designation) return undefined;
  if (designation.length < MIN_TEXT_LENGTH)
    return `Designation must be at least ${MIN_TEXT_LENGTH} characters`;
  if (designation.length > MAX_TEXT_LENGTH)
    return `Designation must be ${MAX_TEXT_LENGTH} characters or less`;
  if (hasConsecutiveSpaces(rawDesignation)) return "Only one space is allowed at a time";
  if (!NAME_LETTERS_AND_SPACES_REGEX.test(designation)) {
    return "Only letters and spaces are allowed in designation (no numbers or special characters).";
  }
  return undefined;
}

function getFacebookUrlValidationError(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) return undefined;
  if (value.length > MAX_TEXT_LENGTH)
    return `Facebook URL must be ${MAX_TEXT_LENGTH} characters or less`;
  if (hasConsecutiveSpaces(raw)) return "Only one space is allowed at a time";
  if (!FACEBOOK_URL_REGEX.test(value))
    return "Enter a valid Facebook URL (https://www.facebook.com/username)";
  return undefined;
}

function getTwitterUrlValidationError(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) return undefined;
  if (value.length > MAX_TEXT_LENGTH)
    return `Twitter URL must be ${MAX_TEXT_LENGTH} characters or less`;
  if (hasConsecutiveSpaces(raw)) return "Only one space is allowed at a time";
  if (!TWITTER_URL_REGEX.test(value))
    return "Enter a valid Twitter/X URL (https://x.com/username)";
  return undefined;
}

function getLinkedinUrlValidationError(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) return undefined;
  if (value.length > MAX_TEXT_LENGTH)
    return `LinkedIn URL must be ${MAX_TEXT_LENGTH} characters or less`;
  if (hasConsecutiveSpaces(raw)) return "Only one space is allowed at a time";
  if (!LINKEDIN_DOMAIN_REGEX.test(value))
    return "Enter a valid LinkedIn URL (https://www.linkedin.com/in/username)";
  return undefined;
}

function getMobileValidationError(rawMobile: string): string | undefined {
  const national = indiaMobileNationalDigits(rawMobile);
  if (!national) return "Mobile is required";
  if (!INDIA_MOBILE_NATIONAL_REGEX.test(national)) {
    return "Enter a valid 10-digit Indian mobile after +91 (must start with 6–9).";
  }
  return undefined;
}

function normalizeDisplayOrderValue(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) return "";
  return String(n);
}

function getDisplayOrderValidationError(
  raw: string,
  ctx: {
    editingMemberId?: string | null;
    existingMembers?: TeamMemberExistingRow[];
  }
): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  if (!Number.isInteger(n) || n < 1) {
    return "Enter a valid display order (whole number ≥ 1).";
  }
  if (n > Number.MAX_SAFE_INTEGER) {
    return "Display order is too large.";
  }
  const excludeId = ctx.editingMemberId ?? "";
  const duplicate = ctx.existingMembers?.some(
    (m) =>
      m.id !== excludeId &&
      typeof m.displayOrder === "number" &&
      Number.isInteger(m.displayOrder) &&
      m.displayOrder > 0 &&
      m.displayOrder === n
  );
  if (duplicate) return "This display order is already assigned.";
  return undefined;
}

function validate(
  values: TeamMemberFormValues,
  ctx?: {
    existingMembers?: TeamMemberExistingRow[];
    existingVendorMobiles?: ReadonlySet<string>;
    existingVendorEmails?: ReadonlySet<string>;
    editingMemberId?: string | null;
    /** When editing, original mobile — skip vendor check if unchanged. */
    editingMemberOriginalMobileNational?: string;
    existingImageUrl?: string | null;
  }
): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  const designation = values.designation.trim();
  const facebookUrl = values.facebookUrl.trim();
  const twitterUrl = values.twitterUrl.trim();
  const linkedinUrl = values.linkedinUrl.trim();

  const nameValidationError = getNameValidationError(values.name);
  if (nameValidationError) errors.name = nameValidationError;
  const designationValidationError = getDesignationValidationError(values.designation);
  if (designationValidationError) errors.designation = designationValidationError;
  const emailValidationError = getEmailValidationError(values.email);
  if (emailValidationError) errors.email = emailValidationError;
  const mobileValidationError = getMobileValidationError(values.mobile);
  if (mobileValidationError) errors.mobile = mobileValidationError;
  const displayOrderErr = getDisplayOrderValidationError(values.displayOrder, {
    editingMemberId: ctx?.editingMemberId ?? null,
    existingMembers: ctx?.existingMembers,
  });
  if (displayOrderErr) errors.displayOrder = displayOrderErr;
  if (!values.team.trim()) errors.team = "Team is required";
  const existingUrl = (ctx?.existingImageUrl ?? "").trim();
  const hasNewImage = !!values.image;
  const hasImage =
    hasNewImage || (!!ctx?.editingMemberId && !!existingUrl);
  if (!hasImage) {
    errors.image = "Image is required";
  }
  if (values.image && !isAllowedImageFile(values.image)) {
    errors.image = TEAM_MEMBER_IMAGE_TYPE_ERROR;
  }
  if (facebookUrl.length > MAX_TEXT_LENGTH)
    errors.facebookUrl = `Facebook URL must be ${MAX_TEXT_LENGTH} characters or less`;
  else if (facebookUrl && hasConsecutiveSpaces(values.facebookUrl))
    errors.facebookUrl = "Only one space is allowed at a time";
  else if (facebookUrl && !FACEBOOK_URL_REGEX.test(facebookUrl))
    errors.facebookUrl = "Enter a valid Facebook URL (https://www.facebook.com/username)";

  if (twitterUrl.length > MAX_TEXT_LENGTH)
    errors.twitterUrl = `Twitter URL must be ${MAX_TEXT_LENGTH} characters or less`;
  else if (twitterUrl && hasConsecutiveSpaces(values.twitterUrl))
    errors.twitterUrl = "Only one space is allowed at a time";
  else if (twitterUrl && !TWITTER_URL_REGEX.test(twitterUrl))
    errors.twitterUrl = "Enter a valid Twitter/X URL (https://x.com/username)";

  if (linkedinUrl.length > MAX_TEXT_LENGTH)
    errors.linkedinUrl = `LinkedIn URL must be ${MAX_TEXT_LENGTH} characters or less`;
  else if (linkedinUrl && hasConsecutiveSpaces(values.linkedinUrl))
    errors.linkedinUrl = "Only one space is allowed at a time";
  else if (linkedinUrl && !LINKEDIN_DOMAIN_REGEX.test(linkedinUrl))
    errors.linkedinUrl =
      "Enter a valid LinkedIn URL (https://www.linkedin.com/in/username)";

  const duplicateErrors = collectClientTeamMemberDuplicateErrors({
    email: values.email,
    mobile: values.mobile,
    editingMemberId: ctx?.editingMemberId ?? null,
    editingMemberOriginalMobileNational: ctx?.editingMemberOriginalMobileNational,
    existingMembers: ctx?.existingMembers,
    existingVendorMobiles: ctx?.existingVendorMobiles,
    existingVendorEmails: ctx?.existingVendorEmails,
  });
  if (!errors.email && duplicateErrors.email) errors.email = duplicateErrors.email;
  if (!errors.mobile && duplicateErrors.mobile) errors.mobile = duplicateErrors.mobile;

  return errors;
}

const inputClassName =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-300 focus:ring-1 focus:ring-gray-300 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-gray-600 dark:focus:ring-gray-600";

const inputErrorClassName =
  "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500 dark:focus:border-red-500 dark:focus:ring-red-500";

const labelClassName =
  "block text-sm font-medium text-gray-700 dark:text-gray-300";

const errorClassName = "mt-1 text-xs text-red-600 dark:text-red-400";
const limitHintClassName = "mt-1 text-xs text-red-600 dark:text-red-400";

const reqMark = (
  <span className="text-red-600 dark:text-red-400" aria-hidden>
    {" "}
    *
  </span>
);

const initialValues: TeamMemberFormValues = {
  name: "",
  designation: "",
  email: "",
  mobile: "",
  image: null,
  displayOrder: "",
  team: "",
  facebookUrl: "",
  twitterUrl: "",
  linkedinUrl: "",
  portalAccess: false,
  roleIds: [],
  sectorIds: [],
};

function buildTeamMemberFormState(args: {
  initialValuesProp?: Partial<TeamMemberFormValues>;
  editingMemberId: string | null;
  existingMembers?: TeamMemberExistingRow[];
}): TeamMemberFormValues {
  const p = args.initialValuesProp ?? {};
  const isAdd = !args.editingMemberId;
  const noMembers = !args.existingMembers?.length;

  let displayOrder = normalizeDisplayOrderValue(p.displayOrder);
  if (isAdd && noMembers && !displayOrder) {
    displayOrder = "1";
  }

  const roleIds = Array.isArray(p.roleIds) ? p.roleIds : [];
  const sectorIds = Array.isArray(p.sectorIds)
    ? normalizeTeamMemberSectorSelection(
        p.sectorIds.map((id) => String(id ?? "").trim()).filter(Boolean)
      )
    : [];
  const mobileSource = p.mobile != null ? String(p.mobile) : "";
  const mobile =
    isAdd && indiaMobileNationalDigits(mobileSource).length === 0
      ? "+91"
      : formatIndiaMobileDisplay(mobileSource);

  return {
    ...initialValues,
    ...p,
    displayOrder,
    mobile,
    image: p.image ?? null,
    roleIds,
    sectorIds,
    portalAccess: Boolean(
      typeof p.portalAccess === "boolean" ? p.portalAccess : roleIds.length > 0
    ),
  };
}

export const TeamMemberForm = React.forwardRef<
  TeamMemberFormHandle,
  TeamMemberFormProps
>(
  (
    {
      onSubmit,
      initialValues: initialValuesProp,
      existingImageUrl,
      existingMembers,
      existingVendorMobiles,
      existingVendorEmails,
      editingMemberId = null,
      serverFieldErrors,
      onClearServerFieldErrors,
      roles = [],
      onOpenAddRole,
      disabled: disabledProp = false,
    },
    ref
  ) => {
  const { requestCrop, cropModal, dimensionLabel } = useImageCropFlow(
    ADMIN_IMAGE_CROP_PRESETS.teamMember
  );
  const [values, setValues] = React.useState<TeamMemberFormValues>(() =>
    buildTeamMemberFormState({
      initialValuesProp: initialValuesProp,
      editingMemberId,
      existingMembers,
    })
  );
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const formRef = React.useRef<HTMLFormElement>(null);
  const emailFieldRef = React.useRef<HTMLInputElement>(null);
  const mobileFieldRef = React.useRef<HTMLInputElement>(null);
  const [showExistingImagePreview, setShowExistingImagePreview] = React.useState(
    !!existingImageUrl
  );
  /** True as soon as a valid submit is sent — locks UI until parent clears `disabled`. */
  const [submitQueued, setSubmitQueued] = React.useState(false);
  const submitLockRef = React.useRef(false);
  const initialMobileNationalRef = React.useRef(
    indiaMobileNationalDigits(initialValuesProp?.mobile ?? "")
  );

  const formLocked = disabledProp || submitQueued;

  React.useEffect(() => {
    if (!disabledProp) {
      submitLockRef.current = false;
      setSubmitQueued(false);
    }
  }, [disabledProp]);
  const previewObjectUrl = React.useMemo(() => {
    if (!values.image) return null;
    try {
      return URL.createObjectURL(values.image);
    } catch {
      return null;
    }
  }, [values.image]);
  const previewSrc =
    previewObjectUrl ?? (showExistingImagePreview ? existingImageUrl ?? null : null);

  React.useEffect(() => {
    return () => {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    };
  }, [previewObjectUrl]);

  React.useEffect(() => {
    setShowExistingImagePreview(!!existingImageUrl);
  }, [existingImageUrl]);

  React.useEffect(() => {
    if (!serverFieldErrors?.email && !serverFieldErrors?.mobile) return;
    const target = serverFieldErrors.email ? emailFieldRef.current : mobileFieldRef.current;
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.focus({ preventScroll: true });
  }, [serverFieldErrors]);

  const setField = <K extends keyof TeamMemberFormValues>(
    key: K,
    value: TeamMemberFormValues[K]
  ) => {
    if (formLocked) return;
    let nextValue = value;
    if (typeof value === "string") {
      if (key === "displayOrder") {
        nextValue = String(value ?? "")
          .replace(/\D/g, "")
          .slice(0, 16) as TeamMemberFormValues[K];
      } else if (key === "mobile") {
        nextValue = formatIndiaMobileDisplay(String(value)) as TeamMemberFormValues[K];
      } else if (
        key === "name" ||
        key === "designation" ||
        key === "email" ||
        key === "facebookUrl" ||
        key === "twitterUrl" ||
        key === "linkedinUrl"
      ) {
        let sanitized: string;
        if (key === "name" || key === "designation") {
          sanitized = sanitizeNameInput(String(value)).slice(0, MAX_TEXT_LENGTH);
        } else {
          sanitized = collapseSpaces(value);
        }
        nextValue = sanitized.slice(0, MAX_TEXT_LENGTH) as TeamMemberFormValues[K];
      }
    }
    setValues((prev) => {
      // Portal access is derived from role selection.
      if (key === "roleIds") {
        const rawRoleIds = Array.isArray(nextValue) ? nextValue : [];
        const normalized = Array.from(
          new Set(rawRoleIds.map((v) => String(v ?? "").trim()).filter(Boolean))
        );
        const hasRole = normalized.length > 0;
        return { ...prev, roleIds: normalized, portalAccess: hasRole };
      }
      if (key === "sectorIds") {
        const raw = Array.isArray(nextValue) ? nextValue : [];
        return {
          ...prev,
          sectorIds: normalizeTeamMemberSectorSelection(
            raw.map((v) => String(v ?? "").trim()).filter(Boolean)
          ),
        };
      }
      return { ...prev, [key]: nextValue };
    });
    if (key === "name") {
      const rawTyped =
        typeof value === "string" ? String(value ?? "").replace(/\u00a0/g, " ") : "";
      const blockedChars = nameRawContainsDisallowedCharacters(rawTyped);
      const nameError = blockedChars
        ? NAME_DISALLOWED_CHARS_MESSAGE
        : getNameValidationError(String(nextValue ?? ""));
      setErrors((prev) => ({ ...prev, name: nameError }));
    } else if (key === "designation") {
      const designationError = getDesignationValidationError(String(nextValue ?? ""));
      setErrors((prev) => ({ ...prev, designation: designationError }));
    } else if (key === "email") {
      const emailError = getEmailValidationError(String(nextValue ?? ""));
      setErrors((prev) => ({ ...prev, email: emailError }));
    } else if (key === "mobile") {
      const mobileError = getMobileValidationError(String(nextValue ?? ""));
      setErrors((prev) => ({ ...prev, mobile: mobileError }));
    } else if (key === "displayOrder") {
      const displayOrderError = getDisplayOrderValidationError(String(nextValue ?? ""), {
        editingMemberId,
        existingMembers,
      });
      setErrors((prev) => ({ ...prev, displayOrder: displayOrderError }));
    } else if (key === "facebookUrl") {
      const urlError = getFacebookUrlValidationError(String(nextValue ?? ""));
      setErrors((prev) => ({ ...prev, facebookUrl: urlError }));
    } else if (key === "twitterUrl") {
      const urlError = getTwitterUrlValidationError(String(nextValue ?? ""));
      setErrors((prev) => ({ ...prev, twitterUrl: urlError }));
    } else if (key === "linkedinUrl") {
      const urlError = getLinkedinUrlValidationError(String(nextValue ?? ""));
      setErrors((prev) => ({ ...prev, linkedinUrl: urlError }));
    } else {
      setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
    }
    if (key === "email" || key === "mobile") {
      onClearServerFieldErrors?.(key);
    }
  };

  const reset = () => {
    setValues(
      buildTeamMemberFormState({
        initialValuesProp: initialValuesProp,
        editingMemberId,
        existingMembers,
      })
    );
    setErrors({});
    setShowExistingImagePreview(!!existingImageUrl);
    onClearServerFieldErrors?.();
    initialMobileNationalRef.current = indiaMobileNationalDigits(
      initialValuesProp?.mobile ?? ""
    );
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const runSubmit = React.useCallback(async () => {
    if (disabledProp) return;
    if (submitLockRef.current) return;
    const nextErrors = validate(values, {
      existingMembers,
      existingVendorMobiles,
      existingVendorEmails,
      editingMemberId,
      editingMemberOriginalMobileNational: editingMemberId
        ? initialMobileNationalRef.current
        : undefined,
      existingImageUrl: showExistingImagePreview ? existingImageUrl : null,
    });

    let mergedErrors = nextErrors;
    if (values.image && isAllowedImageFile(values.image) && !nextErrors.image) {
      try {
        const { width, height } = await readImageDimensionsFromFile(values.image);
        const dimErr = getTeamMemberImageDimensionError(width, height);
        if (dimErr) mergedErrors = { ...mergedErrors, image: dimErr };
      } catch {
        mergedErrors = {
          ...mergedErrors,
          image: "Could not read image dimensions. Try a JPG or PNG file.",
        };
      }
    }

    setErrors(mergedErrors);
    if (Object.keys(mergedErrors).length > 0) {
      scrollToFirstInvalidField(formRef.current);
      return;
    }
    onClearServerFieldErrors?.();
    submitLockRef.current = true;
    setSubmitQueued(true);
    onSubmit(values);
  }, [
    disabledProp,
    editingMemberId,
    existingImageUrl,
    existingMembers,
    existingVendorMobiles,
    existingVendorEmails,
    onClearServerFieldErrors,
    onSubmit,
    showExistingImagePreview,
    values,
  ]);

  React.useImperativeHandle(ref, () => ({
    reset,
    submit: () => {
      void runSubmit();
    },
  }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formLocked) return;
    void runSubmit();
  };

  const emailError = errors.email ?? serverFieldErrors?.email;
  const mobileError = errors.mobile ?? serverFieldErrors?.mobile;
  const selectedRoles = React.useMemo(
    () => roles.filter((role) => values.roleIds.includes(role.id)),
    [roles, values.roleIds]
  );

  const groupedPreview = React.useMemo(() => {
    const allPermissions = selectedRoles.flatMap((role) => role.permissions ?? []);
    if (!allPermissions.length) return [];
    const bucket = new Map<string, string[]>();
    allPermissions.forEach((permission) => {
      const [module, action] = String(permission).split(".");
      if (!module || !action) return;
      const prettyModule = module.replace(/-/g, " ");
      const arr = bucket.get(prettyModule) ?? [];
      arr.push(action);
      bucket.set(prettyModule, arr);
    });
    return Array.from(bucket.entries()).map(([module, actions]) => ({
      module,
      actions: Array.from(new Set(actions)),
    }));
  }, [selectedRoles]);
  return (
    <>
    {cropModal}
    <form ref={formRef} className="space-y-3" onSubmit={handleSubmit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-3 mt-4">
          <div className="space-y-1">
            <label htmlFor="tm-name" className={labelClassName}>
              Name
              {reqMark}
            </label>
            <input
              id="tm-name"
              type="text"
              value={values.name}
              onChange={(e) => setField("name", e.target.value)}
              maxLength={MAX_TEXT_LENGTH}
              disabled={formLocked}
              className={cn(inputClassName, errors.name && inputErrorClassName)}
              aria-invalid={!!errors.name}
              aria-required
            />
            {errors.name && <p className={errorClassName}>{errors.name}</p>}
            {!errors.name && values.name.length >= MAX_TEXT_LENGTH ? (
              <p className={limitHintClassName}>
                Only max {MAX_TEXT_LENGTH} characters are allowed.
              </p>
            ) : null}
          </div>

          <div className="space-y-1">
            <label htmlFor="tm-designation" className={labelClassName}>
              Designation
            </label>
            <input
              id="tm-designation"
              type="text"
              value={values.designation}
              onChange={(e) => setField("designation", e.target.value)}
              maxLength={MAX_TEXT_LENGTH}
              disabled={formLocked}
              className={cn(inputClassName, errors.designation && inputErrorClassName)}
              aria-invalid={!!errors.designation}
            />
            {errors.designation && <p className={errorClassName}>{errors.designation}</p>}
            {!errors.designation && values.designation.length >= MAX_TEXT_LENGTH ? (
              <p className={limitHintClassName}>
                Only max {MAX_TEXT_LENGTH} characters are allowed.
              </p>
            ) : null}
          </div>

          <div className="space-y-1">
            <label htmlFor="tm-email" className={labelClassName}>
              Email
              {reqMark}
            </label>
            <input
              id="tm-email"
              type="email"
              ref={emailFieldRef}
              value={values.email}
              onChange={(e) => setField("email", e.target.value)}
              maxLength={EMAIL_INPUT_MAX_LENGTH}
              disabled={formLocked}
              className={cn(inputClassName, emailError && inputErrorClassName)}
              aria-invalid={!!emailError}
              aria-required
            />
            {emailError && <p className={errorClassName}>{emailError}</p>}
            {!emailError && values.email.length >= EMAIL_INPUT_MAX_LENGTH ? (
              <p className={limitHintClassName}>
                Only max {EMAIL_INPUT_MAX_LENGTH} characters are allowed.
              </p>
            ) : null}
          </div>

        </div>

        <div className="space-y-1 sm:mt-0 mt-2">
          <label className={labelClassName}>
            Image (crop to {dimensionLabel})
            {reqMark}
          </label>
          <div className="space-y-2">
            <div
              id="tm-image-area"
              className={cn(
                "relative h-[200px] sm:h-[190px] w-full rounded-md border-2 border-dashed border-[#5b9bd5] bg-[#f2f2f2] transition-colors hover:bg-[#ececec] dark:bg-gray-900/60 dark:hover:bg-gray-900",
                errors.image && "border-red-500",
                formLocked && "opacity-60"
              )}
              aria-invalid={!!errors.image}
              onClick={() => {
                if (formLocked) return;
                if (previewSrc) {
                  const newTab = window.open(previewSrc, "_blank", "noopener,noreferrer");
                  if (newTab) newTab.opener = null;
                  return;
                }
                fileInputRef.current?.click();
              }}
              role="button"
              tabIndex={formLocked ? -1 : 0}
              onKeyDown={(e) => {
                if (formLocked) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (previewSrc) {
                    const newTab = window.open(previewSrc, "_blank", "noopener,noreferrer");
                    if (newTab) newTab.opener = null;
                    return;
                  }
                  fileInputRef.current?.click();
                }
              }}
              aria-label={previewSrc ? "Open team member image preview in new tab" : "Upload team member image"}
            >
              <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
                {previewSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={previewSrc}
                    src={previewSrc}
                    alt="Team member preview"
                    className="max-h-full max-w-full object-contain"
                    onLoad={(e) => {
                      e.currentTarget.className = "max-h-full max-w-full object-contain";
                    }}
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (target.src.includes(GREENPRO_FALLBACK_IMAGE)) return;
                      target.src = GREENPRO_FALLBACK_IMAGE;
                      target.className = "max-h-full max-w-full object-contain opacity-90";
                    }}
                  />
                ) : (
                  <>
                    <FiUploadCloud size={32} className="text-[#1976d2]" />
                    <p className="mt-1 text-base font-semibold text-[#1976d2]">Upload</p>
                  </>
                )}
              </div>
              {previewSrc ? (
                <div className="absolute inset-x-0 top-1 z-20 flex justify-end gap-3 pr-3">
                  <button
                    type="button"
                    disabled={formLocked}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (formLocked) return;
                      setField("image", null);
                      setShowExistingImagePreview(false);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="text-xs font-medium text-red-600 underline underline-offset-2 transition-colors hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400 dark:hover:text-red-300"
                  >
                    Remove
                  </button>
                  <button
                    type="button"
                    disabled={formLocked}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (formLocked) return;
                      setShowExistingImagePreview(false);
                      fileInputRef.current?.click();
                    }}
                    className="text-xs font-medium text-[#1976d2] underline underline-offset-2 transition-colors hover:text-[#145fb1] disabled:cursor-not-allowed disabled:opacity-50 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    Replace
                  </button>
                </div>
              ) : null}
            </div>
            <input
              ref={fileInputRef}
              id="tm-image"
              type="file"
              accept="image/jpeg,image/png,.jpg,.jpeg,.png"
              disabled={formLocked}
              onChange={(e) => {
                void (async () => {
                  const picked = e.target.files?.[0] ?? null;
                  if (fileInputRef.current) fileInputRef.current.value = "";
                  if (picked && !isAllowedImageFile(picked)) {
                    setErrors((prev) => ({
                      ...prev,
                      image: TEAM_MEMBER_IMAGE_TYPE_ERROR,
                    }));
                    return;
                  }
                  if (!picked) {
                    setField("image", null);
                    setShowExistingImagePreview(false);
                    return;
                  }
                  const cropped = await requestCrop(picked);
                  if (!cropped) return;
                  if (!isAllowedImageFile(cropped)) {
                    setErrors((prev) => ({
                      ...prev,
                      image: TEAM_MEMBER_IMAGE_TYPE_ERROR,
                    }));
                    return;
                  }
                  setField("image", cropped);
                  setShowExistingImagePreview(false);
                  setErrors((prev) => (prev.image ? { ...prev, image: undefined } : prev));
                })();
              }}
              className="sr-only"
              aria-required
            />
          </div>
          {errors.image && <p className={errorClassName}>{errors.image}</p>}
        </div>

        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="tm-mobile" className={labelClassName}>
            Mobile
            {reqMark}
          </label>
          <input
            id="tm-mobile"
            type="text"
            inputMode="numeric"
            ref={mobileFieldRef}
            value={values.mobile}
            onChange={(e) => setField("mobile", e.target.value)}
            maxLength={13}
            disabled={formLocked}
            className={cn(inputClassName, mobileError && inputErrorClassName)}
            aria-invalid={!!mobileError}
            aria-required
          />
          {mobileError && <p className={errorClassName}>{mobileError}</p>}
        </div>

        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="tm-display-order" className={labelClassName}>
            Display order
          </label>
          <input
            id="tm-display-order"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Enter display order number"
            value={values.displayOrder}
            onChange={(e) => setField("displayOrder", e.target.value)}
            onBlur={() =>
              setField("displayOrder", normalizeDisplayOrderValue(values.displayOrder))
            }
            disabled={formLocked}
            className={cn(inputClassName, errors.displayOrder && inputErrorClassName)}
            aria-invalid={!!errors.displayOrder}
            aria-describedby={errors.displayOrder ? "tm-display-order-error" : undefined}
          />
          {errors.displayOrder ? (
            <p id="tm-display-order-error" className={errorClassName}>
              {errors.displayOrder}
            </p>
          ) : (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Optional positive whole number. Empty skips sending display order.
            </p>
          )}
        </div>

        <div className="space-y-1 sm:col-span-2">
          <SingleSelectDropdown
            id="tm-team"
            className="w-full min-w-0 [&>button]:h-[41px]"
            dropdownMinWidth="min-w-0"
            label="Team"
            labelClassName={labelClassName}
            required
            value={values.team}
            onChange={(next) => setField("team", next)}
            options={[
              { value: "", label: "Select team" },
              ...TEAM_OPTIONS.map((opt) => ({ value: opt, label: opt })),
            ]}
            searchable
            searchPlaceholder="Search team..."
            listScroll="short"
            errorMessage={errors.team}
            errorClassName={errorClassName}
            variant="form"
            disabled={formLocked}
          />
        </div>

        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="tm-sectors" className={labelClassName}>
            Sectors
          </label>
          <div id="tm-sectors" aria-invalid={!!errors.sectorIds}>
            <MultiSelectFilter
              label={
                values.sectorIds.length
                  ? `${values.sectorIds.length} selected`
                  : "Select sector(s)"
              }
              values={values.sectorIds}
              onChange={(next) => setField("sectorIds", next)}
              options={TEAM_MEMBER_SECTOR_OPTIONS}
              searchable
              searchPlaceholder="Search sectors..."
              minWidthClassName="min-w-0"
              dropdownWidthClassName="w-full min-w-0"
              className="w-full"
              disabled={formLocked}
            />
          </div>
          {errors.sectorIds ? (
            <p className={errorClassName}>{errors.sectorIds}</p>
          ) : null}
          {values.sectorIds.length ? (
            <button
              type="button"
              disabled={formLocked}
              onClick={() => setField("sectorIds", [])}
              className="text-xs font-medium text-gray-600 underline underline-offset-2 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-50 dark:text-gray-300 dark:hover:text-gray-100"
            >
              Clear selected sectors
            </button>
          ) : null}
        </div>

        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="tm-facebook" className={labelClassName}>
            Facebook URL
          </label>
          <input
            id="tm-facebook"
            type="url"
            value={values.facebookUrl}
            onChange={(e) => setField("facebookUrl", e.target.value)}
            placeholder="https://www.facebook.com/..."
            maxLength={MAX_TEXT_LENGTH}
            disabled={formLocked}
            className={cn(inputClassName, errors.facebookUrl && inputErrorClassName)}
            aria-invalid={!!errors.facebookUrl}
          />
          {errors.facebookUrl && <p className={errorClassName}>{errors.facebookUrl}</p>}
          {!errors.facebookUrl && values.facebookUrl.length >= MAX_TEXT_LENGTH ? (
            <p className={limitHintClassName}>
              Only max {MAX_TEXT_LENGTH} characters are allowed.
            </p>
          ) : null}
        </div>

        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="tm-twitter" className={labelClassName}>
            Twitter URL
          </label>
          <input
            id="tm-twitter"
            type="url"
            value={values.twitterUrl}
            onChange={(e) => setField("twitterUrl", e.target.value)}
            placeholder="https://twitter.com/..."
            maxLength={MAX_TEXT_LENGTH}
            disabled={formLocked}
            className={cn(inputClassName, errors.twitterUrl && inputErrorClassName)}
            aria-invalid={!!errors.twitterUrl}
          />
          {errors.twitterUrl && <p className={errorClassName}>{errors.twitterUrl}</p>}
          {!errors.twitterUrl && values.twitterUrl.length >= MAX_TEXT_LENGTH ? (
            <p className={limitHintClassName}>
              Only max {MAX_TEXT_LENGTH} characters are allowed.
            </p>
          ) : null}
        </div>

        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="tm-linkedin" className={labelClassName}>
            LinkedIn URL
          </label>
          <input
            id="tm-linkedin"
            type="url"
            value={values.linkedinUrl}
            onChange={(e) => setField("linkedinUrl", e.target.value)}
            placeholder="https://www.linkedin.com/..."
            maxLength={MAX_TEXT_LENGTH}
            disabled={formLocked}
            className={cn(inputClassName, errors.linkedinUrl && inputErrorClassName)}
            aria-invalid={!!errors.linkedinUrl}
          />
          {errors.linkedinUrl && <p className={errorClassName}>{errors.linkedinUrl}</p>}
          {!errors.linkedinUrl && values.linkedinUrl.length >= MAX_TEXT_LENGTH ? (
            <p className={limitHintClassName}>
              Only max {MAX_TEXT_LENGTH} characters are allowed.
            </p>
          ) : null}
        </div>

        <div className="space-y-3 sm:col-span-2 rounded-xl border border-gray-200 bg-gray-50/60 p-3 dark:border-gray-700 dark:bg-gray-900/40">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">Role & Access</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Selecting a role enables portal access automatically. Credentials are sent only when a role is assigned.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="tm-role" className={labelClassName}>
              Role(s)
            </label>
            <div id="tm-role" aria-invalid={!!errors.roleIds}>
              <MultiSelectFilter
                label={values.roleIds.length ? `${values.roleIds.length} selected` : "Select role(s)"}
                values={values.roleIds}
                onChange={(next) => setField("roleIds", next)}
                options={roles.map((role) => ({ value: role.id, label: role.name }))}
                searchable
                searchPlaceholder="Search role..."
                minWidthClassName="min-w-0"
                dropdownWidthClassName="w-full min-w-0"
                className="w-full"
                disabled={formLocked}
              />
            </div>
            {errors.roleIds ? <p className={errorClassName}>{errors.roleIds}</p> : null}

            <div className="flex items-center gap-3">
              {values.roleIds.length ? (
                <button
                  type="button"
                  disabled={formLocked}
                  onClick={() => setField("roleIds", [])}
                  className="text-xs font-medium text-gray-600 underline underline-offset-2 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-50 dark:text-gray-300 dark:hover:text-gray-100"
                >
                  Clear selected roles
                </button>
              ) : null}
              {!roles.length ? (
                <button
                  type="button"
                  disabled={formLocked}
                  onClick={onOpenAddRole}
                  className="text-xs font-medium text-[#28a745] underline underline-offset-2 hover:text-[#1e7d32] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  + Add Role
                </button>
              ) : null}
            </div>
          </div>

          {selectedRoles.length ? (
            <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-950/60">
              {selectedRoles.map((role) =>
                role.description ? (
                  <p key={role.id} className="text-xs text-gray-600 dark:text-gray-300">
                    <span className="font-medium">{role.name}:</span> {role.description}
                  </p>
                ) : null
              )}
              <div className="flex flex-wrap gap-2">
                {groupedPreview.flatMap((group) =>
                  group.actions.map((action) => (
                    <span
                      key={`${group.module}.${action}`}
                      className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                    >
                      {group.module}: {action}
                    </span>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <button type="button" onClick={reset} className="hidden" />
    </form>
    </>
  );
});

TeamMemberForm.displayName = "TeamMemberForm";

