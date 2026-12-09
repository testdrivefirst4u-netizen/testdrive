// Validates a base64 image sent as JSON ({ file: "data:image/...;base64,...", fileName }) before it
// is handed to ImageKit. Without this, `file` could be any size, any type, or a remote URL that
// ImageKit would fetch on our behalf.
const MAX_BYTES = 10 * 1024 * 1024;
const DATA_URL = /^data:image\/(jpeg|jpg|png|webp|heic|heif);base64,([A-Za-z0-9+/=\s]+)$/;

export function validateImageUpload(file: unknown, fileName: unknown):
  | { ok: true; file: string; fileName: string }
  | { ok: false; error: string; status: number } {
  if (typeof file !== "string" || typeof fileName !== "string" || !file || !fileName) {
    return { ok: false, error: "file and fileName are required", status: 400 };
  }
  const m = DATA_URL.exec(file);
  if (!m) return { ok: false, error: "Upload a JPEG, PNG, WebP or HEIC image", status: 415 };

  const bytes = Math.floor((m[2].replace(/\s/g, "").length * 3) / 4);
  if (bytes > MAX_BYTES) return { ok: false, error: "Image too large (max 10 MB)", status: 413 };

  const ext = m[1] === "jpg" ? "jpeg" : m[1];
  const base = fileName.replace(/\.[^.]*$/, "").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60) || "photo";
  return { ok: true, file, fileName: `${base}.${ext}` };
}
