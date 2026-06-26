'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Download, Eye, EyeOff, Plus, Search, UserCheck, UserMinus, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import MainLayout from '@/components/layout/MainLayout';
import { partnerService, Partner, CreatePartnerDto, UpdatePartnerDto } from '@/services/partner.service';
import { PageBanner, PageLayout } from '@/components/ds';
import { PortalPagination } from '@/components/portal/portal-pagination';
import { portalListSummary } from '@/components/portal/portal-table';
import {
  VendorTeamMembersTable,
  type VendorTeamMemberRow,
} from '@/components/team-members/VendorTeamMembersTable';
import { FilterToggleButton } from '@/components/ds/filter-panel';
import TeamMembersFilterPanel from '@/components/team-members/TeamMembersFilterPanel';
import { cn } from '@/lib/cn';
import { ds } from '@/lib/design-system/tokens';
import { motion } from '@/lib/motion';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import RightDrawer from '@/components/ui/RightDrawer';
import { CountryCodeSelector } from '@/components/CountryCodeSelector';
import {
  splitStoredContactPhone,
  validateIndiaNationalMobileOnChange,
  validatePhone,
} from '@/lib/phoneValidation';
import { collapseMultipleSpaces } from '@/lib/collapseMultipleSpaces';
import { getVendorLoginEmailFormatError } from '@/lib/authEmailValidation';
import { validatePasswordStrength } from '@/lib/newPasswordStrength';
import {
  applyParsedTeamMemberFieldErrors,
  applyTeamMemberFieldErrors,
  hasTeamMemberFieldErrors,
  mergeTeamMemberFieldErrors,
  type TeamMemberFieldErrors,
} from '@/lib/parseTeamMemberFieldErrors';
import {
  collectDuplicateTeamMemberErrors,
  resolvePartnerId,
} from '@/lib/teamMemberDuplicateValidation';
import { parseVendorProfilePayload } from '@/lib/vendorProfile';
import { vendorService } from '@/services/vendor.service';

interface TeamMemberForm {
  name: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
}

function fullMobileFromDialAndNational(dial: string, nationalDigits: string): string {
  return `${dial}${String(nationalDigits ?? '').replace(/\D/g, '')}`;
}

async function loadVendorOwnerContact(): Promise<{ email?: string; mobile?: string }> {
  try {
    const raw = await vendorService.getProfile();
    const profile = parseVendorProfilePayload(raw);
    if (!profile) return {};
    return {
      email: String(profile.email ?? profile.vendor_email ?? '').trim() || undefined,
      mobile: String(profile.mobile ?? profile.vendor_phone ?? profile.vendorPhone ?? '').trim() || undefined,
    };
  } catch {
    return {};
  }
}

async function resolveDuplicateTeamMemberErrors(
  data: TeamMemberForm,
  mobilePhoneDial: string,
  partners: Partner[],
  editingPartnerId?: string
): Promise<TeamMemberFieldErrors> {
  const nationalDigits = String(data.mobile ?? '').replace(/\D/g, '');
  const mobileWithCountry = fullMobileFromDialAndNational(mobilePhoneDial, nationalDigits);

  let partnersForValidation = partners;
  try {
    partnersForValidation = await fetchAllPartnersForValidation();
  } catch {
    partnersForValidation = partners;
  }

  const ownerContact = await loadVendorOwnerContact();
  const extraContacts = ownerContact.email || ownerContact.mobile ? [ownerContact] : [];

  return collectDuplicateTeamMemberErrors(
    data.email,
    nationalDigits,
    mobileWithCountry,
    partnersForValidation,
    editingPartnerId,
    extraContacts
  );
}

async function fetchAllPartnersForValidation(): Promise<Partner[]> {
  const limit = 100;
  let page = 1;
  const seen = new Set<string>();
  const out: Partner[] = [];

  while (page <= 20) {
    const response = await partnerService.getPartners({ page, limit });
    const rows = toRecords(response).map(toPartnerRow);
    if (!rows.length) break;

    let added = 0;
    for (const row of rows) {
      const id = resolvePartnerId(row);
      if (!id || seen.has(id)) continue;
      seen.add(id);
      out.push(row);
      added += 1;
    }

    const meta = extractMeta(response, rows.length, limit);
    if (rows.length < limit || page >= meta.totalPages) break;
    page += 1;
  }

  return out;
}

interface AddTeamMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editingPartner?: Partner | null;
  existingPartners: Partner[];
}

type PartnerListMeta = {
  total: number;
  totalPages: number;
};

const toPartnerRow = (p: any): Partner => ({
  ...p,
  _id: String(p._id ?? p.id ?? '').trim() || undefined,
  mobile: p.phone || p.mobile,
  currentStatus:
    p.currentStatus !== undefined
      ? Number(p.currentStatus)
      : p.status === 2
        ? 2
        : p.status === 1
          ? 1
          : p.status === 0
            ? 0
            : p.status === true
              ? 1
              : 0,
  status:
    (p.status === 1 || p.currentStatus === 1 || p.status === true) &&
    p.status !== 2 &&
    p.currentStatus !== 2,
});

const toRecords = (value: unknown): any[] => {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== 'object') return [];
  const rec = value as Record<string, unknown>;

  const directArrayKeys = ['data', 'partners', 'items', 'rows', 'results', 'records', 'docs'] as const;
  for (const key of directArrayKeys) {
    if (Array.isArray(rec[key])) return rec[key] as any[];
  }

  const nestedObjectKeys = ['data', 'payload', 'result'] as const;
  for (const key of nestedObjectKeys) {
    const rows = toRecords(rec[key]);
    if (rows.length) return rows;
  }

  for (const value of Object.values(rec)) {
    if (Array.isArray(value)) return value as any[];
  }

  return [];
};

const extractMeta = (response: any, fallbackCount: number, pageSize: number): PartnerListMeta => {
  const fromResponse =
    Number(response?.total) ||
    Number(response?.count) ||
    Number(response?.totalCount) ||
    0;
  const fromData =
    Number(response?.data?.total) ||
    Number(response?.data?.count) ||
    Number(response?.data?.totalCount) ||
    Number(response?.data?.meta?.total) ||
    Number(response?.meta?.total) ||
    0;
  const total = fromResponse || fromData || fallbackCount;

  const pagesFromResponse =
    Number(response?.totalPages) ||
    Number(response?.pages) ||
    Number(response?.lastPage) ||
    0;
  const pagesFromData =
    Number(response?.data?.totalPages) ||
    Number(response?.data?.pages) ||
    Number(response?.data?.meta?.totalPages) ||
    Number(response?.meta?.totalPages) ||
    0;
  const totalPages = pagesFromResponse || pagesFromData || Math.max(1, Math.ceil(total / pageSize));

  return { total, totalPages };
};

const ADD_TEAM_MEMBER_FORM_ID = 'add-team-member-form';

const TEAM_MEMBER_NAME_MAX = 75;
const TEAM_MEMBER_NAME_MIN = 3;

function validateTeamMemberName(value: string): true | string {
  const t = String(value ?? '');
  const trimmed = t.trim();
  if (!trimmed) return 'Name is required';
  if (!/^[a-zA-Z ]+$/.test(t)) return 'Only letters and spaces are allowed';
  if (trimmed.length < TEAM_MEMBER_NAME_MIN) return 'Minimum 3 characters are allowed';
  if (t.length > TEAM_MEMBER_NAME_MAX) return 'Maximum 75 characters are allowed';
  return true;
}

function sanitizeTeamMemberNameInput(value: string): string {
  let v = String(value ?? '').replace(/[^a-zA-Z ]/g, '');
  v = collapseMultipleSpaces(v);
  if (v.length > TEAM_MEMBER_NAME_MAX) v = v.slice(0, TEAM_MEMBER_NAME_MAX);
  return v;
}

function validateTeamMemberConfirmPassword(
  value: string,
  password: string,
  isEdit: boolean
): true | string {
  const pwd = String(password ?? '').trim();
  const confirm = String(value ?? '').trim();
  if (isEdit && !pwd) return true;
  if (!confirm) return 'Please confirm your password';
  return confirm === pwd || 'Passwords do not match';
}

function AddTeamMemberModal({
  isOpen,
  onClose,
  onSuccess,
  editingPartner,
  existingPartners,
}: AddTeamMemberModalProps) {
  const labelClassName = 'block text-sm font-medium text-gray-700';
  const inputClassName =
    'h-10 min-h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D]';
  const inputErrorClassName = 'border-red-300 focus:border-red-400 focus:ring-red-200';

  const [mobilePhoneDial, setMobilePhoneDial] = useState('+91');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
    trigger,
    clearErrors,
    setError,
  } = useForm<TeamMemberForm>();

  const passwordValue = watch('password');
  const isEdit = Boolean(editingPartner);

  const validateTeamMemberPassword = (value: string): true | string => {
    if (isEdit && !String(value ?? '').trim()) return true;
    return validatePasswordStrength(value, { emptyMessage: 'Password is required' });
  };

  useEffect(() => {
    if (!isOpen) return;

    if (editingPartner) {
      const stored = editingPartner.mobile || (editingPartner as { phone?: string }).phone || '';
      const mobileParts = splitStoredContactPhone(stored);
      setMobilePhoneDial(mobileParts.dialCode);
      setShowPassword(false);
      setShowConfirmPassword(false);
      reset({
        name: editingPartner.name ?? '',
        email: editingPartner.email ?? '',
        mobile: mobileParts.nationalDigits,
        password: '',
        confirmPassword: '',
      });
    } else {
      setMobilePhoneDial('+91');
      setShowPassword(false);
      setShowConfirmPassword(false);
      reset({
        name: '',
        email: '',
        mobile: '',
        password: '',
        confirmPassword: '',
      });
    }
  }, [editingPartner, isOpen, reset]);

  const onSubmit = async (data: TeamMemberForm) => {
    try {
      const editingPartnerId = editingPartner ? resolvePartnerId(editingPartner) : undefined;
      const duplicateErrors = await resolveDuplicateTeamMemberErrors(
        data,
        mobilePhoneDial,
        existingPartners,
        editingPartnerId
      );
      if (hasTeamMemberFieldErrors(duplicateErrors)) {
        applyParsedTeamMemberFieldErrors(setError, clearErrors, duplicateErrors);
        return;
      }

      const nationalDigits = String(data.mobile ?? '').replace(/\D/g, '');
      const mobileWithCountry = fullMobileFromDialAndNational(mobilePhoneDial, nationalDigits);

      if (editingPartner) {
        const partnerId = resolvePartnerId(editingPartner);
        if (!partnerId) {
          toast.error('Team member id is missing.');
          return;
        }
        const updateData: UpdatePartnerDto = {
          name: data.name.trim(),
          email: data.email.trim(),
          mobile: mobileWithCountry,
        };
        if (data.password.trim()) {
          updateData.password = data.password;
          updateData.confirmPassword = data.confirmPassword;
        }
        await partnerService.updatePartner(partnerId, updateData);
        toast.success('Team member updated successfully');
      } else {
        const createData: CreatePartnerDto = {
          name: data.name.trim(),
          email: data.email.trim(),
          mobile: mobileWithCountry,
          password: data.password,
          confirmPassword: data.confirmPassword,
        };
        await partnerService.createPartner(createData);
        toast.success('Team member added successfully');
      }
      setMobilePhoneDial('+91');
      setShowPassword(false);
      setShowConfirmPassword(false);
      reset();
      onClose();
      onSuccess();
    } catch (error: unknown) {
      const apiErrors = applyTeamMemberFieldErrors(error, setError, clearErrors);
      const clientDuplicateErrors = await resolveDuplicateTeamMemberErrors(
        data,
        mobilePhoneDial,
        existingPartners,
        editingPartner ? resolvePartnerId(editingPartner) : undefined
      );
      const mergedErrors = mergeTeamMemberFieldErrors(apiErrors, clientDuplicateErrors);
      if (hasTeamMemberFieldErrors(mergedErrors)) {
        applyParsedTeamMemberFieldErrors(setError, clearErrors, mergedErrors);
        return;
      }

      const err = error as { response?: { data?: { message?: unknown } }; message?: string };
      const msg = err.response?.data?.message;
      const text =
        typeof msg === 'string'
          ? msg
          : Array.isArray(msg)
            ? msg.map(String).join(', ')
            : err.message || 'Operation failed';
      toast.error(text);
    }
  };

  if (!isOpen) return null;

  return (
    <RightDrawer
      open={isOpen}
      title={editingPartner ? 'Edit Team Member' : 'Add Team Member'}
      desktopWidthPx={560}
      onClose={() => {
        setMobilePhoneDial('+91');
        setShowPassword(false);
        setShowConfirmPassword(false);
        reset();
        onClose();
      }}
      footer={
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setMobilePhoneDial('+91');
              setShowPassword(false);
              setShowConfirmPassword(false);
              reset();
              onClose();
            }}
            className="h-10 inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            className="h-10 min-w-[90px] inline-flex items-center justify-center px-4 bg-[#15803D] text-white rounded-lg hover:bg-[#166534] transition-colors text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => void handleSubmit(onSubmit)()}
          >
            {isSubmitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      }
    >
      <form id={ADD_TEAM_MEMBER_FORM_ID} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1">
          <label className={labelClassName}>
            Name <span className="text-red-500">*</span>
          </label>
          <input
            {...register('name', {
              validate: validateTeamMemberName,
              onChange: (e) => {
                const el = e.target as HTMLInputElement;
                const next = sanitizeTeamMemberNameInput(el.value);
                if (next !== el.value) el.value = next;
                clearErrors('name');
                void trigger('name');
              },
            })}
            type="text"
            placeholder="Enter name"
            className={`${inputClassName} ${errors.name ? inputErrorClassName : ''}`}
            autoComplete="name"
            disabled={isSubmitting}
          />
          {errors.name && (
            <p className="mt-1 text-sm font-medium text-red-500 dark:text-red-500" role="alert">
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label className={labelClassName}>
            Email  <span className="text-red-500">*</span>
          </label>
          <input
            {...register('email', {
              validate: (v) => {
                const err = getVendorLoginEmailFormatError(v);
                return err === undefined ? true : err;
              },
              onChange: (e) => {
                const el = e.target as HTMLInputElement;
                const next = collapseMultipleSpaces(el.value);
                if (next !== el.value) el.value = next;
                clearErrors('email');
                void trigger('email');
              },
            })}
            type="text"
            inputMode="email"
            placeholder="Enter email address"
            className={`${inputClassName} ${errors.email ? inputErrorClassName : ''}`}
            autoComplete="email"
            disabled={isSubmitting}
          />
          {errors.email && (
            <p className="mt-1 text-sm font-medium text-red-500 dark:text-red-500" role="alert">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label className={labelClassName}>
            Mobile <span className="text-red-500">*</span>
          </label>
          <div
            className={`relative flex h-10 w-full rounded-lg border bg-white transition-colors focus-within:outline-none focus-within:ring-2 focus-within:ring-[#15803D]/20 focus-within:border-[#15803D] ${
              errors.mobile ? inputErrorClassName : 'border-gray-200'
            }`}
          >
            <CountryCodeSelector
              value={mobilePhoneDial}
              onChange={(dialCode) => {
                setMobilePhoneDial(dialCode);
                void trigger('mobile');
              }}
              buttonClassName="h-10 w-[118px] shrink-0 border-0 border-r border-gray-200 rounded-none rounded-l-lg"
              dropdownClassName="z-[9999]"
              disabled={isSubmitting}
            />
            <input
              {...register('mobile', {
                onChange: (e) => {
                  let digits = String(e.target.value ?? '').replace(/\D/g, '');
                  if (mobilePhoneDial === '+91') digits = digits.slice(0, 10);
                  (e.target as HTMLInputElement).value = digits;
                  clearErrors('mobile');
                  void trigger('mobile');
                },
                validate: (value) => {
                  const digits = String(value ?? '').replace(/\D/g, '');
                  if (mobilePhoneDial !== '+91') {
                    if (!digits) return 'Mobile number is required';
                    const nonIndiaError = validatePhone(
                      { countryCode: mobilePhoneDial, number: digits },
                      true,
                      'Mobile number'
                    );
                    return nonIndiaError ? 'Invalid phone number for selected country code.' : true;
                  }
                  return validateIndiaNationalMobileOnChange(digits, {
                    empty: 'Mobile number is required',
                    prefix: 'Indian mobile numbers must start with 6, 7, 8, or 9',
                    incomplete: 'Enter a 10-digit mobile number.',
                    invalid: 'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
                    tenDigits: 'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
                  });
                },
              })}
              type="tel"
              placeholder={
                mobilePhoneDial === '+91' ? 'Enter 10-digit mobile number' : 'Enter mobile number'
              }
              className="min-w-0 flex-1 border-0 bg-transparent py-2 pr-3 pl-3 text-sm text-gray-900 placeholder-gray-400 outline-none disabled:cursor-not-allowed"
              autoComplete="tel"
              disabled={isSubmitting}
            />
          </div>
          {errors.mobile && (
            <p className="mt-1 text-sm font-medium text-red-500 dark:text-red-500" role="alert">
              {errors.mobile.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label className={labelClassName}>
            Password {!isEdit && <span className="text-red-500">*</span>}
          </label>
          <div className="relative">
            <input
              {...register('password', {
                validate: validateTeamMemberPassword,
                onChange: (e) => {
                  const el = e.target as HTMLInputElement;
                  const next = collapseMultipleSpaces(el.value);
                  if (next !== el.value) el.value = next;
                  clearErrors('password');
                  void trigger('password');
                  void trigger('confirmPassword');
                },
              })}
              type={showPassword ? 'text' : 'password'}
              placeholder={isEdit ? 'Enter new password (optional)' : 'Enter password'}
              className={`${inputClassName} pr-10 ${errors.password ? inputErrorClassName : ''}`}
              autoComplete="new-password"
              disabled={isSubmitting}
            />
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 disabled:pointer-events-none disabled:opacity-40"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-sm font-medium text-red-500 dark:text-red-500" role="alert">
              {errors.password.message}
            </p>
          )}
          {isEdit ? (
            <p className="text-xs text-gray-500">Leave blank to keep the current password.</p>
          ) : null}
        </div>

        <div className="space-y-1">
          <label className={labelClassName}>
            Confirm Password{' '}
            {!isEdit || passwordValue?.trim() ? <span className="text-red-500">*</span> : null}
          </label>
          <div className="relative">
            <input
              {...register('confirmPassword', {
                validate: (value) =>
                  validateTeamMemberConfirmPassword(value, passwordValue, isEdit),
                onChange: (e) => {
                  const el = e.target as HTMLInputElement;
                  const next = collapseMultipleSpaces(el.value);
                  if (next !== el.value) el.value = next;
                  clearErrors('confirmPassword');
                  void trigger('confirmPassword');
                  void trigger('password');
                },
              })}
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder={isEdit ? 'Re-enter new password' : 'Re-enter password'}
              className={`${inputClassName} pr-10 ${errors.confirmPassword ? inputErrorClassName : ''}`}
              autoComplete="new-password"
              disabled={isSubmitting}
            />
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setShowConfirmPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 disabled:pointer-events-none disabled:opacity-40"
              aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-sm font-medium text-red-500 dark:text-red-500" role="alert">
              {errors.confirmPassword.message}
            </p>
          )}
          {isEdit ? (
            <p className="text-xs text-gray-500">Required only when changing the password.</p>
          ) : null}
        </div>
      </form>
    </RightDrawer>
  );
}

type SortKey = 'name' | 'email' | 'mobile' | null;
type SortDir = 'asc' | 'desc';

export default function TeamMembersPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [pendingStatusRow, setPendingStatusRow] = useState<VendorTeamMemberRow | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const isFiltersActive = pageSize !== 10;

  const fetchPartners = async () => {
    try {
      setLoading(true);
      const response = await partnerService.getPartners({
        page: currentPage,
        limit: pageSize,
        search: appliedSearch || undefined,
      });
      
      const rawRows = toRecords(response);
      const partnersList: Partner[] = rawRows.map(toPartnerRow);
      const meta = extractMeta(response, partnersList.length, pageSize);

      setPartners(partnersList);
      setTotal(meta.total);
      setTotalPages(meta.totalPages);
    } catch (error: any) {
      console.error('Error fetching partners:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load team members';
      
      // More specific error messages
      if (error.response?.status === 404) {
        toast.error('Partners endpoint not found. Please check if the API route is implemented.');
      } else if (error.response?.status === 401) {
        toast.error('Unauthorized. Please login again.');
      } else if (error.response?.status === 403) {
        toast.error('Access forbidden. You may not have permission to view partners.');
      } else {
        toast.error(errorMessage);
      }
      
      setPartners([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, pageSize, appliedSearch]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      setAppliedSearch(search.trim());
      setCurrentPage(1);
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [search]);

  const handleToggleStatusClick = (row: VendorTeamMemberRow) => {
    setPendingStatusRow(row);
  };

  const handleCancelStatusChange = () => {
    if (isTogglingStatus) return;
    setPendingStatusRow(null);
  };

  const handleConfirmStatusChange = async () => {
    if (!pendingStatusRow || isTogglingStatus) return;

    const row = pendingStatusRow;
    const partner = partners.find((p) => resolvePartnerId(p) === row.id);
    if (!partner) {
      setPendingStatusRow(null);
      return;
    }

    setIsTogglingStatus(true);
    try {
      const currentStatusValue =
        (partner as { currentStatus?: number }).currentStatus !== undefined
          ? Number((partner as { currentStatus?: number }).currentStatus)
          : (partner as { status?: number }).status !== undefined &&
              typeof (partner as { status?: number }).status === 'number'
            ? Number((partner as { status?: number }).status)
            : 0;

      if (currentStatusValue === 2) {
        toast.error('Cannot toggle deleted records. Please restore first.');
        setPendingStatusRow(null);
        return;
      }

      const currentStatus = currentStatusValue === 1 ? 1 : 0;
      await partnerService.togglePartnerStatus(resolvePartnerId(partner), currentStatus);

      const newStatus = currentStatus === 1 ? 0 : 1;
      toast.success(
        newStatus === 0
          ? 'Team member deactivated successfully'
          : 'Team member activated successfully'
      );

      setPendingStatusRow(null);
      fetchPartners();
    } catch (error: unknown) {
      console.error('Toggle status error:', error);
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      toast.error(err.response?.data?.message || err.message || 'Failed to update status');
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const handleEdit = (row: VendorTeamMemberRow) => {
    const partner = partners.find((p) => resolvePartnerId(p) === row.id);
    if (!partner) {
      toast.error('Team member not found.');
      return;
    }
    setEditingPartner(partner);
    setIsModalOpen(true);
  };

  const handleAddNew = () => {
    setEditingPartner(null);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingPartner(null);
  };

  const startIndex = (currentPage - 1) * pageSize;

  const rows: VendorTeamMemberRow[] = useMemo(
    () =>
      partners.map((p) => ({
        id: resolvePartnerId(p),
        name: p.name,
        email: p.email,
        mobile: (p as any).mobile || (p as any).phone || '',
        status: !!(p as any).status,
        currentStatus: Number(
          (p as any).currentStatus ?? ((p as any).status === 2 ? 2 : (p as any).status ? 1 : 0)
        ),
      })),
    [partners]
  );

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const sorted = [...rows].sort((a, b) => {
      const av = String(a[sortKey] ?? '').toLowerCase();
      const bv = String(b[sortKey] ?? '').toLowerCase();
      const cmp = av.localeCompare(bv);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return sorted;
  }, [rows, sortKey, sortDir]);

  const teamStats = useMemo(
    () => ({
      total,
      active: rows.filter((r) => r.status && r.currentStatus !== 2).length,
      inactive: rows.filter((r) => !r.status && r.currentStatus !== 2).length,
    }),
    [rows, total]
  );

  const footerSummary = portalListSummary(startIndex, sortedRows.length, total);

  return (
    <MainLayout>
      <PageLayout>
        <PageBanner
          title="Team Members"
          subtitle="Manage vendor team members"
          breadcrumb={['Home', 'Team Members']}
          stats={[
            {
              id: 'total',
              label: 'Team Members',
              value: String(teamStats.total),
              icon: Users,
            },
            {
              id: 'active',
              label: 'Active',
              value: String(teamStats.active),
              icon: UserCheck,
            },
            {
              id: 'inactive',
              label: 'Inactive',
              value: String(teamStats.inactive),
              icon: UserMinus,
            },
          ]}
        />

        <div className={cn(motion.card, 'overflow-hidden')}>
          <div className={ds.table.toolbar}>
            <div className="min-w-0">
              <h2 className={ds.type.sectionTitle}>All team members</h2>
              <p className={ds.type.caption}>
                {total} {total === 1 ? 'member' : 'members'}
                {appliedSearch ? ' · filtered' : ''}
              </p>
            </div>

            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
              <div className="relative min-w-[12rem] flex-1 sm:max-w-xs" role="search">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <input
                  type="search"
                  placeholder="Search by name or email"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search by name or email"
                  className={cn(motion.input, 'pl-9')}
                />
              </div>

              <FilterToggleButton
                active={filtersOpen || isFiltersActive}
                count={isFiltersActive ? 1 : 0}
                onClick={() => setFiltersOpen((open) => !open)}
              />

              {!loading && rows.length > 0 ? (
                <button
                  type="button"
                  className={motion.btnOutline}
                  onClick={() => toast.success('Export started')}
                >
                  <Download className="h-4 w-4" />
                  Export
                </button>
              ) : null}

              <button type="button" className={motion.btnPrimary} onClick={handleAddNew}>
                <Plus className="h-4 w-4" />
                Add Team Member
              </button>
            </div>
          </div>

          <TeamMembersFilterPanel
            open={filtersOpen}
            applied={{ pageSize }}
            onClose={() => setFiltersOpen(false)}
            onClear={() => {
              setPageSize(10);
              setCurrentPage(1);
            }}
            onApply={(next) => {
              setPageSize(next.pageSize);
              setCurrentPage(1);
            }}
          />

          <VendorTeamMembersTable
            members={sortedRows}
            onToggleStatus={handleToggleStatusClick}
            onEdit={handleEdit}
            startIndex={startIndex}
            sortKey={sortKey}
            sortDir={sortDir}
            onSortChange={({ key, dir }) => {
              setSortKey(key);
              setSortDir(dir);
            }}
            emptyMessage={
              loading ? 'Loading team members...' : 'No team members found matching your search.'
            }
          />

          <div className={cn(ds.table.footer, 'flex-col gap-3 sm:flex-row sm:items-center sm:justify-between')}>
            <p className={ds.type.micro}>{footerSummary}</p>
            <PortalPagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              disabled={loading}
            />
          </div>
        </div>
      </PageLayout>

      <AddTeamMemberModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onSuccess={() => {
          setCurrentPage(1);
          fetchPartners();
        }}
        editingPartner={editingPartner}
        existingPartners={partners}
      />

      <ConfirmActionModal
        open={!!pendingStatusRow}
        title={pendingStatusRow?.status ? 'Deactivate team member?' : 'Activate team member?'}
        description={
          pendingStatusRow ? (
            <span>
              Are you sure you want to {pendingStatusRow.status ? 'deactivate' : 'activate'}{' '}
              <span className="font-semibold">{pendingStatusRow.name}</span>?
            </span>
          ) : null
        }
        cancelLabel="No"
        confirmLabel={pendingStatusRow?.status ? 'Yes, Deactivate' : 'Yes, Activate'}
        confirmVariant={pendingStatusRow?.status ? 'danger' : 'primary'}
        onCancel={handleCancelStatusChange}
        onConfirm={() => void handleConfirmStatusChange()}
        isLoading={isTogglingStatus}
        loadingConfirmLabel="Saving…"
      />
    </MainLayout>
  );
}
