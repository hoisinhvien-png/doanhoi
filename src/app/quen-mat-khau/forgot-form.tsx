"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { requestPasswordReset } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { FormError, FormField } from "@/components/form-field";

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);
  const [countdown, setCountdown] = useState(5);
  const [resultStatus, setResultStatus] = useState<"waiting" | "reset_done" | "manual_pending">("waiting");

  useEffect(() => {
    if (!state?.ok || !state.requestId) return;
    setCountdown(5);
    setResultStatus("waiting");

    const interval = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    const timer = setTimeout(async () => {
      clearInterval(interval);
      try {
        const res = await fetch("/api/auth/auto-reset", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId: state.requestId }),
        });
        const data = await res.json();
        if (res.ok && data.reset) {
          setResultStatus("reset_done");
        } else {
          setResultStatus("manual_pending");
        }
      } catch {
        setResultStatus("manual_pending");
      }
    }, 5000);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [state?.ok, state?.requestId]);

  if (state?.ok) {
    return (
      <div className="flex flex-col gap-4 rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-sm text-slate-800">
        {resultStatus === "waiting" && (
          <>
            <p className="font-semibold text-[#00487a]">Đã tiếp nhận yêu cầu cấp lại mật khẩu!</p>
            <p>
              Admin / Hệ thống sẽ kiểm tra lại thông tin và đặt lại mật khẩu là{" "}
              <b>ngày sinh của bạn dạng (ddmmyyyy)</b>. Vui lòng chờ thông báo kết quả sau{" "}
              <b className="text-[#0072bc]">{countdown}s</b>…
            </p>
          </>
        )}

        {resultStatus === "reset_done" && (
          <div className="space-y-3 text-emerald-900">
            <p className="font-bold">✓ Xác minh thành công! Mật khẩu đã được đặt lại.</p>
            <p>
              Mật khẩu mới của bạn là <b>ngày sinh dạng ddmmyyyy</b> (VD: sinh ngày 04/01/2005 thì nhập{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono">04012005</code>). Vui lòng đăng nhập và
              đổi mật khẩu mới ngay.
            </p>
            <Link
              href="/dang-nhap"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-[#0072bc] px-4 font-semibold text-white hover:bg-[#005a96]"
            >
              Đăng nhập ngay →
            </Link>
          </div>
        )}

        {resultStatus === "manual_pending" && (
          <div className="space-y-2 text-amber-900">
            <p className="font-bold">Yêu cầu đã được chuyển tới Quản trị (Admin)</p>
            <p>
              Thông tin Mã sinh viên và Ngày sinh chưa khớp tự động với dữ liệu hệ thống. Admin sẽ kiểm tra và cấp lại
              mật khẩu (dạng <b>ddmmyyyy</b>) rồi liên hệ qua Email/SĐT bạn đã cung cấp.
            </p>
            <Link href="/dang-nhap" className="font-semibold text-[#0072bc] hover:underline">
              ← Quay lại đăng nhập
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <FormField
        id="identifier"
        label="Mã sinh viên *"
        placeholder="VD: 11241303134"
        required
      />
      <FormField
        id="dob"
        label="Ngày sinh *"
        type="date"
        required
      />
      <FormField
        id="contact"
        label="Email hoặc số điện thoại *"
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
          placeholder="VD: Em quên mật khẩu sau khi đổi..."
          className="rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
      <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
        Khi xác minh đúng Mã sinh viên & Ngày sinh, Admin sẽ reset lại mật khẩu là{" "}
        <b>ngày sinh của bạn dạng (ddmmyyyy)</b> và thông báo sau 5 giây.
      </p>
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
