import type { UncertifiedManufacturer } from "@/lib/adminProductsList";
import { readExpiredReactivateProductId } from "@/lib/products/expiredReactivate.service";

export type ExpiredReactivateRemovalScope =
  | { type: "urn"; urnNo: string }
  | { type: "product"; urnNo: string; productId: string };

export function removeExpiredReactivatedProductsFromManufacturers(
  manufacturers: UncertifiedManufacturer[],
  scope: ExpiredReactivateRemovalScope
): { manufacturers: UncertifiedManufacturer[]; removedEoiCount: number } {
  const urnNo = scope.urnNo.trim();
  let removedEoiCount = 0;

  const next = manufacturers
    .map((mfr) => {
      const urns = mfr.urns
        .map((urn) => {
          if (urn.urn !== urnNo) return urn;

          if (scope.type === "urn") {
            removedEoiCount += urn.eois.length;
            return null;
          }

          const productId = scope.productId.trim();
          const eois = urn.eois.filter((eoi) => {
            const id = readExpiredReactivateProductId(eoi);
            return id !== productId;
          });
          removedEoiCount += urn.eois.length - eois.length;
          if (eois.length === 0) return null;
          return { ...urn, eois, totalEoi: eois.length };
        })
        .filter((urn): urn is NonNullable<typeof urn> => urn !== null);

      const totalEois = urns.reduce((sum, u) => sum + u.eois.length, 0);
      return { ...mfr, urns, totalUrns: urns.length, totalEois };
    })
    .filter((mfr) => mfr.urns.length > 0);

  return { manufacturers: next, removedEoiCount };
}
