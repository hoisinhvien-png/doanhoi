import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/dal";
import { getFaculties } from "@/lib/queries";
import { ROLE_LABEL, type RoleName } from "@/lib/roles";
import { deleteStaffAccount, resolvePasswordReset } from "@/app/actions/accounts";
import { formatDate, formatDateTime } from "@/lib/format";
import { ConfirmButton } from "@/components/confirm-button";
import { AssignRoleForm, CreateStaffForm, ResetStaffButton } from "./account-forms";

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; vaiTro?: string }>;
}) {
  const me = await requireRole("ADMIN");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const roleFilter = (["ADMIN", "LCD", "STUDENT"].includes(sp.vaiTro ?? "")
    ? sp.vaiTro
    : "") as RoleName | "";

  // Mặc định hiển thị Quản trị + Liên chi Đoàn; nếu có từ khoá tìm kiếm hoặc chọn lọc Sinh viên thì tìm trên toàn hệ thống (tối đa 50 dòng)
  const where = q
    ? {
        ...(roleFilter ? { role: roleFilter } : {}),
        OR: [
          { email: { contains: q, mode: "insensitive" as const } },
          { studentId: { contains: q, mode: "insensitive" as const } },
          { username: { contains: q, mode: "insensitive" as const } },
          { name: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : roleFilter
      ? { role: roleFilter }
      : { role: { in: ["ADMIN" as const, "LCD" as const] } };

  const [faculties, accounts, resetRequests] = await Promise.all([
    getFaculties(),
    prisma.user.findMany({
      where,
      orderBy: [{ role: "asc" }, { faculty: "asc" }, { name: "asc" }],
      take: 60,
      select: {
        id: true,
        email: true,
        studentId: true,
        username: true,
        name: true,
        role: true,
        faculty: true,
        mustChangePassword: true,
        _count: { select: { approvals: true } },
      },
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
        <h1 className="text-2xl font-bold">Quản lý Tài khoản & Phân quyền</h1>
        <p className="text-muted-foreground">
          Gán loại tài khoản (Quản trị, Liên chi Đoàn, Sinh viên) cho bất kỳ tài khoản nào trong hệ thống.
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
                    Mã SV: {req.identifier}
                    {req.dob ? <span className="font-normal text-muted-foreground"> · Ngày sinh: {formatDate(req.dob)}</span> : null}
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">
            Danh sách tài khoản ({accounts.length})
          </h2>
          <form method="get" className="flex flex-wrap items-center gap-2">
            <input
              name="q"
              defaultValue={q}
              placeholder="Tìm tên, email hoặc mã SV..."
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring"
            />
            <select
              name="vaiTro"
              defaultValue={roleFilter}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none"
            >
              <option value="">Quản trị & LCĐ (mặc định)</option>
              <option value="ADMIN">Chỉ Quản trị</option>
              <option value="LCD">Chỉ Liên chi Đoàn</option>
              <option value="STUDENT">Sinh viên</option>
            </select>
            <button type="submit" className="h-9 rounded-lg bg-[#0072bc] px-3.5 text-sm font-medium text-white hover:bg-[#005a96]">
              Tìm / Lọc
            </button>
            {(q || roleFilter) && (
              <Link href="/quan-tri/tai-khoan" className="text-xs text-muted-foreground hover:underline">
                Xoá lọc
              </Link>
            )}
          </form>
        </div>

        {accounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Không tìm thấy tài khoản phù hợp.</p>
        ) : (
          <div className="grid gap-3">
            {accounts.map((a) => {
              const isSelf = a.id === me.id;
              const identifierText = a.email ?? a.studentId ?? a.username ?? "-";
              return (
                <div key={a.id} className="flex flex-col gap-3 rounded-xl border bg-background p-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1">
                    <p className="font-medium">
                      {a.name}{" "}
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
                        {ROLE_LABEL[a.role]}
                      </span>
                      {isSelf && <span className="ml-1.5 text-xs text-[#0072bc]">(Bạn)</span>}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {identifierText}
                      {a.faculty ? ` · Khoa ${a.faculty}` : ""}
                      {a._count.approvals > 0 ? ` · đã xác nhận ${a._count.approvals} lượt` : ""}
                      {a.mustChangePassword ? " · chưa đổi mật khẩu" : ""}
                    </p>
                    <div className="pt-1">
                      <AssignRoleForm
                        userId={a.id}
                        currentRole={a.role}
                        currentFaculty={a.faculty}
                        faculties={faculties}
                        isSelf={isSelf}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-start gap-2">
                    <ResetStaffButton userId={a.id} />
                    {!isSelf && (
                      <ConfirmButton
                        action={deleteStaffAccount.bind(null, a.id)}
                        message={`Xoá tài khoản ${identifierText}? Các lượt/phản hồi đã thực hiện vẫn được giữ.`}
                        variant="destructive"
                        size="sm"
                      >
                        Xoá
                      </ConfirmButton>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
