import fs from "fs";

const path = "c:/Users/ADMIN/greenpro-portals/admin/components/dashboard/AdminDashboard.tsx";
let s = fs.readFileSync(path, "utf8");

if (s.includes("showPlaceholderDashboard")) {
  console.log("Already patched");
  process.exit(0);
}

s = s.replace(
  `import {
  fetchAdminDashboardMetrics,
  type AdminDashboardMetrics,
} from "@/lib/adminDashboardMetrics";`,
  `import {
  fetchAdminDashboardMetrics,
  mergeDashboardVisibleSections,
  type AdminDashboardMetrics,
  type DashboardVisibleSections,
} from "@/lib/adminDashboardMetrics";
import {
  dashboardVisibleSectionsFromPermissions,
  fetchStaffPermissionContext,
} from "@/lib/rbac";`
);

s = s.replace(
  `  const [metrics, setMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [metricsError, setMetricsError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setMetricsLoading(true);`,
  `  const [metrics, setMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [isStaffUser, setIsStaffUser] = useState(false);
  const [staffVisibleSections, setStaffVisibleSections] =
    useState<DashboardVisibleSections | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rawUser =
          typeof window !== "undefined" ? localStorage.getItem("user") : null;
        const parsedUser = rawUser
          ? (JSON.parse(rawUser) as Record<string, unknown>)
          : null;
        const userType = String(parsedUser?.type ?? parsedUser?.role ?? "")
          .toLowerCase()
          .trim();
        const staffLike = userType.includes("staff");
        if (cancelled) return;
        setIsStaffUser(staffLike);
        if (!staffLike) {
          setStaffVisibleSections(null);
          return;
        }
        const vendorUserId = String(
          parsedUser?.vendorUserId ??
            parsedUser?.userId ??
            parsedUser?._id ??
            parsedUser?.id ??
            parsedUser?.staffId ??
            ""
        ).trim();
        const ctx = await fetchStaffPermissionContext(vendorUserId || undefined);
        if (cancelled) return;
        const perms = new Set(
          (ctx.effectivePermissions ?? [])
            .map((p) => String(p).trim())
            .filter(Boolean)
        );
        setStaffVisibleSections(dashboardVisibleSectionsFromPermissions(perms));
      } catch {
        if (!cancelled) {
          setStaffVisibleSections({
            manufacturers: false,
            products: false,
            certification: false,
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const statsVisibleSections = useMemo(() => {
    if (!isStaffUser) return undefined;
    return mergeDashboardVisibleSections(
      metrics?.visibleSections,
      staffVisibleSections,
      { unrestrictedFallback: false }
    );
  }, [isStaffUser, metrics?.visibleSections, staffVisibleSections]);

  const showPlaceholderDashboard = !isStaffUser;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setMetricsLoading(true);`
);

const filtersStart = s.indexOf("      {/* Global Filters */}");
const metricsErrorStart = s.indexOf("      {metricsError ? (");
const row2Start = s.indexOf("      {/* Row 2: Revenue Trend + Status Breakdown */}");

if (filtersStart === -1 || metricsErrorStart === -1 || row2Start === -1) {
  console.error("Section markers not found", { filtersStart, metricsErrorStart, row2Start });
  process.exit(1);
}

const filtersOnly = s.slice(filtersStart, metricsErrorStart);
const before = s.slice(0, filtersStart);
const after = s.slice(row2Start);

const rebuilt =
  before +
  `      {metricsError ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
        >
          {metricsError}
        </motion.div>
      ) : null}

      <AdminDashboardStatsPanels
        metrics={metrics}
        loading={metricsLoading}
        visibleSections={statsVisibleSections}
      />

      {showPlaceholderDashboard ? (
        <>
` +
  filtersOnly +
  after;

const closeInsert = `        </>
      ) : null}

`;
const finalClose = "\n    </motion.div>\n  );\n}";
const finalCloseAlt = "\n    </div>\n  );\n}";
if (rebuilt.endsWith(finalCloseAlt)) {
  s = rebuilt.slice(0, -finalCloseAlt.length) + closeInsert + finalCloseAlt;
} else if (rebuilt.endsWith(finalClose)) {
  s = rebuilt.slice(0, -finalClose.length) + closeInsert + finalClose;
} else {
  console.error("Final close not found");
  process.exit(1);
}

fs.writeFileSync(path, s, "utf8");
console.log("Patched OK");
