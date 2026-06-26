import AdminDashboard from "@/components/dashboard/AdminDashboard";

/** Auth: `middleware.ts`. Avoid `cookies()` here so this segment stays fast to render. */
export default function DashboardPage() {
  return <AdminDashboard />;
}
