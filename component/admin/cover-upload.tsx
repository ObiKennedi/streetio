"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { getCoverUploadSignature } from "@/app/admin/actions";
import { cloudinaryImage } from "@/lib/format";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

type Props = {
  defaultUrl: string | null;
  defaultPublicId: string | null;
  defaultAlt: string | null;
  errors?: { coverImage?: string; coverAlt?: string };
};

/**
 * Uploads straight from the browser to Cloudinary with a signature from the
 * server, then hands the URL + public_id to the article form as hidden fields.
 */
export default function CoverUpload({ defaultUrl, defaultPublicId, defaultAlt, errors }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(defaultUrl ?? "");
  const [publicId, setPublicId] = useState(defaultPublicId ?? "");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setError(null);
    if (!TYPES.includes(file.type)) return setError("Use a JPG, PNG, WebP or AVIF image.");
    if (file.size > MAX_BYTES) return setError("Images must be 5 MB or smaller.");

    setProgress(0);
    try {
      const sig = await getCoverUploadSignature();
      const body = new FormData();
      body.append("file", file);
      body.append("api_key", sig.apiKey);
      body.append("timestamp", String(sig.timestamp));
      body.append("signature", sig.signature);
      body.append("folder", sig.folder);

      const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`);
        xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
        xhr.onload = () => {
          const json = JSON.parse(xhr.responseText || "{}");
          if (xhr.status >= 200 && xhr.status < 300) resolve(json);
          else reject(new Error(json?.error?.message ?? "Upload failed"));
        };
        xhr.onerror = () => reject(new Error("Network error. Check your connection."));
        xhr.send(body);
      });

      setUrl(result.secure_url);
      setPublicId(result.public_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Try again.");
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  }

  const uploading = progress !== null;

  return (
    <div className="cover-upload">
      <input type="hidden" name="coverImage" value={url} />
      <input type="hidden" name="coverPublicId" value={publicId} />

      <div className="cover-upload__frame">
        {url ? (
          <img src={cloudinaryImage(url, "f_auto,q_auto,w_640")} alt="" className="cover-upload__img" />
        ) : (
          <button
            type="button"
            className="cover-upload__empty"
            onClick={() => input.current?.click()}
            disabled={uploading}
          >
            {uploading ? <Loader2 aria-hidden="true" className="cover-upload__spin" /> : <ImagePlus aria-hidden="true" />}
            <span>{uploading ? `Uploading… ${progress}%` : "Upload cover image"}</span>
            <span className="cover-upload__hint">JPG, PNG, WebP or AVIF · up to 5 MB · 16:9 works best</span>
          </button>
        )}
        {uploading && url && (
          <div className="cover-upload__overlay" role="status">Uploading… {progress}%</div>
        )}
      </div>

      <input
        ref={input}
        type="file"
        accept={TYPES.join(",")}
        className="visually-hidden"
        aria-label="Choose cover image"
        onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
      />

      {url && (
        <div className="cover-upload__actions">
          <button type="button" className="btn btn--quiet" onClick={() => input.current?.click()} disabled={uploading}>
            Replace
          </button>
          <button
            type="button"
            className="btn btn--quiet"
            onClick={() => {
              setUrl("");
              setPublicId("");
            }}
            disabled={uploading}
          >
            <Trash2 aria-hidden="true" size={16} />
            Remove
          </button>
        </div>
      )}

      {(error || errors?.coverImage) && <p className="a-field__err" role="alert">{error ?? errors?.coverImage}</p>}

      {url && (
        <div className="a-field">
          <label htmlFor="coverAlt" className="a-field__label">Image description</label>
          <input
            id="coverAlt"
            name="coverAlt"
            defaultValue={defaultAlt ?? ""}
            maxLength={200}
            className="a-field__input"
            placeholder="e.g. A phone showing a fake bank alert"
            aria-invalid={!!errors?.coverAlt}
          />
          {errors?.coverAlt ? (
            <span className="a-field__err">{errors.coverAlt}</span>
          ) : (
            <span className="a-field__hint">Read aloud by screen readers.</span>
          )}
        </div>
      )}
    </div>
  );
}
