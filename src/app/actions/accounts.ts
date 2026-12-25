"use server";

import bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";
import { refresh } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/dal";
import type { RoleName } from "@/lib/roles";

export type AccountState = { error?: string; created?: { email: string; password: string } } | undefined;
export type ResetState = { password?: string } | undefined;
export type RoleUpdateState = { error?: string; ok?: boolean } | undefined;

/** Mật khẩu tạm 10 ký tự, bỏ các ký tự dễ nhầm (0/O, 1/l/I) */
function tempPassword() {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const all = letters + digits;
  let p = letters[randomInt(letters.length)] + digits[randomInt(digits.length)];
  while (p.length < 10) p += all[randomInt(all.length)];
  return p;
}

const ALLOWED_ROLES: RoleName[] = ["ADMIN", "LCD", "STUDENT"];

/** Đoàn trường tạo tài khoản mới (Quản trị, Liên chi Đoàn hoặc Sinh viên) */
export async function createStaffAccount(_prev: AccountState, formData: FormData): Promise<AccountState> {
  await requireRole("ADMIN");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").replace(/\s+/g, " ").trim();
  const faculty = String(formData.get("faculty") ?? "").trim();
  const roleRaw = String(formData.get("role") ?? "LCD").trim() as RoleName;
  const role: RoleName = ALLOWED_ROLES.includes(roleRaw) ? roleRaw : "LCD";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Email không hợp lệ." };
  if (name.length < 3) return { error: "Vui lòng nhập tên hiển thị." };
  if (role === "LCD" && !faculty) return { error: "Tài khoản Liên chi Đoàn cần chọn khoa quản lý." };
  if (await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } })) {
    return { error: "Email này đã có tài khoản." };
  }

  const password = tempPassword();
  await prisma.user.create({
    data: {
      email,
      name,
      faculty: faculty || null,
      role,
      password: await bcrypt.hash(password, 10),
      mustChangePassword: true,
    },
  });
  refresh();
  return { created: { email, password } };
}

/** Gán loại tài khoản (ADMIN | LCD | STUDENT) và khoa (nếu cần) cho bất kỳ tài khoản nào */
export async function updateUserRole(
  userId: string,
  _prev: RoleUpdateState,
  formData: FormData
): Promise<RoleUpdateState> {
  const me = await requireRole("ADMIN");
  const roleRaw = String(formData.get("role") ?? "").trim() as RoleName;
  const faculty = String(formData.get("faculty") ?? "").trim();

  if (!ALLOWED_ROLES.includes(roleRaw)) {
    return { error: "Loại tài khoản không hợp lệ." };
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!target) return { error: "Không tìm thấy tài khoản." };

  if (target.id === me.id && roleRaw !== "ADMIN") {
    return { error: "Không thể tự hạ quyền Quản trị của chính mình." };
  }

  if (target.role === "ADMIN" && roleRaw !== "ADMIN") {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN", locked: false } });
    if (adminCount <= 1) {
      return { error: "Không thể hạ quyền tài khoản Quản trị cuối cùng của hệ thống." };
    }
  }

  if (roleRaw === "LCD" && !faculty) {
    return { error: "Khi gán vai trò Liên chi Đoàn, vui lòng chọn hoặc nhập Khoa." };
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      role: roleRaw,
      ...(faculty ? { faculty } : {}),
    },
  });
  refresh();
  return { ok: true };
}

export async function resetStaffPassword(userId: string): Promise<ResetState> {
  await requireRole("ADMIN");
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (!u) return undefined;
  const password = tempPassword();
  await prisma.user.update({
    where: { id: userId },
    data: { password: await bcrypt.hash(password, 10), mustChangePassword: true },
  });
  refresh();
  return { password };
}

export async function deleteStaffAccount(userId: string) {
  const me = await requireRole("ADMIN");
  if (userId === me.id) return;
  const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!target) return;
  if (target.role === "ADMIN") {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN", locked: false } });
    if (adminCount <= 1) return;
  }
  await prisma.user.delete({ where: { id: userId } });
  refresh();
}

export async function resolvePasswordReset(requestId: string) {
  await requireRole("ADMIN");
  await prisma.passwordResetRequest.update({
    where: { id: requestId },
    data: { status: "DONE", resolvedAt: new Date() },
  });
  refresh();
}
