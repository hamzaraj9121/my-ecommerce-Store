export const PRODUCT_IMAGE_FOLDER = "products";
export const PRODUCT_IMAGE_MAX_BYTES = 3 * 1024 * 1024;
export const PRODUCT_IMAGE_MAX_COUNT = 6;
export const PRODUCT_IMAGE_FORMATS = ["jpg", "png", "webp"] as const;

export interface ProductImageAsset {
  url: string;
  publicId: string;
}

export class InvalidProductImageAssetError extends Error {
  constructor() {
    super("The uploaded image could not be verified.");
    this.name = "InvalidProductImageAssetError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isProductImagePublicId(value: string): boolean {
  const uuid =
    "[a-f\\d]{8}-[a-f\\d]{4}-4[a-f\\d]{3}-[89ab][a-f\\d]{3}-[a-f\\d]{12}";
  return new RegExp(`^(?:${uuid}|${PRODUCT_IMAGE_FOLDER}/${uuid})$`, "i").test(
    value
  );
}

export function isProductCloudinaryUrl(value: string, cloudName: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      url.pathname.startsWith(`/${cloudName}/image/upload/`)
    );
  } catch {
    return false;
  }
}

export function validateCloudinaryProductImage(
  asset: ProductImageAsset,
  value: unknown,
  cloudName: string
): void {
  if (!isRecord(value)) {
    throw new InvalidProductImageAssetError();
  }

  const resource = value;
  const folder = resource.asset_folder ?? resource.folder;
  const format =
    typeof resource.format === "string" ? resource.format.toLowerCase() : "";

  if (
    !isProductImagePublicId(asset.publicId) ||
    resource.public_id !== asset.publicId ||
    resource.resource_type !== "image" ||
    resource.type !== "upload" ||
    folder !== PRODUCT_IMAGE_FOLDER ||
    typeof resource.bytes !== "number" ||
    !Number.isInteger(resource.bytes) ||
    resource.bytes <= 0 ||
    resource.bytes > PRODUCT_IMAGE_MAX_BYTES ||
    !PRODUCT_IMAGE_FORMATS.some((allowedFormat) => allowedFormat === format) ||
    typeof resource.secure_url !== "string" ||
    resource.secure_url !== asset.url ||
    !isProductCloudinaryUrl(asset.url, cloudName)
  ) {
    throw new InvalidProductImageAssetError();
  }
}
