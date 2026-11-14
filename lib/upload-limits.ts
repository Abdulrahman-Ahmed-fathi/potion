// Dependency-free: shared by the upload route and the admin upload UI.
//
// Serverless hosts cap the request body (Vercel: ~4.5 MB), and a base64/multipart
// upload is slightly bigger than the file itself. 4 MB keeps every accepted file
// safely under that cap, so users get OUR clear message instead of a platform 413.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "4MB";
export const UPLOAD_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

/** Returns an error message, or null when the file is acceptable. */
export function validateUploadFile(file: File): string | null {
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_UPLOAD_BYTES) {
    return `Image is too large (${(file.size / 1024 / 1024).toFixed(1)}MB). The maximum is ${MAX_UPLOAD_LABEL}.`;
  }
  return null;
}
