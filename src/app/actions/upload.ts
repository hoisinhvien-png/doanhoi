"use server";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/dal";

export type UploadResult = { url?: string; error?: string };

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

/** Tải một ảnh từ máy lưu trực tiếp vào PostgreSQL (UploadedImage), trả về URL /api/images/[id]. Chỉ Đoàn trường. */
export async function uploadImage(formData: FormData): Promise<UploadResult> {
  await requireRole("ADMIN");

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Chưa chọn ảnh." };
  if (!ALLOWED_MIME.has(file.type.toLowerCase())) {
    return { error: "Chỉ nhận tệp ảnh (jpg, png, webp, gif)." };
  }
  if (file.size > 4 * 1024 * 1024) return { error: "Ảnh tối đa 4MB. Vui lòng chọn ảnh nhỏ hơn." };

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const saved = await prisma.uploadedImage.create({
      data: {
        filename: file.name.slice(0, 200) || "image.png",
        mimeType: file.type.toLowerCase(),
        data: bytes,
        size: file.size,
      },
      select: { id: true },
    });
    return { url: `/api/images/${saved.id}` };
  } catch (err) {
    console.error("uploadImage DB error:", err);
    return { error: "Tải ảnh lên thất bại. Thử lại giúp em." };
  }
}
