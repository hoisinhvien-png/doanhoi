import bcrypt from "bcryptjs";
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

function formatDdMmYyyy(d: Date): string {
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = String(d.getUTCFullYear());
  return `${dd}${mm}${yyyy}`;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const requestId = String(body.requestId ?? "").trim();
  if (!requestId) {
    return NextResponse.json({ ok: false, error: "Thiếu mã yêu cầu." }, { status: 400 });
  }

  const resetReq = await prisma.passwordResetRequest.findUnique({
    where: { id: requestId },
  });
  if (!resetReq) {
    return NextResponse.json({ ok: false, error: "Không tìm thấy yêu cầu." }, { status: 404 });
  }

  if (resetReq.status === "DONE") {
    return NextResponse.json({ ok: true, reset: true });
  }

  if (!resetReq.dob) {
    return NextResponse.json({ ok: true, reset: false });
  }

  const student = await prisma.user.findFirst({
    where: {
      role: "STUDENT",
      studentId: { equals: resetReq.identifier, mode: "insensitive" },
    },
    select: { id: true, dob: true, locked: true },
  });

  if (!student || student.locked || !student.dob) {
    return NextResponse.json({ ok: true, reset: false });
  }

  const reqDobStr = resetReq.dob.toISOString().slice(0, 10);
  const stuDobStr = student.dob.toISOString().slice(0, 10);

  if (reqDobStr !== stuDobStr) {
    return NextResponse.json({ ok: true, reset: false });
  }

  const newRawPass = formatDdMmYyyy(student.dob);
  const passwordHash = await bcrypt.hash(newRawPass, 10);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: student.id },
      data: { password: passwordHash, mustChangePassword: true },
    }),
    prisma.passwordResetRequest.update({
      where: { id: resetReq.id },
      data: {
        status: "DONE",
        resolvedAt: new Date(),
        note: resetReq.note
          ? `${resetReq.note} | Tự động đặt lại về ddmmyyyy`
          : "Tự động đặt lại mật khẩu về ddmmyyyy",
      },
    }),
  ]);

  return NextResponse.json({ ok: true, reset: true });
}
