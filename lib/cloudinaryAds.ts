import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import {
  AD_VIDEO_FOLDER,
  AD_VIDEO_FORMATS,
  InvalidAdVideoAssetError,
  isValidAdVideoPublicId,
  validateCloudinaryAdVideo,
  type AdVideoAsset,
} from "@/lib/validation/ad";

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

export function createAdVideoUploadSignature() {
  const credentials = getCloudinaryCredentials();
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = randomUUID();
  const allowedFormats = AD_VIDEO_FORMATS.join(",");
  const signedParams = {
    timestamp,
    folder: AD_VIDEO_FOLDER,
    public_id: publicId,
    allowed_formats: allowedFormats,
  };

  return {
    cloudName: credentials.cloudName,
    apiKey: credentials.apiKey,
    timestamp,
    folder: AD_VIDEO_FOLDER,
    publicId,
    allowedFormats,
    signature: cloudinary.utils.api_sign_request(
      signedParams,
      credentials.apiSecret
    ),
  };
}

export async function verifyAdVideoAsset(
  asset: AdVideoAsset
): Promise<{ url: string; publicId: string; posterUrl: string }> {
  const { cloudName } = getCloudinaryCredentials();
  if (!isValidAdVideoPublicId(asset.publicId)) {
    throw new InvalidAdVideoAssetError();
  }

  const response: unknown = await cloudinary.api.resource(asset.publicId, {
    resource_type: "video",
    type: "upload",
  });
  validateCloudinaryAdVideo(asset, response, cloudName);

  const posterUrl = asset.url
    .replace("/video/upload/", "/video/upload/so_0,f_jpg,q_auto/")
    .replace(/\.(?:mp4|webm)$/i, ".jpg");

  return { ...asset, posterUrl };
}

export function getOptimizedAdVideoUrl(videoUrl: string): string {
  return videoUrl.replace(
    "/video/upload/",
    "/video/upload/f_auto,q_auto/"
  );
}

export async function deleteCloudinaryAdVideo(
  publicId: string
): Promise<void> {
  if (!isValidAdVideoPublicId(publicId)) {
    throw new InvalidAdVideoAssetError();
  }
  getCloudinaryCredentials();
  const response: unknown = await cloudinary.uploader.destroy(publicId, {
    resource_type: "video",
    type: "upload",
    invalidate: true,
  });

  if (
    typeof response !== "object" ||
    response === null ||
    !("result" in response) ||
    (response.result !== "ok" && response.result !== "not found")
  ) {
    throw new Error("Cloudinary did not confirm video deletion.");
  }
}
