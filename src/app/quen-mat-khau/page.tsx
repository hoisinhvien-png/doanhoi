import { AuthCard } from "@/components/auth-card";
import { ForgotForm } from "./forgot-form";

export default function QuenMatKhauPage() {
  return (
    <AuthCard
      title="Quên mật khẩu"
      subtitle="Gửi yêu cầu tới Văn phòng Đoàn – Hội để được kiểm tra và cấp lại mật khẩu."
    >
      <ForgotForm />
    </AuthCard>
  );
}
