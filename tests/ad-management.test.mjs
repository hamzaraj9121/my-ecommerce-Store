import assert from "node:assert/strict";
import test from "node:test";
import {
  AD_VIDEO_MAX_BYTES,
  InvalidAdVideoAssetError,
  validateAdCreateInput,
  validateAdOrderInput,
  validateAdUpdateInput,
  validateCloudinaryAdVideo,
} from "../lib/validation/ad.ts";

const cloudName = "shop-cloud";
const asset = {
  url: `https://res.cloudinary.com/${cloudName}/video/upload/v1/ads/11111111-1111-4111-8111-111111111111.mp4`,
  publicId: "11111111-1111-4111-8111-111111111111",
};

function validResource(overrides = {}) {
  return {
    public_id: asset.publicId,
    resource_type: "video",
    type: "upload",
    bytes: AD_VIDEO_MAX_BYTES,
    format: "mp4",
    secure_url: asset.url,
    folder: "ads",
    ...overrides,
  };
}

test("ad input requires an existing-style product ID, title, and uploaded asset", () => {
  const valid = validateAdCreateInput({
    productId: "aaaaaaaaaaaaaaaaaaaaaaaa",
    title: "Featured product",
    videoUrl: asset.url,
    videoPublicId: asset.publicId,
  });
  assert.equal(valid.message, null);
  assert.equal(valid.data?.isActive, true);

  const invalid = validateAdCreateInput({
    productId: "not-an-id",
    title: " ",
    videoUrl: asset.url,
    videoPublicId: asset.publicId,
    extra: true,
  });
  assert.ok(invalid.message);
});

test("editing can change ad metadata but cannot submit half a video asset", () => {
  assert.equal(
    validateAdUpdateInput({ title: "New title" }).message,
    null
  );
  assert.ok(
    validateAdUpdateInput({ videoUrl: asset.url }).message
  );
  assert.ok(
    validateAdUpdateInput({ isActive: "false" }).message
  );
});

test("ad ordering accepts unique object IDs only", () => {
  assert.deepEqual(
    validateAdOrderInput({
      orderedIds: [
        "aaaaaaaaaaaaaaaaaaaaaaaa",
        "bbbbbbbbbbbbbbbbbbbbbbbb",
      ],
    }).data,
    ["aaaaaaaaaaaaaaaaaaaaaaaa", "bbbbbbbbbbbbbbbbbbbbbbbb"]
  );
  assert.ok(
    validateAdOrderInput({
      orderedIds: [
        "aaaaaaaaaaaaaaaaaaaaaaaa",
        "aaaaaaaaaaaaaaaaaaaaaaaa",
      ],
    }).message
  );
});

test("server-side Cloudinary verification rejects unsupported format and oversized videos", () => {
  validateCloudinaryAdVideo(asset, validResource(), cloudName);

  for (const overrides of [
    { format: "mov" },
    { bytes: AD_VIDEO_MAX_BYTES + 1 },
    { resource_type: "image" },
    { folder: "other-folder" },
    { public_id: "unissued-video" },
    {
      secure_url: `https://res.cloudinary.com/${cloudName}/image/upload/file.jpg`,
    },
  ]) {
    assert.throws(
      () =>
        validateCloudinaryAdVideo(
          asset,
          validResource(overrides),
          cloudName
        ),
      InvalidAdVideoAssetError
    );
  }
});
