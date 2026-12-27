"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/session";
import { getCurrentUser } from "@/lib/dal";
import { ROLE_HOME } from "@/lib/roles";

export type FormState = { error?: string } | undefined;
export type ForgotState = { error?: string; ok?: boolean; requestId?: string } | undefined;

// Giới hạn thử sai mật khẩu đơn giản trong bộ nhớ (10 lần / 15 phút / tài khoản)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkLoginLimit(key: string): boolean {
  const now = Date.now();
  const rec = loginAttempts.get(key);
  if (!rec || rec.resetAt <= now) return true;
  return rec.count < 10;
}

function recordLoginFailure(key: string) {
  const now = Date.now();
  const rec = loginAttempts.get(key);
  if (!rec || rec.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    rec.count += 1;
  }
}

/** Đăng nhập bằng email, tên tài khoản (vd DIEUTH2025_NN) hoặc mã sinh viên + mật khẩu */
export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!identifier || !password) {
    return { error: "Vui lòng nhập tài khoản và mật khẩu." };
  }

  const limitKey = identifier.toLowerCase();
  if (!checkLoginLimit(limitKey)) {
    return { error: "Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút." };
  }

  const user = await prisma.user.findFirst({
    where: identifier.includes("@")
      ? { email: { equals: identifier, mode: "insensitive" } }
      : {
          OR: [
            { username: { equals: identifier, mode: "insensitive" } },
            { studentId: { equals: identifier, mode: "insensitive" } },
          ],
        },
  });

  // Báo lỗi chung, không tiết lộ tài khoản có tồn tại hay không
  if (!user || !(await bcrypt.compare(password, user.password))) {
    recordLoginFailure(limitKey);
    return { error: "Tài khoản hoặc mật khẩu không đúng." };
  }
  loginAttempts.delete(limitKey);
  if (user.locked) {
    return { error: "Tài khoản đang bị khoá. Vui lòng liên hệ Văn phòng Đoàn – Hội." };
  }

  await createSession({
    userId: user.id,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
  });
  redirect(user.mustChangePassword ? "/doi-mat-khau" : ROLE_HOME[user.role]);
}

/** Đổi mật khẩu (bắt buộc ở lần đăng nhập đầu) */
export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await getCurrentUser();
  if (!me) redirect("/dang-xuat");

  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const user = await prisma.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await bcrypt.compare(current, user.password))) {
    return { error: "Mật khẩu hiện tại không đúng." };
  }
  if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) {
    return { error: "Mật khẩu mới cần ít nhất 8 ký tự, có cả chữ và số." };
  }
  if (next !== confirm) {
    return { error: "Hai lần nhập mật khẩu mới không khớp." };
  }
  if (next === current) {
    return { error: "Mật khẩu mới phải khác mật khẩu cũ." };
  }

  await prisma.user.update({
    where: { id: me.id },
    data: { password: await bcrypt.hash(next, 10), mustChangePassword: false },
  });
  await createSession({ userId: me.id, role: me.role, mustChangePassword: false });
  redirect(ROLE_HOME[me.role]);
}

export async function requestPasswordReset(
  _prev: ForgotState,
  formData: FormData
): Promise<ForgotState> {
  const identifier = String(formData.get("identifier") ?? "").replace(/\s+/g, "").toUpperCase();
  const dobRaw = String(formData.get("dob") ?? "").trim();
  const contact = String(formData.get("contact") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();

  if (identifier.length < 2) {
    return { error: "Vui lòng nhập Mã sinh viên." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobRaw)) {
    return { error: "Vui lòng chọn Ngày sinh hợp lệ." };
  }
  const dob = new Date(`${dobRaw}T00:00:00Z`);
  if (isNaN(dob.getTime())) {
    return { error: "Ngày sinh không hợp lệ." };
  }
  if (contact.length < 4) {
    return { error: "Vui lòng nhập Email hoặc số điện thoại liên hệ." };
  }

  const limitKey = `reset:${identifier.toLowerCase()}`;
  if (!checkLoginLimit(limitKey)) {
    return { error: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút." };
  }
  recordLoginFailure(limitKey);

  const created = await prisma.passwordResetRequest.create({
    data: {
      identifier: identifier.slice(0, 120),
      dob,
      contact: contact.slice(0, 120),
      note: note ? note.slice(0, 500) : null,
      status: "PENDING",
    },
    select: { id: true },
  });

  return { ok: true, requestId: created.id };
}

export async function logout() {
  await deleteSession();
  redirect("/dang-nhap");
}
