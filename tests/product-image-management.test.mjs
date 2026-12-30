import assert from "node:assert/strict";
import test from "node:test";
import {
  InvalidProductImageAssetError,
  PRODUCT_IMAGE_MAX_BYTES,
  validateCloudinaryProductImage,
} from "../lib/cloudinaryImageValidation.ts";
import {
  cleanupProductImageAssets,
  getRemovedProductImageAssets,
  moveProductImage,
} from "../lib/productImages.ts";
import { validateProductInput } from "../lib/validation/product.ts";

const cloudName = "shop-cloud";
const firstAsset = {
  url: `https://res.cloudinary.com/${cloudName}/image/upload/v1/products/11111111-1111-4111-8111-111111111111.jpg`,
  publicId: "11111111-1111-4111-8111-111111111111",
};
const secondAsset = {
  url: `https://res.cloudinary.com/${cloudName}/image/upload/v1/products/22222222-2222-4222-8222-222222222222.webp`,
  publicId: "22222222-2222-4222-8222-222222222222",
};

function validResource(asset, overrides = {}) {
  return {
    public_id: asset.publicId,
    resource_type: "image",
    type: "upload",
    bytes: PRODUCT_IMAGE_MAX_BYTES,
    format: "jpg",
    secure_url: asset.url,
    folder: "products",
    ...overrides,
  };
}

test("add and edit retain local images and validate Cloudinary assets", () => {
  const added = validateProductInput({
    name: "Shawl",
    description: "Lightweight",
    price: 25,
    images: ["/products/shawl.jpg", firstAsset.url],
    imageAssets: [firstAsset],
  });
  assert.equal(added.message, null);
  assert.deepEqual(added.data?.images, ["/products/shawl.jpg", firstAsset.url]);
  assert.deepEqual(added.data?.imageAssets, [firstAsset]);

  const edited = validateProductInput(
    {
      images: [firstAsset.url, "/products/shawl.jpg"],
      imageAssets: [firstAsset],
    },
    { partial: true, current: { price: 25 } }
  );
  assert.equal(edited.message, null);
  assert.deepEqual(edited.data?.images?.[0], firstAsset.url);
});

test("reordering updates the primary image and removing an asset identifies cleanup candidates", () => {
  const reordered = moveProductImage(
    ["/products/shawl.jpg", firstAsset.url, secondAsset.url],
    2,
    0
  );
  assert.deepEqual(reordered, [secondAsset.url, "/products/shawl.jpg", firstAsset.url]);
  assert.deepEqual(
    getRemovedProductImageAssets([firstAsset, secondAsset], [secondAsset]),
    [firstAsset]
  );
});

test("Cloudinary verification rejects wrong format, size, folder, and public ID", () => {
  validateCloudinaryProductImage(
    firstAsset,
    validResource(firstAsset),
    cloudName
  );

  for (const overrides of [
    { format: "gif" },
    { bytes: PRODUCT_IMAGE_MAX_BYTES + 1 },
    { folder: "other-folder" },
    { public_id: "not-the-issued-id" },
  ]) {
    assert.throws(
      () =>
        validateCloudinaryProductImage(
          firstAsset,
          validResource(firstAsset, overrides),
          cloudName
        ),
      InvalidProductImageAssetError
    );
  }
});

test("six-image limit and failed verification responses are rejected", () => {
  const images = Array.from({ length: 7 }, (_, index) => `/products/${index}.jpg`);
  const tooManyImages = validateProductInput({
    name: "Shawl",
    description: "Lightweight",
    price: 25,
    images,
  });
  assert.match(tooManyImages.message ?? "", /up to 6/);

  assert.throws(
    () => validateCloudinaryProductImage(firstAsset, {}, cloudName),
    InvalidProductImageAssetError
  );
});

test("cleanup never deletes an image referenced by an order", async () => {
  const deleted = [];
  const result = await cleanupProductImageAssets(
    [firstAsset, secondAsset],
    async (url) => url === firstAsset.url,
    async (publicId) => deleted.push(publicId)
  );

  assert.equal(result.referencedCount, 1);
  assert.deepEqual(deleted, [secondAsset.publicId]);
  assert.deepEqual(result.failures, []);
});

test("cleanup reports a Cloudinary deletion failure", async () => {
  const events = [];
  const result = await cleanupProductImageAssets(
    [firstAsset],
    async () => {
      events.push("order-check");
      return false;
    },
    async () => {
      events.push("delete");
      throw new Error("Cloudinary unavailable");
    }
  );

  assert.deepEqual(events, ["order-check", "delete"]);
  assert.equal(result.failures.length, 1);
});
