import { redirect } from 'next/navigation';

export default function RenewProcessIndexPage({ params }: { params: { urn: string } }) {
  redirect(`/renew-process/${encodeURIComponent(params.urn)}/quick-view`);
}
