"use client";

import { useActionState, useState } from "react";
import {
  createStaffAccount,
  resetStaffPassword,
  updateUserRole,
  type AccountState,
  type ResetState,
  type RoleUpdateState,
} from "@/app/actions/accounts";
import { Button } from "@/components/ui/button";
import { FormError, FormField } from "@/components/form-field";
import type { RoleName } from "@/lib/roles";

function OneTimePassword({ email, password }: { email?: string; password: string }) {
  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-100">
      <p>
        Mật khẩu tạm{email ? ` của ${email}` : ""}:{" "}
        <code className="rounded bg-white px-1.5 py-0.5 font-mono text-base dark:bg-black/40">{password}</code>
      </p>
      <p className="mt-1 text-xs">Chỉ hiện một lần. Gửi cho người dùng qua kênh riêng; lần đăng nhập đầu sẽ bắt đổi mật khẩu.</p>
    </div>
  );
}

const selectClass =
  "h-10 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export function CreateStaffForm({ faculties }: { faculties: string[] }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(createStaffAccount, undefined);
  const [role, setRole] = useState<RoleName>("LCD");

  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="grid gap-3 sm:grid-cols-2 sm:items-end lg:grid-cols-4">
        <FormField id="email" label="Email đăng nhập *" type="email" placeholder="ten@htu.edu.vn" required />
        <FormField id="name" label="Tên hiển thị *" placeholder="Nguyễn Văn A" required />
        <div className="flex flex-col gap-2">
          <label htmlFor="create-role" className="text-sm font-medium">Loại tài khoản *</label>
          <select
            id="create-role"
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value as RoleName)}
            className={selectClass}
          >
            <option value="LCD">Liên chi Đoàn</option>
            <option value="ADMIN">Quản trị (Đoàn trường)</option>
            <option value="STUDENT">Sinh viên</option>
          </select>
        </div>
        <FormField
          id="faculty"
          label={role === "LCD" ? "Khoa quản lý *" : "Khoa (tùy chọn)"}
          list="faculty-list-acc"
          placeholder="Chọn hoặc gõ tên khoa"
          required={role === "LCD"}
        />
        <datalist id="faculty-list-acc">
          {faculties.map((f) => <option key={f} value={f} />)}
        </datalist>
        <Button type="submit" className="h-10 lg:col-span-4 lg:w-fit" disabled={pending}>
          {pending ? "Đang tạo…" : "Tạo tài khoản"}
        </Button>
      </form>
      <FormError message={state?.error} />
      {state?.created && <OneTimePassword email={state.created.email} password={state.created.password} />}
    </div>
  );
}

export function AssignRoleForm({
  userId,
  currentRole,
  currentFaculty,
  faculties,
  isSelf,
}: {
  userId: string;
  currentRole: RoleName;
  currentFaculty: string | null;
  faculties: string[];
  isSelf: boolean;
}) {
  const [state, action, pending] = useActionState<RoleUpdateState, FormData>(
    updateUserRole.bind(null, userId),
    undefined
  );
  const [role, setRole] = useState<RoleName>(currentRole);

  return (
    <div className="flex flex-col gap-1.5">
      <form action={action} className="flex flex-wrap items-center gap-2">
        <select
          name="role"
          value={role}
          onChange={(e) => setRole(e.target.value as RoleName)}
          disabled={isSelf}
          className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring"
        >
          <option value="ADMIN">Quản trị</option>
          <option value="LCD">Liên chi Đoàn</option>
          <option value="STUDENT">Sinh viên</option>
        </select>
        {role === "LCD" && (
          <input
            name="faculty"
            defaultValue={currentFaculty ?? ""}
            list="faculty-list-acc"
            placeholder="Tên khoa..."
            className="h-8 w-40 rounded-lg border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring"
            required
          />
        )}
        <Button type="submit" variant="secondary" size="sm" disabled={pending || isSelf}>
          {pending ? "Đang lưu…" : "Gán quyền"}
        </Button>
      </form>
      {state?.error && <p className="text-xs text-destructive">{state.error}</p>}
      {state?.ok && <p className="text-xs text-emerald-600">Đã cập nhật loại tài khoản.</p>}
    </div>
  );
}

export function ResetStaffButton({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState<ResetState>(resetStaffPassword.bind(null, userId), undefined);
  return (
    <div className="flex flex-col items-start gap-2">
      <form action={action}>
        <Button type="submit" variant="outline" size="sm" disabled={pending}>Cấp mật khẩu mới</Button>
      </form>
      {state?.password && <OneTimePassword password={state.password} />}
    </div>
  );
}
