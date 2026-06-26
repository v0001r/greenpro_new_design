import { AuthLayout } from "@/components/layouts/AuthLayout";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      responsive
      logoSectionClass="h-40 md:h-auto"
      logoWidth={140}
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}