import {
  CATEGORY_IMAGE_MAX_HEIGHT,
  CATEGORY_IMAGE_MAX_WIDTH,
} from "@/lib/categoryImageValidation";
import {
  HERO_BANNER_CROP_ASPECT,
  HERO_BANNER_CROP_HEIGHT,
  HERO_BANNER_CROP_WIDTH,
  SQUARE_IMAGE_CROP_ASPECT,
  SQUARE_IMAGE_CROP_SIZE,
} from "@/lib/heroBannerCrop";

export type AdminImageCropPreset = {
  aspect?: number;
  outputWidth?: number;
  outputHeight?: number;
  dimensionLabel: string;
};

/** Crop presets aligned with each admin upload's allowed dimensions. */
export const ADMIN_IMAGE_CROP_PRESETS = {
  heroBanner: {
    aspect: HERO_BANNER_CROP_ASPECT,
    outputWidth: HERO_BANNER_CROP_WIDTH,
    outputHeight: HERO_BANNER_CROP_HEIGHT,
    dimensionLabel: `${HERO_BANNER_CROP_WIDTH}×${HERO_BANNER_CROP_HEIGHT}`,
  },
  category: {
    aspect: 1,
    outputWidth: CATEGORY_IMAGE_MAX_WIDTH,
    outputHeight: CATEGORY_IMAGE_MAX_HEIGHT,
    dimensionLabel: `${CATEGORY_IMAGE_MAX_WIDTH}×${CATEGORY_IMAGE_MAX_HEIGHT}`,
  },
  teamMember: {
    aspect: 300 / 400,
    outputWidth: 300,
    outputHeight: 400,
    dimensionLabel: "300×400",
  },
  square400: {
    aspect: SQUARE_IMAGE_CROP_ASPECT,
    outputWidth: SQUARE_IMAGE_CROP_SIZE,
    outputHeight: SQUARE_IMAGE_CROP_SIZE,
    dimensionLabel: `${SQUARE_IMAGE_CROP_SIZE}×${SQUARE_IMAGE_CROP_SIZE}`,
  },
  gallery: {
    aspect: HERO_BANNER_CROP_ASPECT,
    outputWidth: HERO_BANNER_CROP_WIDTH,
    outputHeight: HERO_BANNER_CROP_HEIGHT,
    dimensionLabel: `${HERO_BANNER_CROP_WIDTH}×${HERO_BANNER_CROP_HEIGHT}`,
  },
} as const satisfies Record<string, AdminImageCropPreset>;
