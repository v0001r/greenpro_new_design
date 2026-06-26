import { redirect } from "next/navigation";

export default async function AdminRenewProcessIndexPage({
  params,
}: {
  params: Promise<{ urn: string }>;
}) {
  const { urn } = await params;
  redirect(`/dashboard/products/renew/urn/${encodeURIComponent(urn)}/quick-view`);
}
