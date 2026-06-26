import type { UncertifiedManufacturer } from "@/lib/adminProductsList";

export type CertifiedProductListEditPatch = {
  productMongoId: string;
  urnNo: string;
  productName: string;
  productDetails: string;
  validTill: string;
  productImage?: string;
  clearProductImage?: boolean;
};

export function applyCertifiedProductEditToManufacturers(
  manufacturers: UncertifiedManufacturer[],
  patch: CertifiedProductListEditPatch
): UncertifiedManufacturer[] {
  const productId = patch.productMongoId.trim();
  const urnNo = patch.urnNo.trim();
  if (!productId || !urnNo) return manufacturers;

  return manufacturers.map((mfr) => ({
    ...mfr,
    urns: mfr.urns.map((urn) => {
      if (urn.urn !== urnNo) return urn;
      return {
        ...urn,
        eois: urn.eois.map((eoi) => {
          if (eoi.productMongoId.trim() !== productId) return eoi;
          return {
            ...eoi,
            productName: patch.productName,
            productDetails: patch.productDetails,
            validTill: patch.validTill,
            productImage: patch.clearProductImage
              ? ""
              : patch.productImage !== undefined
                ? patch.productImage
                : eoi.productImage,
          };
        }),
      };
    }),
  }));
}
