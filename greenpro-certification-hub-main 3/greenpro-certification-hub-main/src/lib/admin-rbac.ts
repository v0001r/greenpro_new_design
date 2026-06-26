export type PermissionAction = "add" | "update" | "delete";

export interface PermissionModule {
  id: string;
  label: string;
  actions: PermissionAction[];
}

export interface AdminRole {
  id: string;
  name: string;
  description: string;
  permissions: Record<string, PermissionAction[]>;
}

export const TEAM_OPTIONS = [
  "CII GreenPro",
  "Technical",
  "Operations",
  "Leadership",
  "Admin",
] as const;

export const SECTOR_OPTIONS = [
  "Buildings",
  "Consumer",
  "Industrial",
  "Infrastructure",
  "Energy",
] as const;

export const PERMISSION_MODULES: PermissionModule[] = [
  { id: "dashboard", label: "Dashboard", actions: ["add", "update", "delete"] },
  { id: "categories", label: "Categories", actions: ["add", "update", "delete"] },
  { id: "sectors", label: "Manage Sectors", actions: ["add", "update", "delete"] },
  { id: "standards", label: "Manage Standards", actions: ["add", "update", "delete"] },
  { id: "manufacturers", label: "Manufacturers", actions: ["add", "update", "delete"] },
  { id: "products", label: "Products", actions: ["add", "update", "delete"] },
  { id: "team-members", label: "Team Members", actions: ["add", "update", "delete"] },
  { id: "cms-events", label: "CMS — Events", actions: ["add", "update", "delete"] },
];

/** Short helper text for Add / Update / Delete per module */
export function getModuleActionDescription(
  moduleId: string,
  action: PermissionAction
): string {
  const descriptions: Record<string, Partial<Record<PermissionAction, string>>> = {
    dashboard: {
      add: "Create and add new dashboard widgets, records, or summaries.",
      update: "Edit dashboard layout, filters, and displayed metrics.",
      delete: "Remove dashboard items or reset configured dashboard data.",
    },
    categories: {
      add: "Create new product categories and configure raw material assignments.",
      update: "Edit category names, images, linked materials, and active status.",
      delete: "Remove categories that are no longer used on the platform.",
    },
    sectors: {
      add: "Add new industry sectors for classifying products and standards.",
      update: "Modify sector names, codes, and visibility settings.",
      delete: "Delete sectors that are obsolete or incorrectly configured.",
    },
    standards: {
      add: "Create new certification standards and compliance criteria.",
      update: "Edit standard definitions, requirements, and documentation links.",
      delete: "Remove standards that are retired or no longer applicable.",
    },
    manufacturers: {
      add: "Register new manufacturers and assign GPSC identifiers.",
      update: "Edit manufacturer profiles, verification status, and account details.",
      delete: "Remove manufacturer accounts and related portal access.",
    },
    products: {
      add: "Submit new product applications, EOIs, and URN requests.",
      update: "Edit product details, certification progress, and submission data.",
      delete: "Remove product records and associated certification workflows.",
    },
    "team-members": {
      add: "Invite and add new admin team members with roles and access.",
      update: "Edit team member profiles, roles, sectors, and portal permissions.",
      delete: "Remove team members and revoke their portal access.",
    },
    "cms-events": {
      add: "Publish new events, summits, and announcements on the website.",
      update: "Edit event details, schedules, banners, and visibility.",
      delete: "Remove events or archive content no longer shown publicly.",
    },
  };

  const moduleDescriptions = descriptions[moduleId];
  if (moduleDescriptions?.[action]) {
    return moduleDescriptions[action]!;
  }

  const fallbackEntity: Record<string, string> = {
    categories: "product categories",
    sectors: "sectors",
    standards: "standards",
    manufacturers: "manufacturers",
    products: "products",
    "team-members": "team members",
    "cms-events": "CMS events",
    dashboard: "dashboard content",
  };
  const entity = fallbackEntity[moduleId] ?? "records";

  switch (action) {
    case "add":
      return `Create and add new ${entity} to the platform.`;
    case "update":
      return `Edit and update existing ${entity} information.`;
    case "delete":
      return `Remove or permanently delete ${entity} from the system.`;
  }
}

export const INITIAL_ROLES: AdminRole[] = [
  {
    id: "role-1",
    name: "Super Admin",
    description: "Full access to all modules",
    permissions: Object.fromEntries(
      PERMISSION_MODULES.map((m) => [m.id, [...m.actions]])
    ),
  },
  {
    id: "role-2",
    name: "CII Test",
    description: "CII testing role with limited CMS access",
    permissions: {
      "team-members": ["add", "update"],
      "cms-events": ["add", "update"],
    },
  },
  {
    id: "role-3",
    name: "cii",
    description: "CII partner role",
    permissions: { categories: ["update"], manufacturers: ["update"] },
  },
];

export interface TeamMemberRecord {
  id: number;
  name: string;
  designation: string;
  email: string;
  mobile: string;
  team: string;
  sectors: string[];
  displayOrder?: number;
  facebookUrl?: string;
  twitterUrl?: string;
  linkedinUrl?: string;
  roleIds: string[];
  imageUrl?: string | null;
  status: boolean;
}

export const INITIAL_TEAM_MEMBERS: TeamMemberRecord[] = [
  {
    id: 1,
    name: "Dr. C. Velan",
    designation: "Director",
    email: "velan@greenpro.org",
    mobile: "9876543210",
    team: "Leadership",
    sectors: ["Buildings", "Industrial"],
    roleIds: ["role-1"],
    status: true,
  },
  {
    id: 2,
    name: "Naveen Kumar",
    designation: "Technical Lead",
    email: "naveen@greenpro.org",
    mobile: "9876543211",
    team: "Technical",
    sectors: ["Consumer"],
    roleIds: ["role-2"],
    status: true,
  },
  {
    id: 3,
    name: "Priya Menon",
    designation: "Admin Manager",
    email: "priya@greenpro.org",
    mobile: "9876543212",
    team: "Admin",
    sectors: [],
    roleIds: ["role-1"],
    status: true,
  },
  {
    id: 4,
    name: "Abhishek",
    designation: "Analyst",
    email: "abhi@greenpro.org",
    mobile: "9876543213",
    team: "Operations",
    sectors: ["Energy"],
    roleIds: [],
    status: true,
  },
];
