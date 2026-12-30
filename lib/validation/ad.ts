export const AD_VIDEO_FOLDER = "ads";
export const AD_VIDEO_MAX_BYTES = 30 * 1024 * 1024;
export const AD_VIDEO_FORMATS = ["mp4", "webm"] as const;

export interface AdCreateInput {
  productId: string;
  title: string;
  videoUrl: string;
  videoPublicId: string;
  isActive: boolean;
}

export interface AdUpdateInput {
  productId?: string;
  title?: string;
  videoUrl?: string;
  videoPublicId?: string;
  isActive?: boolean;
}

interface ValidationResult<T> {
  data: T | null;
  message: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(
  value: Record<string, unknown>,
  allowedKeys: readonly string[]
): boolean {
  return Object.keys(value).every((key) => allowedKeys.includes(key));
}

function isProductId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
}

function isTitle(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= 120
  );
}

function isVideoAsset(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 2048;
}

export function validateAdCreateInput(
  value: unknown
): ValidationResult<AdCreateInput> {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, [
      "productId",
      "title",
      "videoUrl",
      "videoPublicId",
      "isActive",
    ])
  ) {
    return { data: null, message: "Ad contains unsupported fields." };
  }

  if (
    !isProductId(value.productId) ||
    !isTitle(value.title) ||
    !isVideoAsset(value.videoUrl) ||
    !isVideoAsset(value.videoPublicId) ||
    (value.isActive !== undefined && typeof value.isActive !== "boolean")
  ) {
    return { data: null, message: "Ad details are invalid." };
  }

  return {
    data: {
      productId: value.productId,
      title: value.title.trim(),
      videoUrl: value.videoUrl,
      videoPublicId: value.videoPublicId,
      isActive: value.isActive !== false,
    },
    message: null,
  };
}

export function validateAdUpdateInput(
  value: unknown
): ValidationResult<AdUpdateInput> {
  const allowedKeys = [
    "productId",
    "title",
    "videoUrl",
    "videoPublicId",
    "isActive",
  ];
  if (!isRecord(value) || !hasOnlyKeys(value, allowedKeys)) {
    return { data: null, message: "Ad contains unsupported fields." };
  }

  const hasVideoUrl = Object.hasOwn(value, "videoUrl");
  const hasVideoPublicId = Object.hasOwn(value, "videoPublicId");
  if (
    Object.keys(value).length === 0 ||
    (value.productId !== undefined && !isProductId(value.productId)) ||
    (value.title !== undefined && !isTitle(value.title)) ||
    hasVideoUrl !== hasVideoPublicId ||
    (value.isActive !== undefined && typeof value.isActive !== "boolean")
  ) {
    return { data: null, message: "Ad details are invalid." };
  }

  let videoUrl: string | undefined;
  let videoPublicId: string | undefined;
  if (hasVideoUrl) {
    if (!isVideoAsset(value.videoUrl) || !isVideoAsset(value.videoPublicId)) {
      return { data: null, message: "Ad details are invalid." };
    }
    videoUrl = value.videoUrl;
    videoPublicId = value.videoPublicId;
  }

  return {
    data: {
      ...(value.productId === undefined
        ? {}
        : { productId: value.productId }),
      ...(value.title === undefined ? {} : { title: value.title.trim() }),
      ...(videoUrl === undefined ? {} : { videoUrl, videoPublicId }),
      ...(value.isActive === undefined ? {} : { isActive: value.isActive }),
    },
    message: null,
  };
}

export function validateAdOrderInput(
  value: unknown
): ValidationResult<string[]> {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, ["orderedIds"]) ||
    !Array.isArray(value.orderedIds) ||
    value.orderedIds.length > 500 ||
    !value.orderedIds.every(
      (id): id is string =>
        typeof id === "string" && /^[a-f\d]{24}$/i.test(id)
    ) ||
    new Set(value.orderedIds).size !== value.orderedIds.length
  ) {
    return { data: null, message: "Ad order is invalid." };
  }

  return { data: value.orderedIds, message: null };
}

export function isValidAdVideoPublicId(value: string): boolean {
  const uuid =
    "[a-f\\d]{8}-[a-f\\d]{4}-4[a-f\\d]{3}-[89ab][a-f\\d]{3}-[a-f\\d]{12}";
  return new RegExp(`^(?:${uuid}|${AD_VIDEO_FOLDER}/${uuid})$`, "i").test(
    value
  );
}

export class InvalidAdVideoAssetError extends Error {
  constructor() {
    super("The uploaded video could not be verified.");
    this.name = "InvalidAdVideoAssetError";
  }
}

export interface AdVideoAsset {
  url: string;
  publicId: string;
}

export function validateCloudinaryAdVideo(
  asset: AdVideoAsset,
  value: unknown,
  cloudName: string
): void {
  if (!isRecord(value)) {
    throw new InvalidAdVideoAssetError();
  }

  const resource = value;
  const folder = resource.asset_folder ?? resource.folder;
  const format =
    typeof resource.format === "string" ? resource.format.toLowerCase() : "";
  let url: URL | null = null;
  try {
    url = new URL(asset.url);
  } catch {
    url = null;
  }

  if (
    !isValidAdVideoPublicId(asset.publicId) ||
    resource.public_id !== asset.publicId ||
    resource.resource_type !== "video" ||
    resource.type !== "upload" ||
    folder !== AD_VIDEO_FOLDER ||
    typeof resource.bytes !== "number" ||
    !Number.isInteger(resource.bytes) ||
    resource.bytes <= 0 ||
    resource.bytes > AD_VIDEO_MAX_BYTES ||
    !AD_VIDEO_FORMATS.some((allowedFormat) => allowedFormat === format) ||
    typeof resource.secure_url !== "string" ||
    resource.secure_url !== asset.url ||
    !url ||
    url.protocol !== "https:" ||
    url.hostname !== "res.cloudinary.com" ||
    !url.pathname.startsWith(`/${cloudName}/video/upload/`) ||
    !url.pathname.endsWith(`.${format}`)
  ) {
    throw new InvalidAdVideoAssetError();
  }
}
