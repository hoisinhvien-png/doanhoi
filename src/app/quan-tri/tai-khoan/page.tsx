import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/dal";
import { getFaculties } from "@/lib/queries";
import { ROLE_LABEL } from "@/lib/roles";
import { deleteStaffAccount, resolvePasswordReset } from "@/app/actions/accounts";
import { formatDateTime } from "@/lib/format";
import { ConfirmButton } from "@/components/confirm-button";
import { CreateStaffForm, ResetStaffButton } from "./account-forms";

export default async function AccountsPage() {
  await requireRole("ADMIN");
  const [faculties, accounts, resetRequests] = await Promise.all([
    getFaculties(),
    prisma.user.findMany({
      where: { role: "LCD" },
      orderBy: [{ faculty: "asc" }, { email: "asc" }],
      select: { id: true, email: true, name: true, role: true, faculty: true, mustChangePassword: true, _count: { select: { approvals: true } } },
    }),
    prisma.passwordResetRequest.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Tài khoản Liên chi Đoàn</h1>
        <p className="text-muted-foreground">
          Tài khoản Liên chi Đoàn khoa: xem, xác nhận sinh viên và nhận ý kiến của khoa mình.
        </p>
      </div>

      {resetRequests.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <h2 className="mb-3 font-semibold text-amber-900">
            Yêu cầu cấp lại mật khẩu ({resetRequests.length})
          </h2>
          <div className="grid gap-2.5">
            {resetRequests.map((req) => (
              <div key={req.id} className="flex flex-col gap-2 rounded-lg border bg-background p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold">
                    Tài khoản: {req.identifier}
                    {req.contact ? <span className="font-normal text-muted-foreground"> · Liên hệ: {req.contact}</span> : null}
                  </p>
                  {req.note && <p className="text-xs text-muted-foreground">{req.note}</p>}
                  <p className="text-xs text-muted-foreground">Gửi lúc {formatDateTime(req.createdAt)}</p>
                </div>
                <ConfirmButton
                  action={resolvePasswordReset.bind(null, req.id)}
                  message={`Đánh dấu đã xử lý yêu cầu của "${req.identifier}"?`}
                  variant="outline"
                  size="sm"
                >
                  Đánh dấu đã xử lý
                </ConfirmButton>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-xl border bg-background p-4">
        <h2 className="mb-3 font-semibold">Tạo tài khoản mới</h2>
        <CreateStaffForm faculties={faculties} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Danh sách ({accounts.length})</h2>
        {accounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có tài khoản cán bộ nào.</p>
        ) : (
          <div className="grid gap-3">
            {accounts.map((a) => (
              <div key={a.id} className="flex flex-col gap-3 rounded-xl border bg-background p-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-medium">
                    {a.name} <span className="text-sm font-normal text-muted-foreground">· {ROLE_LABEL[a.role]}</span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {a.email}
                    {` · Khoa ${a.faculty ?? "(chưa gán)"} · đã xác nhận ${a._count.approvals} lượt`}
                    {a.mustChangePassword ? " · chưa đổi mật khẩu" : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  <ResetStaffButton userId={a.id} />
                  <ConfirmButton
                    action={deleteStaffAccount.bind(null, a.id)}
                    message={`Xoá tài khoản ${a.email}? Các lượt/phản hồi đã thực hiện vẫn được giữ.`}
                    variant="destructive"
                    size="sm"
                  >
                    Xoá
                  </ConfirmButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
