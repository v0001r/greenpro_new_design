import UrnProcessDetail from "@/components/products/uncertified/UrnProcessDetail";

/**
 * Certified product process view: same detail data as the un-certified flow, but read-only
 * (no workflow actions, payment edits, or admin comment submission). URL stays under
 * /dashboard/products/certified/urn/...
 */
export default function CertifiedUrnProcessPage() {
  return (
    <UrnProcessDetail
      readOnly
      listHref="/dashboard/products/certified"
      listLabel="Certified Products List"
    />
  );
}
