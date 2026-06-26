/** API stores renewableEnergyUtilization as '1' (yes) / '2' (no); UI uses 'yes' / 'no'. */

export type RenewableEnergyUtilizationUi = 'yes' | 'no';

export function isRenewableEnergyUtilizationYes(value: unknown): boolean {
  const v = String(value ?? '')
    .toLowerCase()
    .trim();
  return v === 'yes' || v === '1' || v === 'true';
}

/** Normalize API / legacy values to vendor select options. */
export function renewableEnergyUtilizationFromApi(value: unknown): RenewableEnergyUtilizationUi {
  return isRenewableEnergyUtilizationYes(value) ? 'yes' : 'no';
}

/** POST body expects numeric enum strings per swagger ('1' | '2'). */
export function renewableEnergyUtilizationToApi(
  value: unknown
): '1' | '2' {
  return isRenewableEnergyUtilizationYes(value) ? '1' : '2';
}

export function formatRenewableEnergyUtilizationLabel(value: unknown): string {
  return isRenewableEnergyUtilizationYes(value) ? 'Yes' : 'No';
}
