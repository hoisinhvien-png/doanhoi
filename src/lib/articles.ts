// Lớp dữ liệu cho Tin tức công khai (Bổ sung 27/11/2026).
// Trang công khai chỉ đọc bài đã đăng (PUBLISHED). Trang quản trị dùng truy vấn riêng.
import "server-only";
import { prisma } from "./prisma";
import { startOfTodayVN } from "./format";

/** Các cột đủ để vẽ thẻ tin (không lấy content cho nhẹ) */
const cardSelect = {
  id: true,
  title: true,
  summary: true,
  category: true,
  coverImage: true,
  pinned: true,
  publishedAt: true,
  createdAt: true,
} as const;

export type ArticleCard = {
  id: string;
  title: string;
  summary: string | null;
  category: string | null;
  coverImage: string | null;
  pinned: boolean;
  publishedAt: Date | null;
  createdAt: Date;
};

/** Ngày hiển thị của bài: ưu tiên ngày đăng, chưa có thì ngày tạo */
export function articleDate(a: { publishedAt: Date | null; createdAt: Date }) {
  return a.publishedAt ?? a.createdAt;
}

/** Bài có đang hiện công khai không: đã đăng, hoặc đã hẹn và tới giờ. */
export function articleIsLive(a: { status: string; publishedAt: Date | null }) {
  return (
    a.status === "PUBLISHED" ||
    (a.status === "SCHEDULED" && a.publishedAt != null && a.publishedAt <= new Date())
  );
}

/**
 * Điều kiện "bài hiện công khai": đã đăng (PUBLISHED),
 * HOẶC đã hẹn giờ (SCHEDULED) và mốc giờ hẹn đã tới (publishedAt <= bây giờ).
 * Nhờ vậy bài hẹn tự hiện ngay lần có người mở trang sau mốc hẹn, không cần máy chủ chạy nền.
 */
function publicWhere() {
  return {
    OR: [
      { status: "PUBLISHED" as const },
      { status: "SCHEDULED" as const, publishedAt: { lte: new Date() } },
    ],
  };
}

/** Trang chủ: 1 tin nổi bật (ghim trước, rồi mới nhất) + tối đa 6 tin còn lại */
export async function getHomeArticles() {
  const rows = await prisma.article.findMany({
    where: publicWhere(),
    orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
    take: 7,
    select: cardSelect,
  });
  const [featured, ...rest] = rows;
  return { featured: featured ?? null, rest };
}

const PAGE_SIZE = 9;

/** Trang /tin-tuc: danh sách bài đã đăng, phân trang */
export async function getPublishedPage(page: number) {
  const current = Math.max(1, page);
  const [items, total] = await Promise.all([
    prisma.article.findMany({
      where: publicWhere(),
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
      skip: (current - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: cardSelect,
    }),
    prisma.article.count({ where: publicWhere() }),
  ]);
  return { items, total, page: current, pageSize: PAGE_SIZE, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Một bài hiện công khai (cho trang công khai). Trả null nếu không có, còn nháp, hoặc chưa tới giờ hẹn. */
export async function getPublicArticle(id: string) {
  const a = await prisma.article.findUnique({
    where: { id },
    include: { author: { select: { name: true } } },
  });
  if (!a) return null;
  const live =
    a.status === "PUBLISHED" ||
    (a.status === "SCHEDULED" && a.publishedAt != null && a.publishedAt <= new Date());
  return live ? a : null;
}

/** Vài sự kiện TOÀN TRƯỜNG sắp diễn ra, hiện công khai ở trang chủ */
export async function getUpcomingPublicEvents(limit = 4) {
  const today = startOfTodayVN(new Date());
  return prisma.event.findMany({
    where: { faculty: null, date: { gte: today } },
    orderBy: { date: "asc" },
    take: limit,
    select: { id: true, title: true, date: true, location: true },
  });
}

export type PublicEvent = {
  id: string;
  title: string;
  date: Date;
  location: string | null;
};

/** Trang /su-kien công khai: tối đa 5 sự kiện TOÀN TRƯỜNG sắp tới + 5 đã diễn ra */
export async function getPublicEventLists(limit = 5): Promise<{
  upcoming: PublicEvent[];
  past: PublicEvent[];
}> {
  const today = startOfTodayVN(new Date());
  const select = { id: true, title: true, date: true, location: true } as const;
  const [upcoming, past] = await Promise.all([
    prisma.event.findMany({
      where: { faculty: null, date: { gte: today } },
      orderBy: { date: "asc" },
      take: limit,
      select,
    }),
    prisma.event.findMany({
      where: { faculty: null, date: { lt: today } },
      orderBy: { date: "desc" },
      take: limit,
      select,
    }),
  ]);
  return { upcoming, past };
}
