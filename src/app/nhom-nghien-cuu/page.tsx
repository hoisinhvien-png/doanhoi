import { Mail, Sparkles, UserCheck, Users } from "lucide-react";
import { PublicShell } from "@/components/public-shell";

interface Member {
  name: string;
  role?: string;
  email: string;
}

interface ResearchGroup {
  id: string;
  badge: string;
  title: string;
  leadRoleLabel: string;
  accentColor: string;
  leader: Member;
  members: Member[];
}

const RESEARCH_GROUPS: ResearchGroup[] = [
  {
    id: "nhom-1",
    badge: "Nhóm 1",
    title: "Ứng dụng cảm biến vào chăn nuôi dê tại Hà Tĩnh",
    leadRoleLabel: "Trưởng nhóm nghiên cứu",
    accentColor: "#8a5a2b",
    leader: {
      name: "Nguyễn Quốc Dũng",
      role: "Phó Trưởng khoa",
      email: "dung.nguyenquoc@htu.edu.vn",
    },
    members: [
      { name: "Trần Ngọc Tuyến", email: "tuyen.tranngoc@htu.edu.vn" },
      { name: "Phan Thị Gấm", email: "gam.phanthi@htu.edu.vn" },
      { name: "Nguyễn Thị Việt", email: "viet.nguyenthi@htu.edu.vn" },
      { name: "Trần Thị Hương", email: "huong.tranthi@htu.edu.vn" },
    ],
  },
  {
    id: "nhom-2",
    badge: "Nhóm 2",
    title: "Xác định tác nhân gây bệnh chính trên bưởi Phúc Trạch và điều kiện làm bệnh phát triển",
    leadRoleLabel: "Chủ trì đề tài đề xuất",
    accentColor: "#4f8a2b",
    leader: {
      name: "Nguyễn Đức Sử",
      role: "Giảng viên",
      email: "su.nguyenduc@htu.edu.vn",
    },
    members: [
      { name: "Nguyễn Thị Duyên", email: "duyen.nguyenthi@htu.edu.vn" },
      { name: "Trần Công Mậu", email: "mautc@htu.edu.vn" },
      { name: "Bùi Thị Thu Hoài", email: "hoai.buithithu@htu.edu.vn" },
    ],
  },
  {
    id: "nhom-3",
    badge: "Nhóm 3",
    title: "Diễn biến chất lượng nước sông, hồ tại Hà Tĩnh theo mùa",
    leadRoleLabel: "Chủ trì đề tài đề xuất",
    accentColor: "#0b4f8a",
    leader: {
      name: "Võ Thị Diệu Hồng",
      role: "Giảng viên",
      email: "hong.vothidieu@htu.edu.vn",
    },
    members: [{ name: "Nguyễn Văn Ái", email: "ai.nguyenvan@htu.edu.vn" }],
  },
  {
    id: "nhom-4",
    badge: "Nhóm 4",
    title: "Nghiên cứu Vi nhựa và các chất gây rối loạn nội tiết - Nông nghiệp công nghệ cao",
    leadRoleLabel: "Chủ nhiệm đề tài",
    accentColor: "#6d28d9",
    leader: {
      name: "Nguyễn Nữ Mỹ Hà",
      role: "Chủ nhiệm",
      email: "ha.nguyennumy@htu.edu.vn",
    },
    members: [{ name: "Trần Viết Cương", email: "cuong.tranviet@htu.edu.vn" }],
  },
];

export default function ResearchGroupsPage() {
  return (
    <PublicShell>
      {/* Tiêu đề trang */}
      <div className="flex flex-col gap-1.5 border-b pb-4">
        <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#0072bc] dark:bg-sky-900/40 dark:text-sky-300">
          <Sparkles className="size-3.5" />
          Kết nối giảng viên, sinh viên
        </div>
        <h1 className="text-2xl font-extrabold text-[#00487a] sm:text-3xl dark:text-sky-100">
          Hỗ trợ chuyển đổi số và các nhóm nghiên cứu
        </h1>
        <p className="text-sm text-muted-foreground sm:text-[15px]">
          Danh sách giảng viên, chuyên viên hỗ trợ chuyển đổi số và các nhóm nghiên cứu tại Trường Đại học Hà Tĩnh.
        </p>
      </div>

      {/* Danh sách 3 nhóm nghiên cứu */}
      <div className="grid gap-6">
        {RESEARCH_GROUPS.map((group) => (
          <article
            key={group.id}
            className="overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-md"
            style={{ borderLeftWidth: "6px", borderLeftColor: group.accentColor }}
          >
            <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
              {/* Cột trái: Thông tin đề tài & Trưởng nhóm */}
              <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                <div className="space-y-2">
                  <span
                    className="inline-block rounded-full px-3 py-0.5 text-xs font-bold text-white"
                    style={{ backgroundColor: group.accentColor }}
                  >
                    {group.badge}
                  </span>
                  <h2 className="text-lg font-bold leading-snug text-foreground sm:text-xl">
                    {group.title}
                  </h2>
                </div>

                <div className="rounded-xl border bg-muted/40 p-4">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    <UserCheck className="size-3.5 text-[#0072bc]" />
                    {group.leadRoleLabel}
                  </div>
                  <p className="text-base font-bold text-foreground">{group.leader.name}</p>
                  {group.leader.role && (
                    <p className="text-xs text-muted-foreground">{group.leader.role}</p>
                  )}
                  <a
                    href={`mailto:${group.leader.email}`}
                    className="mt-2 inline-flex items-center gap-1.5 break-all text-sm font-medium text-[#0072bc] hover:underline dark:text-sky-300"
                  >
                    <Mail className="size-3.5 shrink-0" />
                    <span>{group.leader.email}</span>
                  </a>
                </div>
              </div>

              {/* Cột phải: Thành viên tham gia */}
              <div className="flex flex-col gap-3 border-t pt-4 lg:col-span-7 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <Users className="size-3.5 text-[#0072bc]" />
                  Thành viên nhóm ({group.members.length})
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {group.members.map((m) => (
                    <div
                      key={m.email}
                      className="flex flex-col justify-between rounded-xl border bg-background p-3.5 transition-colors hover:border-[#0072bc]/40"
                    >
                      <p className="font-semibold text-foreground">{m.name}</p>
                      <a
                        href={`mailto:${m.email}`}
                        className="mt-1 inline-flex items-center gap-1.5 break-all text-xs font-medium text-[#0072bc] hover:underline dark:text-sky-300"
                      >
                        <Mail className="size-3 shrink-0" />
                        <span>{m.email}</span>
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </PublicShell>
  );
}
