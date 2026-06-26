import { describe, expect, it } from 'vitest';
import {
  TEAM_MEMBER_EMAIL_ALREADY_EXISTS,
  TEAM_MEMBER_MOBILE_ALREADY_EXISTS,
} from '@/lib/parseTeamMemberFieldErrors';
import { collectDuplicateTeamMemberErrors } from '@/lib/teamMemberDuplicateValidation';
import type { Partner } from '@/services/partner.service';

describe('collectDuplicateTeamMemberErrors', () => {
  const partners: Partner[] = [
    {
      _id: 'a1',
      name: 'Alice',
      email: 'alice@example.com',
      mobile: '+919876543210',
    },
    {
      _id: 'b2',
      name: 'Bob',
      email: 'bob@example.com',
      mobile: '9876543211',
    },
  ];

  it('returns both email and mobile duplicate errors together', () => {
    const errors = collectDuplicateTeamMemberErrors(
      'alice@example.com',
      '9876543211',
      '+919876543211',
      partners
    );
    expect(errors.email).toBe(TEAM_MEMBER_EMAIL_ALREADY_EXISTS);
    expect(errors.mobile).toBe(TEAM_MEMBER_MOBILE_ALREADY_EXISTS);
  });

  it('skips the member being edited', () => {
    const errors = collectDuplicateTeamMemberErrors(
      'alice@example.com',
      '9876543210',
      '+919876543210',
      partners,
      'a1'
    );
    expect(errors.email).toBeUndefined();
    expect(errors.mobile).toBeUndefined();
  });

  it('checks extra owner contacts', () => {
    const errors = collectDuplicateTeamMemberErrors(
      'owner@example.com',
      '9999999999',
      '+919999999999',
      [],
      undefined,
      [{ email: 'owner@example.com', mobile: '+919999999999' }]
    );
    expect(errors.email).toBe(TEAM_MEMBER_EMAIL_ALREADY_EXISTS);
    expect(errors.mobile).toBe(TEAM_MEMBER_MOBILE_ALREADY_EXISTS);
  });
});
