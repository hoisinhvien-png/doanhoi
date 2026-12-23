"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { FormError, FormField } from "@/components/form-field";

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);

  if (state?.ok) {
    return (
      <div className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <p className="font-semibold">Đã gửi yêu cầu cấp lại mật khẩu!</p>
        <p>
          Văn phòng Đoàn – Hội đã nhận được yêu cầu và sẽ đặt lại mật khẩu rồi liên hệ lại với bạn
          qua thông tin bạn đã cung cấp.
        </p>
        <Link href="/dang-nhap" className="font-semibold text-[#0072bc] hover:underline">
          ← Quay lại đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <FormField
        id="identifier"
        label="Mã sinh viên, tên tài khoản hoặc email *"
        placeholder="VD: 11231302025, DIEUTH2025_NN hoặc ten@htu.edu.vn"
        required
      />
      <FormField
        id="contact"
        label="Số điện thoại hoặc email liên hệ *"
        placeholder="VD: 0912345678 hoặc email cá nhân"
        required
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="note" className="text-sm font-medium">
          Ghi chú thêm (tùy chọn)
        </label>
        <textarea
          id="note"
          name="note"
          rows={2}
          placeholder="VD: Em quên mật khẩu sau khi đổi, nhờ thầy cô cấp lại giúp."
          className="rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
      <FormError message={state?.error} />
      <Button type="submit" className="h-10 bg-[#0072bc] text-base text-white hover:bg-[#005a96]" disabled={pending}>
        {pending ? "Đang gửi yêu cầu…" : "Gửi yêu cầu cấp lại mật khẩu"}
      </Button>
      <div className="text-center text-sm">
        <Link href="/dang-nhap" className="text-[#0072bc] hover:underline">
          ← Quay lại trang đăng nhập
        </Link>
      </div>
    </form>
  );
}
