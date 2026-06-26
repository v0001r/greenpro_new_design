import { notFound } from "next/navigation";
import { SummitPublicBody } from "@/components/summit/SummitPublicBody";
import { getPublicSummit, SummitApiError } from "@/lib/summitApi";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function PublicSummitEventPage({ params }: PageProps) {
  const { slug } = await params;
  if (!slug?.trim()) notFound();

  try {
    const summit = await getPublicSummit(slug.trim());
    if (summit.basic.status !== "active") notFound();
    return (
      <main className="min-h-screen bg-gray-100 dark:bg-gray-950">
        <SummitPublicBody data={summit} />
      </main>
    );
  } catch (err) {
    if (err instanceof SummitApiError && (err.status === 404 || err.status === 403)) {
      notFound();
    }
    throw err;
  }
}
