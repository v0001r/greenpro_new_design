import { splitStoredContactPhone } from '@/lib/phoneValidation';
import type { Partner } from '@/services/partner.service';
import {
  TEAM_MEMBER_EMAIL_ALREADY_EXISTS,
  TEAM_MEMBER_MOBILE_ALREADY_EXISTS,
  type TeamMemberFieldErrors,
} from '@/lib/parseTeamMemberFieldErrors';

export function resolvePartnerId(partner: Partner | null | undefined): string {
  if (!partner) return '';
  return String(partner._id ?? (partner as { id?: string }).id ?? '').trim();
}

function partnerMobileNationalDigits(stored: string): string {
  return splitStoredContactPhone(String(stored ?? '').trim()).nationalDigits.replace(/\D/g, '');
}

function mobilesMatch(stored: string, nationalDigits: string, mobileWithCountry: string): boolean {
  const storedRaw = String(stored ?? '').trim();
  if (!storedRaw) return false;

  const national = nationalDigits.replace(/\D/g, '');
  const storedNational = partnerMobileNationalDigits(storedRaw);
  if (national && storedNational && storedNational === national) return true;

  const full = mobileWithCountry.trim();
  if (full && storedRaw === full) return true;

  const storedParts = splitStoredContactPhone(storedRaw);
  if (full && storedParts.dialCode) {
    const storedFull = `${storedParts.dialCode}${storedParts.nationalDigits}`;
    if (storedFull === full.replace(/\s/g, '')) return true;
  }

  return false;
}

export type TeamMemberDuplicateContact = {
  id?: string;
  email?: string;
  mobile?: string;
};

/** Collect email/mobile duplicate errors for all matching contacts (both fields at once). */
export function collectDuplicateTeamMemberErrors(
  email: string,
  mobileNational: string,
  mobileWithCountry: string,
  partners: Partner[],
  editingPartnerId?: string,
  extraContacts: TeamMemberDuplicateContact[] = []
): TeamMemberFieldErrors {
  const errors: TeamMemberFieldErrors = {};
  const emailNorm = email.trim().toLowerCase();
  const national = mobileNational.replace(/\D/g, '');

  const contacts: TeamMemberDuplicateContact[] = [
    ...partners.map((partner) => ({
      id: resolvePartnerId(partner),
      email: partner.email,
      mobile: String(partner.mobile ?? (partner as { phone?: string }).phone ?? ''),
    })),
    ...extraContacts,
  ];

  for (const contact of contacts) {
    const contactId = String(contact.id ?? '').trim();
    if (editingPartnerId && contactId && contactId === editingPartnerId) continue;

    if (!errors.email && emailNorm) {
      const contactEmail = String(contact.email ?? '').trim().toLowerCase();
      if (contactEmail && contactEmail === emailNorm) {
        errors.email = TEAM_MEMBER_EMAIL_ALREADY_EXISTS;
      }
    }

    if (!errors.mobile) {
      const stored = String(contact.mobile ?? '').trim();
      if (stored && mobilesMatch(stored, national, mobileWithCountry)) {
        errors.mobile = TEAM_MEMBER_MOBILE_ALREADY_EXISTS;
      }
    }
  }

  return errors;
}
