'use client';

import { Suspense, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { flushSync } from 'react-dom';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm, type SubmitErrorHandler } from 'react-hook-form';
import toast from 'react-hot-toast';
import MainLayout from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/portal-shell';
import {
  vendorService,
  type VendorProfileUpdatePayload,
  buildVendorContactsApiPayload,
} from '@/services/vendor.service';
import { Building2, Mail, Briefcase } from 'lucide-react';
import { vendorPath } from '@/lib/publicPath';
import { cn } from '@/lib/cn';
import { motion } from '@/lib/motion';
import {
  getVendorProfileFormValues,
  isVendorBasicProfileComplete,
  isVendorContactsProfileComplete,
  isVendorProfileCompleteForDashboard,
  markVendorDashboardProfileReady,
  type VendorProfileFormValues,
} from '@/lib/vendorProfile';
import { getGstCertificateBillingMismatchMessage } from '@/lib/indiaGstBilling';
import { getVendorLoginEmailFormatError } from '@/lib/authEmailValidation';
import { collapseMultipleSpaces } from '@/lib/collapseMultipleSpaces';
import { VENDOR_FIELD_ERROR_TEXT_SM } from '@/lib/vendorFieldErrorTextClass';
import { splitStoredContactPhone, validatePhone, validateIndiaNationalMobileOnChange } from '@/lib/phoneValidation';
import { CountryCodeSelector } from '@/components/CountryCodeSelector';
import {
  ProfileDropzoneUpload,
  isCompanyLogoImageFile,
} from '@/components/profile/ProfileDropzoneUpload';
import {
  STANDARD_DOCUMENT_ACCEPT_STRING,
  STANDARD_DOCUMENT_USER_MESSAGE,
  isStandardDocumentFileAllowed,
} from '@/lib/standardDocumentUpload';
import { dispatchVendorProfileAccessRefresh } from '@/lib/vendorNavEvents';
import { useVendorNavGate } from '@/context/VendorNavGateContext';

interface ProfileForm {
  companyName: string;
  name: string;
  designation: string;
  email: string;
  mobile: string;
}

interface ContactPersonsForm {
  technicalContactName: string;
  technicalContactEmail: string;
  technicalContactPhone: string;
  technicalContactDesignation: string;
  marketingContactName: string;
  marketingContactEmail: string;
  marketingContactPhone: string;
  marketingContactDesignation: string;
}

/** Company logo (.jpg / .jpeg / .png): max 5 MiB. */
const MAX_LOGO_BYTES = 5 * 1024 * 1024;
/** GST & PAN (JPEG or PDF): max 500 KiB each — enforced in the dropzone and again on save. */
const MAX_GST_PAN_BYTES = 500 * 1024;

const LOGO_MAX_SIZE_MSG = 'Company logo must be 5 MB or smaller.';
const LOGO_TYPE_MSG = 'Only .jpg, .jpeg, or .png images are allowed.';
const GST_MAX_SIZE_MSG = 'GST certificate must be 500 KB or smaller.';
const PAN_MAX_SIZE_MSG = 'PAN card must be 500 KB or smaller.';

/** Inline upload errors (logo / GST / PAN) — matches typical required field copy. */
const UPLOAD_FIELD_REQUIRED_MSG = 'This field is required';

function normalizeMobile(value: string) {
  return String(value ?? '').trim().replace(/\s+/g, '');
}

/** Full mobile string for duplicate probe / initial ref (dial + digits, spaces stripped). */
function fullMobileFromDialAndNational(dial: string, nationalDigits: string): string {
  return normalizeMobile(`${dial}${String(nationalDigits ?? '').replace(/\D/g, '')}`);
}

function readProfileApiMessage(err: unknown): string {
  const e = err as { response?: { data?: unknown }; message?: string };
  const data = e?.response?.data;
  if (data == null) return String(e?.message || '').trim();
  if (typeof data === 'string') return data.trim();
  if (typeof data === 'object') {
    const o = data as Record<string, unknown>;
    if (typeof o.message === 'string') return o.message.trim();
    if (typeof o.error === 'string') return o.error.trim();
  }
  return '';
}

/** Backend message meaning "this phone is already taken" — used outside RHF so `trigger('mobile')` does not clear it. */
function getMobileDuplicateApiMessage(message: string): string | null {
  const m = message.trim();
  if (!m) return null;
  const lower = m.toLowerCase();
  if (/(phone|mobile)(\s+number)?\s+already\s+exists/i.test(m)) return m;
  if (/\bphone\s+number\b/.test(lower) && /\balready\s+exists\b/.test(lower)) return m;
  if (/\balready\s+exists\b/.test(lower) && /\b(phone|mobile|contact)\b/.test(lower)) return m;
  return null;
}

const PROFILE_UNIQUENESS_DEBOUNCE_MS = 750;

/** Contact tab: name & designation — same 3–75 rules as Basic (letters/spaces only). */
const CONTACT_LETTERS_ONLY_MSG = 'Only letters (A–Z, a–z) and spaces are allowed';

const PROFILE_NAME_DESIGNATION_MIN = 3;
const PROFILE_NAME_DESIGNATION_MAX = 75;
/** Shown under Name / Designation when length hits the cap (on change); `maxLength` prevents the generic validator from firing for “too long”. */
const PROFILE_NAME_DESIGNATION_MAX_LENGTH_HINT = `Maximum ${PROFILE_NAME_DESIGNATION_MAX} characters are allowed.`;

function sanitizeContactLettersOnly(value: string): string {
  return collapseMultipleSpaces(String(value ?? '').replace(/[^a-zA-Z\s]/g, '')).slice(
    0,
    PROFILE_NAME_DESIGNATION_MAX
  );
}

/** Basic tab Name / Designation: letters + spaces only (length min/max enforced via validate on change). */
function sanitizeProfileNameDesignationInput(value: string): string {
  return sanitizeContactLettersOnly(value);
}

function validateProfileNameDesignationField(value: unknown, label: string): true | string {
  const t = String(value ?? '').trim();
  if (!t) return `${label} is required`;
  if (!/^[a-zA-Z]+(?: [a-zA-Z]+)*$/.test(t)) return CONTACT_LETTERS_ONLY_MSG;
  if (t.length < PROFILE_NAME_DESIGNATION_MIN) {
    return `${label} must be at least ${PROFILE_NAME_DESIGNATION_MIN} characters`;
  }
  if (t.length > PROFILE_NAME_DESIGNATION_MAX) {
    return `${label} can be at most ${PROFILE_NAME_DESIGNATION_MAX} characters`;
  }
  return true;
}

type ContactLetterField =
  | 'technicalContactName'
  | 'technicalContactDesignation'
  | 'marketingContactName'
  | 'marketingContactDesignation';

type ProfileLetterField = 'name' | 'designation';

type ProfileTab = 'basic' | 'contact';

const iconInputCls =
  'pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground';

function EditProfilePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setRequireProfileShellLock } = useVendorNavGate();
  const redirectedFromDashboard = searchParams.get('from') === 'dashboard';
  const profileMissingSection = searchParams.get('missing');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ProfileTab>('basic');
  const [companyLogoFile, setCompanyLogoFile] = useState<File | null>(null);
  const [gstPdfFile, setGstPdfFile] = useState<File | null>(null);
  const [panPdfFile, setPanPdfFile] = useState<File | null>(null);
  const [existingLogoUrl, setExistingLogoUrl] = useState<string | null>(null);
  const [existingGstUrl, setExistingGstUrl] = useState<string | null>(null);
  const [existingPanUrl, setExistingPanUrl] = useState<string | null>(null);
  const [companyLogoRemoved, setCompanyLogoRemoved] = useState(false);
  const [gstPdfRemoved, setGstPdfRemoved] = useState(false);
  const [panPdfRemoved, setPanPdfRemoved] = useState(false);
  const [logoError, setLogoError] = useState('');
  const [gstPdfError, setGstPdfError] = useState('');
  const [panPdfError, setPanPdfError] = useState('');
  /** From API: GSTIN and billing state for GST document rules. */
  const [profileGstNumber, setProfileGstNumber] = useState('');
  const [profileBillingStateRaw, setProfileBillingStateRaw] = useState('');
  const [technicalContactPhoneDial, setTechnicalContactPhoneDial] = useState('+91');
  const [marketingContactPhoneDial, setMarketingContactPhoneDial] = useState('+91');
  const [basicMobilePhoneDial, setBasicMobilePhoneDial] = useState('+91');
  /** Server-side duplicate mobile message (kept out of RHF `errors.mobile` so `trigger('mobile')` does not clear it). */
  const [basicMobileApiError, setBasicMobileApiError] = useState('');

  const initialMobileRef = useRef('');
  const profileReadyRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const probeSeqRef = useRef(0);

  const {
    register,
    handleSubmit,
    clearErrors,
    trigger,
    getValues,
    watch,
    formState: { errors, isSubmitting },
    reset,
    setValue,
  } = useForm<ProfileForm>({
    mode: 'onChange',
    reValidateMode: 'onChange',
  });

  const {
    register: registerContact,
    handleSubmit: handleContactSubmit,
    reset: resetContact,
    getValues: getContactValues,
    setValue: setContactValue,
    clearErrors: clearContactErrors,
    trigger: triggerContact,
    watch: watchContact,
    formState: { errors: contactErrors, isSubmitting: savingContacts },
  } = useForm<ContactPersonsForm>({
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      technicalContactName: '',
      technicalContactEmail: '',
      technicalContactPhone: '',
      technicalContactDesignation: '',
      marketingContactName: '',
      marketingContactEmail: '',
      marketingContactPhone: '',
      marketingContactDesignation: '',
    },
  });

  const mobileWatch = watch('mobile');
  const nameWatch = watch('name');
  const designationWatch = watch('designation');
  const technicalContactDesignationWatch = watchContact('technicalContactDesignation');
  const marketingContactDesignationWatch = watchContact('marketingContactDesignation');
  const profileUiLocked = isSubmitting || savingContacts;

  const applyBasicMobileDuplicateFromApi = useCallback((message: string) => {
    const m = getMobileDuplicateApiMessage(message);
    if (!m) return false;
    flushSync(() => {
      setActiveTab('basic');
      setBasicMobileApiError(m);
    });
    document.getElementById('profile-basic-mobile')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  }, []);

  const applyVendorProfileContactPhones = useCallback(
    (v: VendorProfileFormValues) => {
      const tech = splitStoredContactPhone(v.technicalContactPhone);
      const mkt = splitStoredContactPhone(v.marketingContactPhone);
      setTechnicalContactPhoneDial(tech.dialCode);
      setMarketingContactPhoneDial(mkt.dialCode);
      resetContact({
        technicalContactName: sanitizeContactLettersOnly(v.technicalContactName),
        technicalContactEmail: v.technicalContactEmail,
        technicalContactPhone: tech.nationalDigits,
        technicalContactDesignation: sanitizeContactLettersOnly(v.technicalContactDesignation),
        marketingContactName: sanitizeContactLettersOnly(v.marketingContactName),
        marketingContactEmail: v.marketingContactEmail,
        marketingContactPhone: mkt.nationalDigits,
        marketingContactDesignation: sanitizeContactLettersOnly(v.marketingContactDesignation),
      });
    },
    [resetContact]
  );

  const applyProfileLettersOnly = useCallback(
    (name: ProfileLetterField) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const el = e.target;
      const raw = el.value;
      const next = sanitizeProfileNameDesignationInput(raw);
      clearErrors(name);
      el.value = next;
      setValue(name, next, { shouldValidate: true, shouldDirty: true });
      void trigger(name);
    },
    [setValue, clearErrors, trigger]
  );

  /** Contact tab: collapse consecutive whitespace to a single space (tabs/newlines/spaces). */
  const applyContactSingleSpace = useCallback(
    (name: keyof ContactPersonsForm) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const el = e.target;
      const next = collapseMultipleSpaces(el.value);
      if (next !== el.value) {
        el.value = next;
        setContactValue(name, next, { shouldValidate: true, shouldDirty: true });
      }
    },
    [setContactValue]
  );

  /** Contact name / designation: strip non-letters, collapse spaces (validated on change). */
  const applyContactLettersOnly = useCallback(
    (name: ContactLetterField) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const el = e.target;
      const raw = el.value;
      const next = sanitizeContactLettersOnly(raw);
      clearContactErrors(name);
      el.value = next;
      setContactValue(name, next, { shouldValidate: true, shouldDirty: true });
      void triggerContact(name);
    },
    [setContactValue, clearContactErrors, triggerContact]
  );

  const inputBaseClass = useMemo(
    () =>
      'w-full rounded-md border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-70',
    []
  );
  const inputWithIconClass = `${inputBaseClass} pl-9`;
  const inputErrorClass = 'border-destructive/50 focus:border-destructive focus:ring-destructive/15';
  const labelClass = 'text-sm font-medium text-foreground';
  const errorTextClass = VENDOR_FIELD_ERROR_TEXT_SM;

  const buildProfilePayload = useCallback(
    (profileData: ProfileForm): VendorProfileUpdatePayload => {
      const hasNewPanFile = Boolean(panPdfFile);
      const panRemoved = panPdfRemoved && !panPdfFile;
      /** When keeping the existing PAN document, mirror its URL in `panNumber` (same value the API exposes as `pan`). */
      const panNumberToSend =
        !hasNewPanFile && !panRemoved && existingPanUrl ? existingPanUrl : undefined;

      return {
        ...profileData,
        mobile: `${basicMobilePhoneDial}${String(profileData.mobile ?? '').replace(/\D/g, '')}`,
        companyLogo: companyLogoFile ?? undefined,
        gstDocument: gstPdfFile ?? undefined,
        panDocument: panPdfFile ?? undefined,
        panNumber: panNumberToSend,
        removeCompanyLogo: companyLogoRemoved && !companyLogoFile,
        removeGstDocument: gstPdfRemoved && !gstPdfFile,
        removePanDocument: panRemoved,
      };
    },
    [
      basicMobilePhoneDial,
      companyLogoFile,
      gstPdfFile,
      panPdfFile,
      companyLogoRemoved,
      gstPdfRemoved,
      panPdfRemoved,
      existingPanUrl,
    ]
  );

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await vendorService.getProfile();
        const v = getVendorProfileFormValues(response);
        const mobileParts = splitStoredContactPhone(v.mobile);
        setBasicMobilePhoneDial(mobileParts.dialCode);
        reset({
          companyName: v.companyName,
          name: sanitizeProfileNameDesignationInput(v.name),
          designation: sanitizeProfileNameDesignationInput(v.designation),
          email: v.email,
          mobile: mobileParts.nationalDigits,
        });
        void trigger('name');
        void trigger('designation');
        setExistingLogoUrl(v.companyLogoUrl);
        setExistingGstUrl(v.gstDocumentUrl);
        setExistingPanUrl(v.panDocumentUrl);
        setCompanyLogoFile(null);
        setGstPdfFile(null);
        setPanPdfFile(null);
        setCompanyLogoRemoved(false);
        setGstPdfRemoved(false);
        setPanPdfRemoved(false);
        setLogoError('');
        setGstPdfError('');
        setPanPdfError('');
        setBasicMobileApiError('');
        setProfileGstNumber(v.gstNumber);
        setProfileBillingStateRaw(v.billingStateRaw);
        initialMobileRef.current = fullMobileFromDialAndNational(mobileParts.dialCode, mobileParts.nationalDigits);
        profileReadyRef.current = true;
        applyVendorProfileContactPhones(v);
        if (isVendorProfileCompleteForDashboard(v)) {
          markVendorDashboardProfileReady();
          dispatchVendorProfileAccessRefresh();
        }
      } catch {
        toast.error('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [reset, applyVendorProfileContactPhones, trigger]);

  useEffect(() => {
    if (profileMissingSection === 'contacts') {
      setActiveTab('contact');
    }
  }, [profileMissingSection]);

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    if (loading || !profileReadyRef.current || profileUiLocked) {
      return;
    }

    const national = String(mobileWatch ?? '').replace(/\D/g, '');
    const currentFull = fullMobileFromDialAndNational(basicMobilePhoneDial, national);
    if (currentFull === initialMobileRef.current) {
      clearErrors('mobile');
      setBasicMobileApiError('');
      return;
    }

    debounceTimerRef.current = setTimeout(async () => {
      debounceTimerRef.current = null;
      const seq = ++probeSeqRef.current;

      const ok = await trigger();
      if (!ok || seq !== probeSeqRef.current) return;

      const mFull = fullMobileFromDialAndNational(basicMobilePhoneDial, getValues('mobile'));
      if (mFull === initialMobileRef.current) {
        clearErrors('mobile');
        setBasicMobileApiError('');
        return;
      }

      const v = getValues();
      try {
        await vendorService.updateProfile(buildProfilePayload(v));
        if (seq !== probeSeqRef.current) return;
        initialMobileRef.current = fullMobileFromDialAndNational(basicMobilePhoneDial, getValues('mobile'));
        clearErrors('mobile');
        setBasicMobileApiError('');
      } catch (err: unknown) {
        if (seq !== probeSeqRef.current) return;
        const msg = readProfileApiMessage(err);
        if (applyBasicMobileDuplicateFromApi(msg)) return;
      }
    }, PROFILE_UNIQUENESS_DEBOUNCE_MS);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [mobileWatch, basicMobilePhoneDial, loading, profileUiLocked, trigger, getValues, clearErrors, buildProfilePayload, applyBasicMobileDuplicateFromApi]);

  const hasValidLogo = Boolean(companyLogoFile || (existingLogoUrl && !companyLogoRemoved));
  const hasValidGst = Boolean(gstPdfFile || (existingGstUrl && !gstPdfRemoved));
  const hasValidPan = Boolean(panPdfFile || (existingPanUrl && !panPdfRemoved));

  /** When text fields fail RHF validation, still surface missing upload fields (otherwise onSubmit never runs). */
  const onBasicProfileSubmitInvalid = useCallback<SubmitErrorHandler<ProfileForm>>(() => {
    setLogoError(hasValidLogo ? '' : UPLOAD_FIELD_REQUIRED_MSG);
    setGstPdfError(hasValidGst ? '' : UPLOAD_FIELD_REQUIRED_MSG);
    setPanPdfError(hasValidPan ? '' : UPLOAD_FIELD_REQUIRED_MSG);
  }, [hasValidLogo, hasValidGst, hasValidPan]);

  const onSaveContacts = handleContactSubmit(async (c) => {
    try {
      await vendorService.updateContacts(
        buildVendorContactsApiPayload(c, {
          technicalPhoneDial: technicalContactPhoneDial,
          marketingPhoneDial: marketingContactPhoneDial,
        })
      );
      toast.success('Contact persons updated successfully');
      dispatchVendorProfileAccessRefresh();
      setRequireProfileShellLock(false);
      try {
        const response = await vendorService.getProfile();
        const v = getVendorProfileFormValues(response);
        applyVendorProfileContactPhones(v);
        setProfileGstNumber(v.gstNumber);
        setProfileBillingStateRaw(v.billingStateRaw);
        const mergedValues: VendorProfileFormValues = {
          ...v,
          technicalContactName: c.technicalContactName.trim(),
          technicalContactEmail: c.technicalContactEmail.trim(),
          technicalContactPhone: fullMobileFromDialAndNational(
            technicalContactPhoneDial,
            c.technicalContactPhone
          ),
          technicalContactDesignation: c.technicalContactDesignation.trim(),
          marketingContactName: c.marketingContactName.trim(),
          marketingContactEmail: c.marketingContactEmail.trim(),
          marketingContactPhone: fullMobileFromDialAndNational(
            marketingContactPhoneDial,
            c.marketingContactPhone
          ),
          marketingContactDesignation: c.marketingContactDesignation.trim(),
        };
        if (isVendorProfileCompleteForDashboard(mergedValues)) {
          markVendorDashboardProfileReady();
          router.push('/dashboard');
        }
      } catch {
        /* ignore refetch errors after successful save */
      }
    } catch (error: unknown) {
      toast.error(readProfileApiMessage(error) || 'Failed to save contact persons');
    }
  });

  const onBasicProfileSubmitValid = async (data: ProfileForm) => {
    setLogoError('');
    setGstPdfError('');
    setPanPdfError('');
    if (!hasValidLogo) {
      setLogoError(UPLOAD_FIELD_REQUIRED_MSG);
      return;
    }
    if (!hasValidGst) {
      setGstPdfError(UPLOAD_FIELD_REQUIRED_MSG);
      return;
    }
    if (!hasValidPan) {
      setPanPdfError(UPLOAD_FIELD_REQUIRED_MSG);
      return;
    }
    if (gstPdfFile && !isStandardDocumentFileAllowed(gstPdfFile)) {
      setGstPdfError(STANDARD_DOCUMENT_USER_MESSAGE);
      toast.error(STANDARD_DOCUMENT_USER_MESSAGE);
      return;
    }
    if (panPdfFile && !isStandardDocumentFileAllowed(panPdfFile)) {
      setPanPdfError(STANDARD_DOCUMENT_USER_MESSAGE);
      toast.error(STANDARD_DOCUMENT_USER_MESSAGE);
      return;
    }

    if (companyLogoFile) {
      if (companyLogoFile.size > MAX_LOGO_BYTES) {
        setLogoError(LOGO_MAX_SIZE_MSG);
        toast.error(LOGO_MAX_SIZE_MSG);
        return;
      }
      if (!isCompanyLogoImageFile(companyLogoFile)) {
        setLogoError(LOGO_TYPE_MSG);
        toast.error(LOGO_TYPE_MSG);
        return;
      }
    }
    if (gstPdfFile && gstPdfFile.size > MAX_GST_PAN_BYTES) {
      setGstPdfError(GST_MAX_SIZE_MSG);
      toast.error(GST_MAX_SIZE_MSG);
      return;
    }
    if (panPdfFile && panPdfFile.size > MAX_GST_PAN_BYTES) {
      setPanPdfError(PAN_MAX_SIZE_MSG);
      toast.error(PAN_MAX_SIZE_MSG);
      return;
    }

    if (hasValidGst) {
      const billingErr = getGstCertificateBillingMismatchMessage(profileGstNumber, profileBillingStateRaw);
      if (billingErr) {
        setGstPdfError(billingErr);
        toast.error(billingErr);
        return;
      }
    }

    try {
      await vendorService.updateProfile(buildProfilePayload(data));
      toast.success('Profile updated successfully');
      dispatchVendorProfileAccessRefresh();
      setRequireProfileShellLock(false);
      initialMobileRef.current = fullMobileFromDialAndNational(
        basicMobilePhoneDial,
        String(data.mobile ?? '').replace(/\D/g, '')
      );
      clearErrors('mobile');
      setBasicMobileApiError('');
      if (companyLogoFile) setCompanyLogoFile(null);
      if (gstPdfFile) setGstPdfFile(null);
      if (panPdfFile) setPanPdfFile(null);
      setCompanyLogoRemoved(false);
      setGstPdfRemoved(false);
      setPanPdfRemoved(false);
      try {
        const response = await vendorService.getProfile();
        const v = getVendorProfileFormValues(response);
        setExistingLogoUrl(v.companyLogoUrl);
        setExistingGstUrl(v.gstDocumentUrl);
        setExistingPanUrl(v.panDocumentUrl);
        setProfileGstNumber(v.gstNumber);
        setProfileBillingStateRaw(v.billingStateRaw);
        applyVendorProfileContactPhones(v);
        if (isVendorProfileCompleteForDashboard(v)) {
          markVendorDashboardProfileReady();
          router.push('/dashboard');
        } else if (isVendorBasicProfileComplete(v) && !isVendorContactsProfileComplete(v)) {
          toast.success(
            'Basic details saved. Open the Contact Persons tab and save to access the dashboard.'
          );
          setActiveTab('contact');
        }
      } catch {
        /* keep previous URLs */
      }
    } catch (error: unknown) {
      const msg = readProfileApiMessage(error);
      if (applyBasicMobileDuplicateFromApi(msg)) return;
      const lower = msg.toLowerCase();
      if (/\bpan\b/.test(lower) && /already\s+exists|duplicate|taken|invalid|error|failed/i.test(lower)) {
        setPanPdfError(msg || 'This PAN document could not be saved.');
        return;
      }
      if (/\bgst\b/.test(lower) && /already\s+exists|duplicate|taken|invalid|error|failed/i.test(lower)) {
        setGstPdfError(msg || 'This GST document could not be saved.');
        return;
      }
      if (/logo|image|photo/.test(lower) && /already\s+exists|duplicate|taken|invalid/i.test(lower)) {
        setLogoError(msg || 'Company logo could not be saved.');
        return;
      }
      toast.error(
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message || msg || 'Failed to update profile'
      );
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <PageHeader title="Edit Profile" breadcrumb={['Home', 'Profile', 'Edit Profile']} />
        <p className="text-sm text-muted-foreground">Loading…</p>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <PageHeader title="Edit Profile" breadcrumb={['Home', 'Profile', 'Edit Profile']} />

      {redirectedFromDashboard ? (
        <div
          role="status"
          className="mb-6 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {profileMissingSection === 'contacts' ? (
            <>
              Save <strong>Contact Persons</strong> below (both technical and marketing), then open the{' '}
              <a href={vendorPath('/dashboard')} className="font-semibold underline hover:no-underline">
                dashboard
              </a>
              .
            </>
          ) : (
            <>
              Complete your account details below, then return to the{' '}
              <a href={vendorPath('/dashboard')} className="font-semibold underline hover:no-underline">
                dashboard
              </a>
              .
            </>
          )}
        </div>
      ) : null}

      <div className="mb-8 flex gap-6 border-b border-border-subtle" role="tablist" aria-label="Profile sections">
        {(
          [
            { id: 'basic' as const, label: 'Basic information' },
            { id: 'contact' as const, label: 'Contact persons' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={t.id === 'basic' ? 'tab-basic' : 'tab-contact'}
            aria-selected={activeTab === t.id}
            aria-controls={t.id === 'basic' ? 'panel-basic' : 'panel-contact'}
            onClick={() => setActiveTab(t.id)}
            disabled={profileUiLocked}
            className={cn(
              'relative -mb-px py-3 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50',
              activeTab === t.id
                ? 'font-semibold text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {t.label}
            {activeTab === t.id ? (
              <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" aria-hidden />
            ) : null}
          </button>
        ))}
      </div>

      {activeTab === 'basic' ? (
        <form
          id="panel-basic"
          onSubmit={handleSubmit(onBasicProfileSubmitValid, onBasicProfileSubmitInvalid)}
          className="space-y-10"
          role="tabpanel"
          aria-labelledby="tab-basic"
          aria-busy={profileUiLocked}
        >
          <section className="grid gap-x-10 gap-y-5 md:grid-cols-2">
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className={labelClass}>
                Company Name <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Building2 className={iconInputCls} aria-hidden />
                <input
                  {...register('companyName', { required: 'Company name is required' })}
                  type="text"
                  placeholder="Enter Company Name"
                  className={cn(inputWithIconClass, errors.companyName && inputErrorClass)}
                  disabled
                  readOnly
                />
              </div>
              {errors.companyName ? (
                <p className={errorTextClass} role="alert">
                  {errors.companyName.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className={labelClass}>
                Name <span className="text-destructive">*</span>
              </label>
              <input
                {...register('name', {
                  validate: (v) => validateProfileNameDesignationField(v, 'Name'),
                  onChange: applyProfileLettersOnly('name'),
                })}
                type="text"
                maxLength={PROFILE_NAME_DESIGNATION_MAX}
                placeholder="Enter Name"
                className={cn(inputBaseClass, errors.name && inputErrorClass)}
                disabled={profileUiLocked}
              />
              {errors.name ? (
                <p className={errorTextClass} role="alert">
                  {errors.name.message}
                </p>
              ) : String(nameWatch ?? '').trim().length >= PROFILE_NAME_DESIGNATION_MAX ? (
                <p className={errorTextClass} role="alert">
                  {PROFILE_NAME_DESIGNATION_MAX_LENGTH_HINT}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className={labelClass}>
                Email <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Mail className={iconInputCls} aria-hidden />
                <input
                  {...register('email', {
                    required: 'Email is required',
                    validate: (v) => {
                      const err = getVendorLoginEmailFormatError(v);
                      return err === undefined ? true : err;
                    },
                  })}
                  type="text"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="Enter Email Address"
                  className={cn(inputWithIconClass, errors.email && inputErrorClass)}
                  disabled
                  readOnly
                />
              </div>
              {errors.email ? (
                <p className={errorTextClass} role="alert">
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className={labelClass}>
                Designation <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Briefcase className={iconInputCls} aria-hidden />
                <input
                  {...register('designation', {
                    validate: (v) => validateProfileNameDesignationField(v, 'Designation'),
                    onChange: applyProfileLettersOnly('designation'),
                  })}
                  type="text"
                  maxLength={PROFILE_NAME_DESIGNATION_MAX}
                  placeholder="Enter Designation"
                  className={cn(inputWithIconClass, errors.designation && inputErrorClass)}
                  disabled={profileUiLocked}
                />
              </div>
              {errors.designation ? (
                <p className={errorTextClass} role="alert">
                  {errors.designation.message}
                </p>
              ) : String(designationWatch ?? '').trim().length >= PROFILE_NAME_DESIGNATION_MAX ? (
                <p className={errorTextClass} role="alert">
                  {PROFILE_NAME_DESIGNATION_MAX_LENGTH_HINT}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5" id="profile-basic-mobile">
              <label className={labelClass} htmlFor="profile-basic-mobile-input">
                Mobile <span className="text-destructive">*</span>
              </label>
              <div
                className={cn(
                  'relative z-20 flex w-full rounded-md border bg-surface transition-colors focus-within:z-30 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15',
                  errors.mobile || basicMobileApiError ? inputErrorClass : 'border-border',
                  profileUiLocked && 'pointer-events-none opacity-60'
                )}
              >
                <CountryCodeSelector
                  className="translate-y-1"
                  value={basicMobilePhoneDial}
                  onChange={(dialCode) => {
                    setBasicMobileApiError('');
                    setBasicMobilePhoneDial(dialCode);
                    void trigger('mobile');
                  }}
                  buttonClassName="h-[42px] w-[118px] shrink-0 border-0 border-r border-border rounded-none rounded-l-md"
                  dropdownClassName="z-[9999]"
                />
                <input
                  {...register('mobile', {
                    onChange: (e) => {
                      setBasicMobileApiError('');
                      let digits = String(e.target.value ?? '').replace(/\D/g, '');
                      if (basicMobilePhoneDial === '+91') digits = digits.slice(0, 10);
                      (e.target as HTMLInputElement).value = digits;
                      void trigger('mobile');
                    },
                    validate: (value) => {
                      const digits = String(value ?? '').replace(/\D/g, '');
                      if (basicMobilePhoneDial !== '+91') {
                        if (!digits) return 'Mobile number is required';
                        const nonIndiaError = validatePhone(
                          { countryCode: basicMobilePhoneDial, number: digits },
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
                    basicMobilePhoneDial === '+91'
                      ? 'Enter mobile number (10 digits)'
                      : 'Enter mobile number'
                  }
                  className="min-w-0 flex-1 border-0 bg-transparent py-2.5 pr-3.5 pl-3 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
                  disabled={profileUiLocked}
                  id="profile-basic-mobile-input"
                />
              </div>
              {errors.mobile?.message || basicMobileApiError ? (
                <p className={errorTextClass} role="alert">
                  {errors.mobile?.message ?? basicMobileApiError}
                </p>
              ) : null}
            </div>
          </section>

          <section className="border-t border-border-subtle pt-8">
            <h2 className="mb-1 text-sm font-semibold tracking-tight text-foreground">Documents</h2>
            <p className="mb-5 text-xs text-muted-foreground">
              Upload company assets — keep within stated size limits.
            </p>
            <div className="grid gap-5 md:grid-cols-3">
              <div className={cn(motion.card, 'p-4')}>
                <ProfileDropzoneUpload
                    label="Company Logo (.jpg .jpeg .png max 5 MB)"
                    accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                    maxBytes={MAX_LOGO_BYTES}
                    kind="companyLogo"
                    file={companyLogoFile}
                    onFileChange={(f) => {
                      setCompanyLogoFile(f);
                      setCompanyLogoRemoved(false);
                      setLogoError('');
                    }}
                    existingUrl={existingLogoUrl}
                    removedExisting={companyLogoRemoved}
                    onRemoveExisting={() => setCompanyLogoRemoved(true)}
                    error={logoError}
                    disabled={profileUiLocked}
                    onPickRejected={(m) => setLogoError(m)}
                />
              </div>

              <div className={cn(motion.card, 'p-4')}>
                <ProfileDropzoneUpload
                    label="GST certificate (PDF or Excel, max 500 KB)"
                    accept={STANDARD_DOCUMENT_ACCEPT_STRING}
                    maxBytes={MAX_GST_PAN_BYTES}
                    kind="jpegOrPdf"
                    file={gstPdfFile}
                    onFileChange={(f) => {
                      setGstPdfFile(f);
                      setGstPdfRemoved(false);
                      setGstPdfError('');
                    }}
                    existingUrl={existingGstUrl}
                    removedExisting={gstPdfRemoved}
                    onRemoveExisting={() => setGstPdfRemoved(true)}
                    error={gstPdfError}
                    disabled={profileUiLocked}
                    onPickRejected={(m) => setGstPdfError(m)}
                />
              </div>

              <div className={cn(motion.card, 'p-4')}>
                <ProfileDropzoneUpload
                    label="PAN card (PDF or Excel, max 500 KB)"
                    accept={STANDARD_DOCUMENT_ACCEPT_STRING}
                    maxBytes={MAX_GST_PAN_BYTES}
                    kind="jpegOrPdf"
                    file={panPdfFile}
                    onFileChange={(f) => {
                      setPanPdfFile(f);
                      setPanPdfRemoved(false);
                      setPanPdfError('');
                    }}
                    existingUrl={existingPanUrl}
                    removedExisting={panPdfRemoved}
                    onRemoveExisting={() => setPanPdfRemoved(true)}
                    error={panPdfError}
                    disabled={profileUiLocked}
                    onPickRejected={(m) => setPanPdfError(m)}
                />
              </div>
            </div>
          </section>

          <div className="flex justify-end border-t border-border-subtle pt-6">
            <button
              type="submit"
              disabled={profileUiLocked}
              className={cn(motion.btnPrimary, 'h-auto px-6 py-2.5')}
            >
              {isSubmitting ? 'Updating…' : 'Update'}
            </button>
          </div>
        </form>
      ) : (
        <div id="panel-contact" role="tabpanel" aria-labelledby="tab-contact">
          <form onSubmit={onSaveContacts} className="space-y-10" aria-busy={profileUiLocked}>
                <section className="border-t border-border-subtle pt-8 first:border-t-0 first:pt-0">
                  <h2 className="mb-4 border-b border-border-subtle pb-2 text-sm font-semibold tracking-tight text-foreground">
                    Technical contact
                  </h2>
                  <div className="grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label className={labelClass}>
                        Name <span className="text-destructive">*</span>
                      </label>
                      <input
                          {...registerContact('technicalContactName', {
                            validate: (v) => validateProfileNameDesignationField(v, 'Name'),
                            onChange: applyContactLettersOnly('technicalContactName'),
                          })}
                          type="text"
                          maxLength={PROFILE_NAME_DESIGNATION_MAX}
                          placeholder="Enter name"
                          className={cn(inputBaseClass, contactErrors.technicalContactName && inputErrorClass)}
                          disabled={profileUiLocked}
                        />
                      {contactErrors.technicalContactName ? (
                        <p className={errorTextClass} role="alert">
                          {contactErrors.technicalContactName.message}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className={labelClass}>
                        Email ID <span className="text-destructive">*</span>
                      </label>
                      <div className="relative">
                        <Mail className={iconInputCls} aria-hidden />
                        <input
                          {...registerContact('technicalContactEmail', {
                            validate: (v) => {
                              const err = getVendorLoginEmailFormatError(v);
                              return err === undefined ? true : err;
                            },
                            onChange: (e) => {
                              applyContactSingleSpace('technicalContactEmail')(e);
                              clearContactErrors('technicalContactEmail');
                              void triggerContact('technicalContactEmail');
                            },
                          })}
                          type="text"
                          inputMode="email"
                          autoComplete="email"
                          placeholder="Enter email ID"
                          className={cn(inputWithIconClass, contactErrors.technicalContactEmail && inputErrorClass)}
                          disabled={profileUiLocked}
                        />
                      </div>
                      {contactErrors.technicalContactEmail ? (
                        <p className={errorTextClass} role="alert">
                          {contactErrors.technicalContactEmail.message}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className={labelClass}>
                        Phone Number <span className="text-destructive">*</span>
                      </label>
                      <div
                        className={cn(
                          'relative z-20 flex w-full rounded-md border bg-surface transition-colors focus-within:z-30 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15',
                          contactErrors.technicalContactPhone ? inputErrorClass : 'border-border',
                          profileUiLocked && 'pointer-events-none opacity-60'
                        )}
                      >
                        <CountryCodeSelector
                          className="translate-y-1"
                          value={technicalContactPhoneDial}
                          onChange={(dialCode) => {
                            setTechnicalContactPhoneDial(dialCode);
                            void triggerContact('technicalContactPhone');
                          }}
                          buttonClassName="h-[42px] w-[118px] shrink-0 border-0 border-r border-border rounded-none rounded-l-md"
                          dropdownClassName="z-[9999]"
                        />
                        <input
                          {...registerContact('technicalContactPhone', {
                            onChange: (e) => {
                              let digits = String(e.target.value ?? '').replace(/\D/g, '');
                              if (technicalContactPhoneDial === '+91') digits = digits.slice(0, 10);
                              (e.target as HTMLInputElement).value = digits;
                              void triggerContact('technicalContactPhone');
                            },
                            validate: (value) => {
                              const digits = String(value ?? '').replace(/\D/g, '');
                              if (technicalContactPhoneDial !== '+91') {
                                if (!digits) return 'Phone number is required';
                                const nonIndiaError = validatePhone(
                                  { countryCode: technicalContactPhoneDial, number: digits },
                                  true,
                                  'Phone number'
                                );
                                return nonIndiaError ? 'Invalid phone number for selected country code.' : true;
                              }
                              return validateIndiaNationalMobileOnChange(digits, {
                                empty: 'Phone number is required',
                                prefix: 'Indian mobile numbers must start with 6, 7, 8, or 9',
                                invalid: 'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
                                tenDigits: 'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
                              });
                            },
                          })}
                          type="tel"
                          placeholder={
                            technicalContactPhoneDial === '+91'
                              ? 'Enter mobile number (10 digits)'
                              : 'Enter phone number'
                          }
                          className="min-w-0 flex-1 border-0 bg-transparent py-2.5 pr-3.5 pl-3 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
                          disabled={profileUiLocked}
                        />
                      </div>
                      {contactErrors.technicalContactPhone ? (
                        <p className={errorTextClass} role="alert">
                          {contactErrors.technicalContactPhone.message}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className={labelClass}>
                        Designation <span className="text-destructive">*</span>
                      </label>
                      <div className="relative">
                        <Briefcase className={iconInputCls} aria-hidden />
                        <input
                          {...registerContact('technicalContactDesignation', {
                            validate: (v) => validateProfileNameDesignationField(v, 'Designation'),
                            onChange: applyContactLettersOnly('technicalContactDesignation'),
                          })}
                          type="text"
                          maxLength={PROFILE_NAME_DESIGNATION_MAX}
                          placeholder="Enter designation"
                          className={cn(inputWithIconClass, contactErrors.technicalContactDesignation && inputErrorClass)}
                          disabled={profileUiLocked}
                        />
                      </div>
                      {contactErrors.technicalContactDesignation ? (
                        <p className={errorTextClass} role="alert">
                          {contactErrors.technicalContactDesignation.message}
                        </p>
                      ) : String(technicalContactDesignationWatch ?? '').trim().length >=
                        PROFILE_NAME_DESIGNATION_MAX ? (
                        <p className={errorTextClass} role="alert">
                          {PROFILE_NAME_DESIGNATION_MAX_LENGTH_HINT}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </section>

                <section className="border-t border-border-subtle pt-8">
                  <h2 className="mb-4 border-b border-border-subtle pb-2 text-sm font-semibold tracking-tight text-foreground">
                    Marketing contact
                  </h2>
                  <div className="grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label className={labelClass}>
                        Name <span className="text-destructive">*</span>
                      </label>
                      <input
                          {...registerContact('marketingContactName', {
                            validate: (v) => validateProfileNameDesignationField(v, 'Name'),
                            onChange: applyContactLettersOnly('marketingContactName'),
                          })}
                          type="text"
                          maxLength={PROFILE_NAME_DESIGNATION_MAX}
                          placeholder="Enter name"
                          className={cn(inputBaseClass, contactErrors.marketingContactName && inputErrorClass)}
                          disabled={profileUiLocked}
                        />
                      {contactErrors.marketingContactName ? (
                        <p className={errorTextClass} role="alert">
                          {contactErrors.marketingContactName.message}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className={labelClass}>
                        Email ID <span className="text-destructive">*</span>
                      </label>
                      <div className="relative">
                        <Mail className={iconInputCls} aria-hidden />
                        <input
                          {...registerContact('marketingContactEmail', {
                            validate: (v) => {
                              const err = getVendorLoginEmailFormatError(v);
                              return err === undefined ? true : err;
                            },
                            onChange: (e) => {
                              applyContactSingleSpace('marketingContactEmail')(e);
                              clearContactErrors('marketingContactEmail');
                              void triggerContact('marketingContactEmail');
                            },
                          })}
                          type="text"
                          inputMode="email"
                          autoComplete="email"
                          placeholder="Enter email ID"
                          className={cn(inputWithIconClass, contactErrors.marketingContactEmail && inputErrorClass)}
                          disabled={profileUiLocked}
                        />
                      </div>
                      {contactErrors.marketingContactEmail ? (
                        <p className={errorTextClass} role="alert">
                          {contactErrors.marketingContactEmail.message}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className={labelClass}>
                        Phone Number <span className="text-destructive">*</span>
                      </label>
                      <div
                        className={cn(
                          'relative z-20 flex w-full rounded-md border bg-surface transition-colors focus-within:z-30 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15',
                          contactErrors.marketingContactPhone ? inputErrorClass : 'border-border',
                          profileUiLocked && 'pointer-events-none opacity-60'
                        )}
                      >
                        <CountryCodeSelector
                          className="translate-y-1"
                          value={marketingContactPhoneDial}
                          onChange={(dialCode) => {
                            setMarketingContactPhoneDial(dialCode);
                            void triggerContact('marketingContactPhone');
                          }}
                          buttonClassName="h-[42px] w-[118px] shrink-0 border-0 border-r border-border rounded-none rounded-l-md"
                          dropdownClassName="z-[9999]"
                        />
                        <input
                          {...registerContact('marketingContactPhone', {
                            onChange: (e) => {
                              let digits = String(e.target.value ?? '').replace(/\D/g, '');
                              if (marketingContactPhoneDial === '+91') digits = digits.slice(0, 10);
                              (e.target as HTMLInputElement).value = digits;
                              void triggerContact('marketingContactPhone');
                            },
                            validate: (value) => {
                              const digits = String(value ?? '').replace(/\D/g, '');
                              if (marketingContactPhoneDial !== '+91') {
                                if (!digits) return 'Phone number is required';
                                const nonIndiaError = validatePhone(
                                  { countryCode: marketingContactPhoneDial, number: digits },
                                  true,
                                  'Phone number'
                                );
                                return nonIndiaError ? 'Invalid phone number for selected country code.' : true;
                              }
                              return validateIndiaNationalMobileOnChange(digits, {
                                empty: 'Phone number is required',
                                prefix: 'Indian mobile numbers must start with 6, 7, 8, or 9',
                                invalid: 'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
                                tenDigits: 'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
                              });
                            },
                          })}
                          type="tel"
                          placeholder={
                            marketingContactPhoneDial === '+91'
                              ? 'Enter mobile number (10 digits)'
                              : 'Enter phone number'
                          }
                          className="min-w-0 flex-1 border-0 bg-transparent py-2.5 pr-3.5 pl-3 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
                          disabled={profileUiLocked}
                        />
                      </div>
                      {contactErrors.marketingContactPhone ? (
                        <p className={errorTextClass} role="alert">
                          {contactErrors.marketingContactPhone.message}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className={labelClass}>
                        Designation <span className="text-destructive">*</span>
                      </label>
                      <div className="relative">
                        <Briefcase className={iconInputCls} aria-hidden />
                        <input
                          {...registerContact('marketingContactDesignation', {
                            validate: (v) => validateProfileNameDesignationField(v, 'Designation'),
                            onChange: applyContactLettersOnly('marketingContactDesignation'),
                          })}
                          type="text"
                          maxLength={PROFILE_NAME_DESIGNATION_MAX}
                          placeholder="Enter designation"
                          className={cn(inputWithIconClass, contactErrors.marketingContactDesignation && inputErrorClass)}
                          disabled={profileUiLocked}
                        />
                      </div>
                      {contactErrors.marketingContactDesignation ? (
                        <p className={errorTextClass} role="alert">
                          {contactErrors.marketingContactDesignation.message}
                        </p>
                      ) : String(marketingContactDesignationWatch ?? '').trim().length >=
                        PROFILE_NAME_DESIGNATION_MAX ? (
                        <p className={errorTextClass} role="alert">
                          {PROFILE_NAME_DESIGNATION_MAX_LENGTH_HINT}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </section>

                <div className="flex justify-end border-t border-border-subtle pt-6">
                  <button
                    type="submit"
                    disabled={profileUiLocked}
                    className={cn(motion.btnPrimary, 'h-auto px-6 py-2.5')}
                  >
                    {savingContacts ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          )}
    </MainLayout>
  );
}

export default function EditProfilePage() {
  return (
    <Suspense
      fallback={
        <MainLayout>
          <div className="flex min-h-[40vh] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        </MainLayout>
      }
    >
      <EditProfilePageContent />
    </Suspense>
  );
}
