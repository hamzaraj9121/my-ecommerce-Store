export interface ProductWriteInput {
  name?: string;
  description?: string;
  category?: string;
  brand?: string;
  colors?: string[];
  sizes?: string[];
  price?: number;
  discountPrice?: number | null;
  stock?: number;
  isTrending?: boolean;
  images?: string[];
  imageAssets?: { url: string; publicId: string }[];
}

interface ProductPricing {
  price: number;
  discountPrice?: number | null;
}

interface ProductValidationResult {
  data: ProductWriteInput | null;
  message: string | null;
}

const editableFields = new Set([
  "name",
  "category",
  "brand",
  "colors",
  "sizes",
  "description",
  "price",
  "discountPrice",
  "stock",
  "isTrending",
  "images",
  "imageAssets",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function isLocalImagePath(value: string): boolean {
  return (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    !/[\u0000-\u001f]/.test(value)
  );
}

function isProductImageAssetArray(
  value: unknown
): value is { url: string; publicId: string }[] {
  return (
    Array.isArray(value) &&
    value.every(
      (asset) =>
        isRecord(asset) &&
        Object.keys(asset).every((key) => key === "url" || key === "publicId") &&
        typeof asset.url === "string" &&
        asset.url.length <= 2048 &&
        isHttpUrl(asset.url) &&
        typeof asset.publicId === "string" &&
        asset.publicId.length > 0 &&
        asset.publicId.length <= 150
    )
  );
}

export function validateProductInput(
  value: unknown,
  options: { partial?: boolean; current?: ProductPricing } = {}
): ProductValidationResult {
  if (!isRecord(value)) {
    return { data: null, message: "Product data must be an object." };
  }

  if (Object.keys(value).some((field) => !editableFields.has(field))) {
    return { data: null, message: "Product data contains an unsupported field." };
  }

  const partial = options.partial === true;
  const has = (field: string) => Object.prototype.hasOwnProperty.call(value, field);

  if (
    !partial &&
    (!has("name") || !has("description") || !has("price"))
  ) {
    return {
      data: null,
      message: "Name, description, and price are required.",
    };
  }

  const data: ProductWriteInput = {};

  if (has("name")) {
    if (typeof value.name !== "string" || !value.name.trim() || value.name.trim().length > 150) {
      return {
        data: null,
        message: "Name is required and must be 150 characters or fewer.",
      };
    }
    data.name = value.name.trim();
  }

  if (has("description")) {
    if (
      typeof value.description !== "string" ||
      !value.description.trim() ||
      value.description.trim().length > 5000
    ) {
      return {
        data: null,
        message: "Description is required and must be 5000 characters or fewer.",
      };
    }
    data.description = value.description.trim();
  }

  for (const field of ["category", "brand"] as const) {
    if (has(field)) {
      const fieldValue = value[field];
      const maxLength = field === "category" ? 100 : 150;
      if (
        typeof fieldValue !== "string" ||
        fieldValue.trim().length > maxLength
      ) {
        return {
          data: null,
          message: `${field} must be ${maxLength} characters or fewer.`,
        };
      }
      data[field] = fieldValue.trim();
    }
  }

  if (has("price")) {
    if (
      typeof value.price !== "number" ||
      !Number.isFinite(value.price) ||
      value.price <= 0
    ) {
      return { data: null, message: "Price must be a number greater than zero." };
    }
    data.price = value.price;
  }

  if (has("discountPrice")) {
    if (value.discountPrice === null) {
      data.discountPrice = null;
    } else if (
      typeof value.discountPrice !== "number" ||
      !Number.isFinite(value.discountPrice) ||
      value.discountPrice < 0
    ) {
      return {
        data: null,
        message: "Discount price must be zero or greater.",
      };
    } else {
      data.discountPrice = value.discountPrice;
    }
  }

  const effectivePrice = data.price ?? options.current?.price;
  const effectiveDiscountPrice = has("discountPrice")
    ? data.discountPrice
    : options.current?.discountPrice;
  if (
    effectiveDiscountPrice != null &&
    effectivePrice !== undefined &&
    effectiveDiscountPrice >= effectivePrice
  ) {
    return {
      data: null,
      message: "Discount price must be less than the regular price.",
    };
  }

  if (has("stock")) {
    if (
      typeof value.stock !== "number" ||
      !Number.isInteger(value.stock) ||
      value.stock < 0
    ) {
      return {
        data: null,
        message: "Stock must be a non-negative integer.",
      };
    }
    data.stock = value.stock;
  }

  if (has("isTrending")) {
    if (typeof value.isTrending !== "boolean") {
      return { data: null, message: "isTrending must be a boolean." };
    }
    data.isTrending = value.isTrending;
  }

  if (has("colors")) {
    if (
      !Array.isArray(value.colors) ||
      value.colors.length > 20 ||
      value.colors.some(
        (color) =>
          typeof color !== "string" ||
          !color.trim() ||
          color.trim().length > 50
      )
    ) {
      return {
        data: null,
        message: "Colors must be an array of up to 20 strings, 50 characters each.",
      };
    }
    data.colors = value.colors.map((color) => (color as string).trim());
  }

  if (has("sizes")) {
    if (
      !Array.isArray(value.sizes) ||
      value.sizes.length > 20 ||
      value.sizes.some(
        (size) =>
          typeof size !== "string" ||
          !size.trim() ||
          size.trim().length > 50
      )
    ) {
      return {
        data: null,
        message: "Sizes must be an array of up to 20 strings, 50 characters each.",
      };
    }
    data.sizes = value.sizes.map((size) => (size as string).trim());
  }

  if (has("images")) {
    if (
      !Array.isArray(value.images) ||
      value.images.length > 6 ||
      value.images.some(
        (image) =>
          typeof image !== "string" ||
          image.length > 2048 ||
          (!isHttpUrl(image) && !isLocalImagePath(image))
      )
    ) {
      return {
        data: null,
        message: "Images must be valid URLs or local paths (up to 6).",
      };
    }
    data.images = value.images;
  }

  if (has("imageAssets")) {
    const assets: unknown = value.imageAssets;
    if (!isProductImageAssetArray(assets) || assets.length > 6) {
      return {
        data: null,
        message: "Image assets must contain valid URLs and public IDs (up to 6).",
      };
    }

    const publicIds = new Set<string>();
    for (const asset of assets) {
      if (
        publicIds.has(asset.publicId) ||
        (data.images && !data.images.includes(asset.url))
      ) {
        return {
          data: null,
          message: "Image assets must be unique and match the product images.",
        };
      }
      publicIds.add(asset.publicId);
    }
    data.imageAssets = assets;
  }

  if (has("images") && has("imageAssets") && data.images) {
    const assetUrls = new Set((data.imageAssets ?? []).map((asset) => asset.url));
    if (
      data.images.some(
        (image) =>
          image.startsWith("https://res.cloudinary.com/") &&
          !assetUrls.has(image)
      )
    ) {
      return {
        data: null,
        message: "Cloudinary images must include their image asset metadata.",
      };
    }
  }

  if (partial && Object.keys(data).length === 0) {
    return { data: null, message: "At least one product field is required." };
  }

  return { data, message: null };
}
