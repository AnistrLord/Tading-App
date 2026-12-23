export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const PHOTO_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const KYC_DOC_MIME_TYPES = new Set([...PHOTO_MIME_TYPES, "application/pdf"]);

export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";
export const KYC_DOC_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

export function normalizedFileType(file: File): string {
  const raw = (file.type || "").toLowerCase();
  if (raw === "image/jpg") return "image/jpeg";
  if (raw) return raw;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return MIME_BY_EXT[ext] ?? "";
}

export function validateImageFile(
  file: File,
  allowedTypes: Set<string>,
  label: string
): { mimeType: string } {
  const mimeType = normalizedFileType(file);
  const extra = allowedTypes.has("application/pdf") ? " or PDF" : "";
  if (!allowedTypes.has(mimeType)) {
    throw new Error(`${label} must be a JPG, PNG, or WebP image${extra}`);
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new Error(`${label} must be under 5MB`);
  }
  return { mimeType };
}
