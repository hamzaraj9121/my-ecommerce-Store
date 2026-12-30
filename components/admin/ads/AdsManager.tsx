"use client";

import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  AD_VIDEO_FORMATS,
  AD_VIDEO_MAX_BYTES,
} from "@/lib/validation/ad";

interface ProductOption {
  _id: string;
  name: string;
  slug: string;
  images: string[];
  sizes: string[];
  colors: string[];
  stock: number;
  price: number;
}

interface AdRecord {
  _id: string;
  title: string;
  videoUrl: string;
  videoPublicId: string;
  posterUrl: string;
  order: number;
  isActive: boolean;
  productId: ProductOption | null;
}

interface VideoAsset {
  url: string;
  publicId: string;
  posterUrl: string;
}

interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId: string;
  allowedFormats: string;
  signature: string;
}

function isUploadSignature(value: unknown): value is UploadSignature {
  return (
    typeof value === "object" &&
    value !== null &&
    "cloudName" in value &&
    typeof value.cloudName === "string" &&
    "apiKey" in value &&
    typeof value.apiKey === "string" &&
    "timestamp" in value &&
    typeof value.timestamp === "number" &&
    "folder" in value &&
    typeof value.folder === "string" &&
    "publicId" in value &&
    typeof value.publicId === "string" &&
    "allowedFormats" in value &&
    typeof value.allowedFormats === "string" &&
    "signature" in value &&
    typeof value.signature === "string"
  );
}

function isVideoAsset(value: unknown): value is VideoAsset {
  return (
    typeof value === "object" &&
    value !== null &&
    "url" in value &&
    typeof value.url === "string" &&
    "publicId" in value &&
    typeof value.publicId === "string" &&
    "posterUrl" in value &&
    typeof value.posterUrl === "string"
  );
}

function getErrorMessage(value: unknown, fallback: string): string {
  return value instanceof Error ? value.message : fallback;
}

async function getResponseMessage(response: Response, fallback: string) {
  const body: unknown = await response.json().catch(() => null);
  return typeof body === "object" &&
    body !== null &&
    "message" in body &&
    typeof body.message === "string"
    ? body.message
    : fallback;
}

export default function AdsManager() {
  const [ads, setAds] = useState<AdRecord[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [productId, setProductId] = useState("");
  const [videoAsset, setVideoAsset] = useState<VideoAsset | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [editingAdId, setEditingAdId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [busyAdId, setBusyAdId] = useState<string | null>(null);

  const loadManagerData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [adsResponse, productsResponse] = await Promise.all([
        fetch("/api/admin/ads", { cache: "no-store" }),
        fetch("/api/products?includeImageAssets=1", { cache: "no-store" }),
      ]);
      if (!adsResponse.ok) {
        throw new Error(await getResponseMessage(adsResponse, "Failed to load ads."));
      }
      if (!productsResponse.ok) {
        throw new Error(
          await getResponseMessage(productsResponse, "Failed to load products.")
        );
      }
      const adsData: unknown = await adsResponse.json();
      const productsData: unknown = await productsResponse.json();
      if (!Array.isArray(adsData) || !Array.isArray(productsData)) {
        throw new Error("The ads or product response was invalid.");
      }
      setAds(adsData as AdRecord[]);
      setProducts(productsData as ProductOption[]);
    } catch (loadFailure) {
      setLoadError(getErrorMessage(loadFailure, "Could not load ad manager data."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadManagerData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadManagerData]);

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function resetForm() {
    setEditingAdId(null);
    setTitle("");
    setProductId("");
    setVideoAsset(null);
    setPreviewUrl("");
    setError("");
  }

  function startEditing(ad: AdRecord) {
    setEditingAdId(ad._id);
    setTitle(ad.title);
    setProductId(ad.productId?._id ?? "");
    setVideoAsset({
      url: ad.videoUrl,
      publicId: ad.videoPublicId,
      posterUrl: ad.posterUrl,
    });
    setPreviewUrl(ad.videoUrl);
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function uploadToCloudinary(
    file: File,
    signature: UploadSignature
  ): Promise<{ url: string; publicId: string }> {
    return new Promise((resolve, reject) => {
      const data = new FormData();
      data.append("file", file);
      data.append("api_key", signature.apiKey);
      data.append("timestamp", String(signature.timestamp));
      data.append("folder", signature.folder);
      data.append("public_id", signature.publicId);
      data.append("allowed_formats", signature.allowedFormats);
      data.append("signature", signature.signature);

      const request = new XMLHttpRequest();
      request.open(
        "POST",
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/video/upload`
      );
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          setUploadProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
      request.onerror = () => reject(new Error("The video upload failed."));
      request.onload = () => {
        let response: unknown;
        try {
          response = JSON.parse(request.responseText);
        } catch {
          reject(new Error("Cloudinary returned an invalid upload response."));
          return;
        }
        if (
          request.status < 200 ||
          request.status >= 300 ||
          typeof response !== "object" ||
          response === null ||
          !("secure_url" in response) ||
          typeof response.secure_url !== "string" ||
          !("public_id" in response) ||
          typeof response.public_id !== "string"
        ) {
          reject(
            new Error(
              typeof response === "object" &&
                response !== null &&
                "error" in response &&
                typeof response.error === "object" &&
                response.error !== null &&
                "message" in response.error &&
                typeof response.error.message === "string"
                ? response.error.message
                : "Cloudinary rejected the video upload."
            )
          );
          return;
        }
        resolve({ url: response.secure_url, publicId: response.public_id });
      };
      request.send(data);
    });
  }

  async function handleVideoSelection(file: File | undefined) {
    if (!file) return;
    setError("");
    setNotice("");

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (
      !AD_VIDEO_FORMATS.some((format) => format === extension) ||
      !["video/mp4", "video/webm"].includes(file.type)
    ) {
      setError("Choose an MP4 or WebM video.");
      return;
    }
    if (file.size > AD_VIDEO_MAX_BYTES) {
      setError("Video must be 30 MB or smaller.");
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setPreviewUrl(URL.createObjectURL(file));
    setVideoAsset(null);
    try {
      const signatureResponse = await fetch(
        "/api/admin/ads/upload-signature",
        { method: "POST" }
      );
      if (!signatureResponse.ok) {
        throw new Error(
          await getResponseMessage(
            signatureResponse,
            "Could not prepare the video upload."
          )
        );
      }
      const signatureData: unknown = await signatureResponse.json();
      if (!isUploadSignature(signatureData)) {
        throw new Error("The upload signature response was invalid.");
      }

      const uploaded = await uploadToCloudinary(file, signatureData);
      const verificationResponse = await fetch(
        "/api/admin/ads/verify-upload",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(uploaded),
        }
      );
      if (!verificationResponse.ok) {
        throw new Error(
          await getResponseMessage(
            verificationResponse,
            "The uploaded video could not be verified."
          )
        );
      }
      const verified: unknown = await verificationResponse.json();
      if (!isVideoAsset(verified)) {
        throw new Error("The verified video response was invalid.");
      }
      setVideoAsset(verified);
      setPreviewUrl(verified.url);
      setNotice("Video uploaded and verified.");
    } catch (uploadFailure) {
      setError(getErrorMessage(uploadFailure, "Video upload failed."));
    } finally {
      setUploading(false);
    }
  }

  async function saveAd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!productId) {
      setError("Choose a product for this ad.");
      return;
    }
    if (!videoAsset) {
      setError("Upload and verify a video before saving.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        productId,
        videoUrl: videoAsset.url,
        videoPublicId: videoAsset.publicId,
        ...(editingAdId ? {} : { isActive: true }),
      };
      const response = await fetch(
        editingAdId ? `/api/admin/ads/${editingAdId}` : "/api/admin/ads",
        {
          method: editingAdId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!response.ok) {
        const message = await getResponseMessage(
          response,
          "Could not save this ad."
        );
        if (message.startsWith("Ad was updated,")) {
          await loadManagerData();
        }
        throw new Error(message);
      }
      resetForm();
      setNotice(editingAdId ? "Ad updated." : "Ad created.");
      await loadManagerData();
    } catch (saveFailure) {
      setError(getErrorMessage(saveFailure, "Could not save this ad."));
    } finally {
      setSaving(false);
    }
  }

  async function updateAd(
    adId: string,
    patch: { isActive?: boolean; orderedIds?: string[] }
  ) {
    setError("");
    setNotice("");
    setBusyAdId(adId);
    try {
      const isReordering = patch.orderedIds !== undefined;
      const response = await fetch(
        isReordering ? "/api/admin/ads" : `/api/admin/ads/${adId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isReordering
              ? { orderedIds: patch.orderedIds }
              : { isActive: patch.isActive }
          ),
        }
      );
      if (!response.ok) {
        throw new Error(
          await getResponseMessage(response, "Could not update this ad.")
        );
      }
      await loadManagerData();
    } catch (updateFailure) {
      setError(getErrorMessage(updateFailure, "Could not update this ad."));
    } finally {
      setBusyAdId(null);
    }
  }

  async function moveAd(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= ads.length) return;
    const reordered = [...ads];
    [reordered[index], reordered[nextIndex]] = [
      reordered[nextIndex],
      reordered[index],
    ];
    await updateAd(ads[index]._id, {
      orderedIds: reordered.map((ad) => ad._id),
    });
  }

  async function deleteAd(ad: AdRecord) {
    if (!window.confirm(`Delete "${ad.title}" and its Cloudinary video?`)) {
      return;
    }
    setError("");
    setNotice("");
    setBusyAdId(ad._id);
    try {
      const response = await fetch(`/api/admin/ads/${ad._id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const message = await getResponseMessage(
          response,
          "Could not delete this ad."
        );
        if (message.startsWith("Ad was deleted,")) {
          await loadManagerData();
        }
        throw new Error(message);
      }
      setNotice("Ad and video deleted.");
      await loadManagerData();
      if (editingAdId === ad._id) resetForm();
    } catch (deleteFailure) {
      setError(getErrorMessage(deleteFailure, "Could not delete this ad."));
    } finally {
      setBusyAdId(null);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">
            Storefront content
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-950">
            Video ads
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Upload short product videos and control which ads appear in the
            storefront slider.
          </p>
        </div>
        <span className="rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm ring-1 ring-slate-200">
          {ads.length} {ads.length === 1 ? "ad" : "ads"}
        </span>
      </header>

      {notice && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </p>
      )}
      {loadError && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {loadError}
        </p>
      )}

      <section className="mb-9 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              {editingAdId ? "Edit video ad" : "Add a video ad"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              MP4 or WebM, up to 30 MB. Uploads go directly to Cloudinary.
            </p>
          </div>
          {editingAdId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Cancel editing"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <form onSubmit={saveAd} className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              Ad title
              <input
                required
                maxLength={120}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-950 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                placeholder="Collection highlight"
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Product
              <select
                required
                value={productId}
                onChange={(event) => setProductId(event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-950 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">Choose a product</option>
                {products.map((product) => (
                  <option key={product._id} value={product._id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-4 text-sm font-medium text-slate-700 transition hover:border-indigo-400 hover:bg-indigo-50">
              <Upload className="h-4 w-4" aria-hidden="true" />
              {uploading ? "Uploading video..." : "Choose MP4 or WebM"}
              <input
                type="file"
                accept="video/mp4,video/webm,.mp4,.webm"
                disabled={uploading || saving}
                onChange={(event) => {
                  void handleVideoSelection(event.target.files?.[0]);
                  event.currentTarget.value = "";
                }}
                className="sr-only"
              />
            </label>

            {uploading && (
              <div aria-live="polite">
                <div className="mb-1 flex justify-between text-xs text-slate-600">
                  <span>Uploading and verifying</span>
                  <span>{uploadProgress}%</span>
                </div>
                <progress
                  className="h-2 w-full accent-indigo-600"
                  max={100}
                  value={uploadProgress}
                  aria-label="Video upload progress"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={saving || uploading || loading}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {editingAdId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {saving
                ? "Saving..."
                : editingAdId
                  ? "Save changes"
                  : "Create ad"}
            </button>
          </div>

          <div className="flex min-h-52 items-center justify-center overflow-hidden rounded-xl bg-slate-950">
            {previewUrl ? (
              <video
                key={previewUrl}
                src={previewUrl}
                poster={videoAsset?.posterUrl}
                controls
                playsInline
                preload="metadata"
                className="max-h-[26rem] w-full object-contain"
              />
            ) : (
              <div className="px-6 text-center text-sm text-slate-300">
                Video preview appears here after selecting a file.
              </div>
            )}
          </div>
        </form>
      </section>

      <section aria-labelledby="ads-list-heading">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="ads-list-heading" className="text-xl font-semibold text-slate-950">
            Manage ads
          </h2>
          <button
            type="button"
            onClick={() => void loadManagerData()}
            disabled={loading}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <p className="rounded-xl bg-white p-8 text-center text-sm text-slate-500">
            Loading ads...
          </p>
        ) : ads.length === 0 ? (
          <p className="rounded-xl bg-white p-8 text-center text-sm text-slate-500 ring-1 ring-slate-200">
            No ads yet. Upload a video to add the first one.
          </p>
        ) : (
          <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {ads.map((ad, index) => (
              <li
                key={ad._id}
                className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200"
              >
                <div className="relative aspect-video bg-slate-950">
                  <video
                    src={ad.videoUrl}
                    poster={ad.posterUrl}
                    controls
                    playsInline
                    preload="none"
                    className="h-full w-full object-contain"
                  />
                  <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      ad.isActive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {ad.isActive ? "Visible" : "Hidden"}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="truncate font-semibold text-slate-950">
                    {ad.title}
                  </h3>
                  <p className="mt-1 truncate text-sm text-slate-500">
                    {ad.productId?.name ?? "Product unavailable"}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void updateAd(ad._id, { isActive: !ad.isActive })
                      }
                      disabled={busyAdId === ad._id}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      {ad.isActive ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                      {ad.isActive ? "Hide" : "Show"}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditing(ad)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteAd(ad)}
                      disabled={busyAdId === ad._id}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Delete
                    </button>
                    <div className="ml-auto flex gap-1">
                      <button
                        type="button"
                        onClick={() => void moveAd(index, -1)}
                        disabled={index === 0 || busyAdId === ad._id}
                        aria-label={`Move ${ad.title} earlier`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void moveAd(index, 1)}
                        disabled={index === ads.length - 1 || busyAdId === ad._id}
                        aria-label={`Move ${ad.title} later`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
