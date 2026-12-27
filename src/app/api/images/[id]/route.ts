import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const img = await prisma.uploadedImage.findUnique({
    where: { id },
    select: { data: true, mimeType: true, filename: true },
  });

  if (!img) {
    return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse(new Uint8Array(img.data), {
    status: 200,
    headers: {
      "Content-Type": img.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
