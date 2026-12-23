import { PHOTO_MIME_TYPES, validateImageFile } from "@/lib/image-file";

export async function readPaymentScreenshot(
  file: File
): Promise<{ buffer: Buffer; mimeType: string }> {
  const { mimeType } = validateImageFile(file, PHOTO_MIME_TYPES, "Screenshot");
  const buffer = Buffer.from(await file.arrayBuffer());
  return { buffer, mimeType };
}
