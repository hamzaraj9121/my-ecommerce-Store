import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import {
  InvalidProductImageAssetError,
  PRODUCT_IMAGE_FOLDER,
  PRODUCT_IMAGE_FORMATS,
  isProductCloudinaryUrl,
  validateCloudinaryProductImage,
  type ProductImageAsset,
} from "@/lib/cloudinaryImageValidation";

interface CloudinaryCredentials {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

function getCloudinaryCredentials(): CloudinaryCredentials {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET must be configured."
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return { cloudName, apiKey, apiSecret };
}

export function createProductImageUploadSignature() {
  const credentials = getCloudinaryCredentials();
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = randomUUID();
  const allowedFormats = PRODUCT_IMAGE_FORMATS.join(",");
  const signedParams = {
    timestamp,
    folder: PRODUCT_IMAGE_FOLDER,
    public_id: publicId,
    allowed_formats: allowedFormats,
  };

  return {
    cloudName: credentials.cloudName,
    apiKey: credentials.apiKey,
    timestamp,
    folder: PRODUCT_IMAGE_FOLDER,
    publicId,
    allowedFormats,
    signature: cloudinary.utils.api_sign_request(
      signedParams,
      credentials.apiSecret
    ),
  };
}

export async function verifyProductImageAsset(
  asset: ProductImageAsset
): Promise<void> {
  const { cloudName } = getCloudinaryCredentials();
  const response: unknown = await cloudinary.api.resource(asset.publicId, {
    resource_type: "image",
    type: "upload",
  });

  validateCloudinaryProductImage(asset, response, cloudName);
}

export async function verifyProductImageAssets(
  assets: ProductImageAsset[],
  images: string[]
): Promise<void> {
  const { cloudName } = getCloudinaryCredentials();
  const assetsByUrl = new Map(assets.map((asset) => [asset.url, asset]));

  if (
    assetsByUrl.size !== assets.length ||
    assets.some((asset) => !images.includes(asset.url))
  ) {
    throw new InvalidProductImageAssetError();
  }

  for (const image of images) {
    if (isProductCloudinaryUrl(image, cloudName) && !assetsByUrl.has(image)) {
      throw new InvalidProductImageAssetError();
    }
  }

  for (const asset of assets) {
    await verifyProductImageAsset(asset);
  }
}

export async function deleteCloudinaryProductImage(
  publicId: string
): Promise<void> {
  getCloudinaryCredentials();
  const response: unknown = await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    type: "upload",
    invalidate: true,
  });

  if (
    typeof response !== "object" ||
    response === null ||
    !("result" in response) ||
    (response.result !== "ok" && response.result !== "not found")
  ) {
    throw new Error("Cloudinary did not confirm image deletion.");
  }
}
