import { vendorRoute } from '@/lib/publicPath';

/** Maps breadcrumb labels to vendor portal routes. */
const BREADCRUMB_ROUTES: Record<string, string> = {
  Home: '/dashboard',
  Dashboard: '/dashboard',
  'EOI List': '/eoi-list',
  'URN Management': '/eoi-list',
  'Payment History': '/payment-history',
  'Certified Products': '/certified-products',
  'Renew Certification': '/renew-certification',
  'Team Members': '/team-members',
  Employees: '/team-members',
  'Product Registration': '/product-registration/single',
  'Single Product': '/product-registration/single',
  'Multiple Product': '/product-registration/multiple',
  Profile: '/profile/edit',
  'Edit Profile': '/profile/edit',
  'Change Password': '/profile/change-password',
};

export function resolveBreadcrumbHref(label: string): string | undefined {
  const route = BREADCRUMB_ROUTES[label];
  return route ? vendorRoute(route) : undefined;
}
