export type ResetAdminListSearchConfig = {
  /** Current search filter value(s). Clears only when any is non-empty. */
  search?: string | string[];
  setSearch?: (value: string) => void;
  setAppliedSearch?: (value: string) => void;
  setSearchQuery?: (value: string) => void;
  setSearchDebounced?: (value: string) => void;
  setSearchTerm?: (value: string) => void;
  setSearchInput?: (value: string) => void;
  setSearchDraft?: (value: string) => void;
  setSearchApplied?: (value: string) => void;
  setQuery?: (value: string) => void;
  setPage?: (page: number) => void;
  setCurrentPage?: (page: number) => void;
};

function hasActiveSearch(search: string | string[] | undefined): boolean {
  if (search === undefined) return false;
  const values = Array.isArray(search) ? search : [search];
  return values.some((s) => (s ?? "").trim().length > 0);
}

/**
 * After a successful row action (edit, delete, status toggle, etc.), clears active
 * toolbar search, resets pagination, then refreshes the list.
 * Returns whether search was cleared.
 */
export async function resetAdminListSearchAfterAction(
  config: ResetAdminListSearchConfig,
  refresh?: (ctx: { cleared: boolean }) => void | Promise<void>
): Promise<boolean> {
  const cleared = hasActiveSearch(config.search);

  if (cleared) {
    config.setSearch?.("");
    config.setAppliedSearch?.("");
    config.setSearchQuery?.("");
    config.setSearchDebounced?.("");
    config.setSearchTerm?.("");
    config.setSearchInput?.("");
    config.setSearchDraft?.("");
    config.setSearchApplied?.("");
    config.setQuery?.("");
    config.setPage?.(1);
    config.setCurrentPage?.(1);
  }

  await refresh?.({ cleared });
  return cleared;
}
