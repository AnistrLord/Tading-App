import { validateImageFile } from "@/lib/image-file";

export async function saveSignupImage(
  file: File,
  allowedTypes: Set<string>,
  label: string
): Promise<{ buffer: Buffer; mimeType: string }> {
  const { mimeType } = validateImageFile(file, allowedTypes, label);
  const buffer = Buffer.from(await file.arrayBuffer());
  return { buffer, mimeType };
}
