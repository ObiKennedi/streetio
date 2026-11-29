import "server-only";
import crypto from "node:crypto";

/**
 * Minimal Cloudinary helpers (no SDK). The browser uploads files straight to
 * Cloudinary with a short-lived signature from the server, so files never pass
 * through our server and the API secret never reaches the browser.
 *
 * - Article covers: public ("upload" type) in streetio/covers
 * - Deposit receipts: PRIVATE ("private" type) in streetio/receipts/<userId>.
 *   They can only be opened with a signed, expiring link generated on the server.
 */

export const COVER_FOLDER = "streetio/covers";
export const RECEIPT_ROOT = "streetio/receipts";
export const RECEIPT_FORMATS = ["jpg", "jpeg", "png", "webp", "pdf"] as const;

function config() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) throw new Error("Cloudinary env vars are not set");
  return { cloudName, apiKey, apiSecret };
}

/**
 * Cloudinary signature: SHA-1 of the alphabetically sorted params joined with
 * "&", with the API secret appended. file, api_key, cloud_name and
 * resource_type are never signed.
 */
export function sign(params: Record<string, string | number>, secret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return crypto.createHash("sha1").update(toSign + secret).digest("hex");
}

const now = () => Math.round(Date.now() / 1000);

// ---- Covers (public) ------------------------------------------------------------

/** Everything the browser needs for one signed cover upload (valid ~1 hour). */
export function createUploadSignature() {
  const { cloudName, apiKey, apiSecret } = config();
  const timestamp = now();
  const params = { folder: COVER_FOLDER, timestamp };
  return { cloudName, apiKey, timestamp, folder: COVER_FOLDER, signature: sign(params, apiSecret) };
}

/** True only for images we uploaded to our own cover folder. */
export function isOurCover(url: string, publicId: string) {
  const { cloudName } = config();
  return (
    url.startsWith(`https://res.cloudinary.com/${cloudName}/image/upload/`) &&
    publicId.startsWith(`${COVER_FOLDER}/`) &&
    url.includes(publicId)
  );
}

// ---- Receipts (private) --------------------------------------------------------

export const receiptFolder = (userId: string) => `${RECEIPT_ROOT}/${userId}`;

/** Signed upload for one deposit receipt. The folder is tied to the user. */
export function createReceiptUploadSignature(userId: string) {
  const { cloudName, apiKey, apiSecret } = config();
  const timestamp = now();
  const folder = receiptFolder(userId);
  const params = { folder, timestamp, type: "private" };
  return { cloudName, apiKey, timestamp, folder, type: "private" as const, signature: sign(params, apiSecret) };
}

/** The receipt must sit in this user's own folder and be an allowed format. */
export function isOurReceipt(publicId: string, format: string, userId: string) {
  return (
    publicId.startsWith(`${receiptFolder(userId)}/`) &&
    !publicId.includes("..") &&
    (RECEIPT_FORMATS as readonly string[]).includes(format.toLowerCase())
  );
}

/**
 * Time-limited link to view a private receipt (default 15 minutes).
 * Only call this on admin pages.
 */
export function receiptUrl(publicId: string, format: string, ttlSeconds = 15 * 60) {
  const { cloudName, apiKey, apiSecret } = config();
  const timestamp = now();
  const params = {
    public_id: publicId,
    format,
    type: "private",
    timestamp,
    expires_at: timestamp + ttlSeconds,
  };
  const query = new URLSearchParams({
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    api_key: apiKey,
    signature: sign(params, apiSecret),
  });
  return `https://api.cloudinary.com/v1_1/${cloudName}/image/download?${query.toString()}`;
}

// ---- Deleting ---------------------------------------------------------------------

/** Best-effort delete (e.g. when a cover is replaced). Never throws. */
export async function destroyImage(publicId: string, type: "upload" | "private" = "upload") {
  try {
    const { cloudName, apiKey, apiSecret } = config();
    const timestamp = now();
    const params: Record<string, string | number> = { public_id: publicId, timestamp, type };
    const body = new URLSearchParams({
      ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
      api_key: apiKey,
      signature: sign(params, apiSecret),
    });
    await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, { method: "POST", body });
  } catch (err) {
    console.error("Cloudinary destroy failed", publicId, err);
  }
}
