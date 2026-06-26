import { PageTransition } from "@/components/ui/PageTransition";
import AdminLayout from "@/components/ui/AdminLayout";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AdminActionLockProvider } from "@/components/providers/AdminActionLockProvider";

/** Session is enforced in `middleware.ts` (Edge). Avoid `cookies()` here — it forces dynamic RSC work on every navigation. */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <AdminActionLockProvider>
        <AdminLayout>
          <PageTransition>{children}</PageTransition>
        </AdminLayout>
      </AdminActionLockProvider>
    </ProtectedRoute>
  );
}
