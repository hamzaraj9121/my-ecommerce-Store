import type { ProductImageAsset } from "@/lib/cloudinaryImageValidation";

export function moveProductImage(
  images: string[],
  fromIndex: number,
  toIndex: number
): string[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= images.length ||
    toIndex >= images.length ||
    fromIndex === toIndex
  ) {
    return images;
  }

  const reordered = [...images];
  const [image] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, image);
  return reordered;
}

export function getRemovedProductImageAssets(
  currentAssets: ProductImageAsset[],
  nextAssets: ProductImageAsset[]
): ProductImageAsset[] {
  const nextPublicIds = new Set(nextAssets.map((asset) => asset.publicId));
  return currentAssets.filter((asset) => !nextPublicIds.has(asset.publicId));
}

export async function cleanupProductImageAssets(
  assets: ProductImageAsset[],
  isReferencedByOrder: (url: string) => Promise<boolean>,
  deleteAsset: (publicId: string) => Promise<void>
): Promise<{
  referencedCount: number;
  failures: Array<{ publicId: string; error: unknown }>;
}> {
  let referencedCount = 0;
  const failures: Array<{ publicId: string; error: unknown }> = [];

  for (const asset of assets) {
    try {
      if (await isReferencedByOrder(asset.url)) {
        referencedCount += 1;
        continue;
      }
    } catch (error) {
      failures.push({ publicId: asset.publicId, error });
      continue;
    }

    try {
      await deleteAsset(asset.publicId);
    } catch (error) {
      failures.push({ publicId: asset.publicId, error });
    }
  }

  return { referencedCount, failures };
}
