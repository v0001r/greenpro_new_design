/** Maps breadcrumb labels to admin dashboard routes. */
const BREADCRUMB_ROUTES: Record<string, string> = {
  Home: '/dashboard',
  Dashboard: '/dashboard',
};

export function resolveAdminBreadcrumbHref(label: string): string | undefined {
  return BREADCRUMB_ROUTES[label];
}
