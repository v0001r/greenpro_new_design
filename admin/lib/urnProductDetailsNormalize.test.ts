import { describe, expect, it } from "vitest";
import {
  normalizeProductDetailsPayload,
  normalizeUrnVendorFields,
  dedupeUrnManufacturingPlants,
  resolveUrnPaymentVendorId,
  extractEoiContactForDrawer,
  extractEoiManufacturerNameForDrawer,
} from "./urnProductDetailsNormalize";

describe("urnProductDetailsNormalize", () => {
  it("maps vendor_details and snake_case vendor fields", () => {
    const vendor = normalizeUrnVendorFields({
      vendor_name: "Prabhas",
      vendor_email: "prabhasmiraki21@gmail.com",
      vendor_phone: "8909221332",
      vendor_details: {
        companyName: "PKR pvt ltd",
        name: "Prabhas",
        designation: "IT",
        email: "prabhasmiraki21@gmail.com",
      },
    });
    expect(vendor.vendorName).toBe("PKR pvt ltd");
    expect(vendor.companyName).toBe("PKR pvt ltd");
    expect(vendor.contactPersonName).toBe("Prabhas");
    expect(vendor.email).toBe("prabhasmiraki21@gmail.com");
    expect(vendor.phone).toBe("8909221332");
  });

  it("maps manufacturing_details._id from admin URN details API for payments", () => {
    const items = normalizeProductDetailsPayload({
      data: {
        manufacturing_details: {
          _id: "6a8eb3e5dc321e1a78bf5adc",
          manufacturerName: "Milton Company Hyderabad",
          gpInternalId: "GPML-031",
        },
        vendor_details: {
          companyName: "Milton Company Hyderabad",
          name: "Naveen Chari",
        },
        vendor_email: "naveenchari@yopmail.com",
        product_details_list: [{ eoiNo: "GPP001", productName: "Product X" }],
      },
    });
    expect(items[0]?.manufacturer?._id).toBe("6a8eb3e5dc321e1a78bf5adc");
    expect(items[0]?.manufacturer?.manufacturerName).toBe("Milton Company Hyderabad");
    expect(items[0]?.vendor?._id).toBe("6a8eb3e5dc321e1a78bf5adc");
    expect(resolveUrnPaymentVendorId(items)).toBe("6a8eb3e5dc321e1a78bf5adc");
  });

  it("maps vendorId and manufacturerId from root payload for payments", () => {
    const vendor = normalizeUrnVendorFields({
      vendorId: "6a0eb3e5dc321e1a78bf5adc",
      manufacturerId: "6a0eb3e5dc321e1a78bf5adc",
      vendor_name: "Naveen Chari",
    });
    expect(vendor._id).toBe("6a0eb3e5dc321e1a78bf5adc");

    const items = normalizeProductDetailsPayload({
      data: {
        manufacturerId: "6a0eb3e5dc321e1a78bf5adc",
        vendor_name: "Naveen Chari",
        product_details_list: [{ eoiNo: "GPP001", productName: "Product X" }],
      },
    });
    expect(resolveUrnPaymentVendorId(items)).toBe("6a0eb3e5dc321e1a78bf5adc");
  });

  it("prefers existing registration payment vendorId", () => {
    const items = normalizeProductDetailsPayload({
      data: {
        manufacturerId: "from-urn",
        product_details_list: [{ eoiNo: "GPP001" }],
      },
    });
    expect(
      resolveUrnPaymentVendorId(items, [{ vendorId: "from-payment" }])
    ).toBe("from-payment");
  });

  it("uses manufacturer name as companyName when vendor_details.companyName is absent", () => {
    const vendor = normalizeUrnVendorFields({
      vendor_name: "Naveen Chari",
      manufacturer: { manufacturerName: "Milton Company Hyderabad" },
      vendor_details: { name: "Naveen Chari" },
    });
    expect(vendor.companyName).toBe("Milton Company Hyderabad");
    expect(vendor.contactPersonName).toBe("Naveen Chari");
    expect(vendor.vendorName).toBe("Milton Company Hyderabad");
  });

  it("dedupes manufacturing plants repeated across product lines", () => {
    const plants = dedupeUrnManufacturingPlants([
      { eoiNo: "GPP001", productName: "A", plantName: "Plant 1", plantLocation: "Hyderabad" },
      { eoiNo: "GPP001", productName: "B", plantName: "Plant 1", plantLocation: "Hyderabad" },
      { eoiNo: "GPP001", productName: "B", plantName: "Plant 2", plantLocation: "Chennai" },
    ]);
    expect(plants).toHaveLength(2);
    expect(plants.map((p) => p.plantName)).toEqual(["Plant 1", "Plant 2"]);
  });

  it("normalizes single-object data payload with product_details_list", () => {
    const items = normalizeProductDetailsPayload({
      data: {
        vendor_name: "Prabhas",
        vendor_email: "a@b.com",
        vendor_phone: "123",
        vendor_details: { companyName: "PKR pvt ltd", name: "Prabhas", email: "a@b.com" },
        category: { categoryName: "Paints" },
        plants: [{ eoiNo: "GPPPK190029", plantName: "Plant A", plantLocation: "Hyderabad" }],
        payments: [{ paymentId: 1, quoteTotal: 100 }],
        product_details_list: [{ eoiNo: "GPPPK190029", productName: "Product X", plantCount: 1 }],
      },
    });
    expect(items).toHaveLength(1);
    expect(items[0]?.vendor?.vendorName).toBe("PKR pvt ltd");
    expect(items[0]?.vendor?.contactPersonName).toBe("Prabhas");
    expect(items[0]?.vendor?.email).toBe("a@b.com");
    expect(items[0]?.plants?.[0]?.plantName).toBe("Plant A");
    expect(items[0]?.payments).toHaveLength(1);
  });

  it("extractEoiManufacturerNameForDrawer reads manufacturer from product_details_list entry", () => {
    const payload = {
      data: {
        product_details_list: [
          {
            eoiNo: "GPGR029078",
            productName: "Film",
            manufacturer: { manufacturerName: "ACME Manufacturing Pvt Ltd" },
          },
        ],
      },
    };
    expect(extractEoiManufacturerNameForDrawer(payload, "GPGR029078")).toBe("ACME Manufacturing Pvt Ltd");
  });

  it("extractEoiContactForDrawer reads plant stateName when state is absent", () => {
    const payload = {
      data: {
        vendor_phone: "9990001111",
        vendor_email: "vendor@example.com",
        plantDetails: [
          {
            eoiNo: "GPGR029078",
            plantName: "R R KABEL LIMITED 1",
            plantLocation: "Somewhere",
            city: "Hyderabad",
            stateName: "New South Wales",
          },
        ],
        product_details_list: [{ eoiNo: "GPGR029078", productName: "P1", plantCount: 1 }],
      },
    };
    const c = extractEoiContactForDrawer(payload, "GPGR029078");
    expect(c.phone).toBe("9990001111");
    expect(c.email).toBe("vendor@example.com");
    expect(c.city).toBe("Hyderabad");
    expect(c.state).toBe("New South Wales");
    expect(c.location).toBe("Somewhere");
  });

  it("merges shared process_life_cycle_approach_documents onto each product_details_list row", () => {
    const items = normalizeProductDetailsPayload({
      data: {
        process_life_cycle_approach_documents: [
          {
            productDocumentId: 1,
            documentLink: "/uploads/urns/URN-X/report.pdf",
            documentForm: "process_life_cycle_approach",
            documentFormSubsection: "life_cycle_implementation_documents",
          },
        ],
        product_details_list: [
          { eoiNo: "EOI-A", productName: "A" },
          { eoiNo: "EOI-B", productName: "B" },
        ],
      },
    });
    expect(items).toHaveLength(2);
    expect(items[0]?.process_life_cycle_approach_documents).toHaveLength(1);
    expect(items[1]?.process_life_cycle_approach_documents).toHaveLength(1);
  });

  it("extractEoiContactForDrawer reads vendor and plant for matching eoiNo", () => {
    const payload = {
      data: {
        vendor_phone: "9990001111",
        vendor_email: "vendor@example.com",
        stateName: "Karnataka",
        cityName: "Bengaluru",
        plants: [
          {
            eoiNo: "EOI-1",
            plantLocation: "Industrial Area Phase 2",
            city: "Mysuru",
            state: "KA",
          },
        ],
        product_details_list: [{ eoiNo: "EOI-1", productName: "P1", plantCount: 1 }],
      },
    };
    const c = extractEoiContactForDrawer(payload, "EOI-1");
    expect(c.phone).toBe("9990001111");
    expect(c.email).toBe("vendor@example.com");
    expect(c.location).toBe("Industrial Area Phase 2");
    expect(c.state).toBe("KA");
    expect(c.city).toBe("Mysuru");
  });
});
