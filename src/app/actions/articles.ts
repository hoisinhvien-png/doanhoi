"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/dal";
import { parseLocalDateTime } from "@/lib/format";

export type ArticleFormState = { error?: string } | undefined;

const ADMIN_HOME = "/quan-tri/tin-tuc";

type ArticleStatus = "DRAFT" | "SCHEDULED" | "PUBLISHED";

type ParsedData = {
  title: string;
  summary: string | null;
  content: string;
  category: string | null;
  coverImage: string | null;
  pinned: boolean;
  status: ArticleStatus;
  scheduledAt: Date | null; // chỉ có giá trị khi status = SCHEDULED
  customPublishedAt: Date | null; // chỉ có giá trị khi status = PUBLISHED và admin tự chọn ngày hiển thị
};

function readForm(formData: FormData): { error: string } | { data: ParsedData } {
  const title = String(formData.get("title") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const coverImage = String(formData.get("coverImage") ?? "").trim();
  const pinned = formData.get("pinned") === "on";

  const statusRaw = String(formData.get("status") ?? "DRAFT");
  const status: ArticleStatus = (["PUBLISHED", "SCHEDULED", "DRAFT"].includes(statusRaw)
    ? statusRaw
    : "DRAFT") as ArticleStatus;

  if (title.length < 3) return { error: "Tiêu đề cần ít nhất 3 ký tự." };
  if (content.length < 1) return { error: "Vui lòng nhập nội dung bài." };
  if (coverImage && !/^https?:\/\//i.test(coverImage) && !/^\/[^/]/.test(coverImage))
    return { error: "Link ảnh bìa phải bắt đầu bằng http://, https:// hoặc /..." };

  let scheduledAt: Date | null = null;
  if (status === "SCHEDULED") {
    const raw = String(formData.get("scheduledAt") ?? "").trim();
    const d = parseLocalDateTime(raw);
    if (!d) return { error: "Hãy chọn ngày giờ hẹn đăng hợp lệ." };
    if (d.getTime() <= Date.now())
      return { error: "Mốc hẹn đăng phải ở tương lai (sau thời điểm hiện tại)." };
    scheduledAt = d;
  }

  let customPublishedAt: Date | null = null;
  if (status === "PUBLISHED") {
    const pubRaw = String(formData.get("publishedAt") ?? "").trim();
    if (pubRaw) {
      const pd = parseLocalDateTime(pubRaw);
      if (!pd) return { error: "Ngày hiển thị không hợp lệ." };
      customPublishedAt = pd;
    }
  }

  return {
    data: {
      title,
      summary: summary || null,
      content,
      category: category || null,
      coverImage: coverImage || null,
      pinned,
      status,
      scheduledAt,
      customPublishedAt,
    },
  };
}

/** publishedAt khi tạo mới theo trạng thái chọn */
function initialPublishedAt(d: ParsedData): Date | null {
  if (d.status === "PUBLISHED") return d.customPublishedAt ?? new Date();
  if (d.status === "SCHEDULED") return d.scheduledAt;
  return null; // DRAFT
}

export async function createArticle(
  _prev: ArticleFormState,
  formData: FormData
): Promise<ArticleFormState> {
  const me = await requireRole("ADMIN");
  const parsed = readForm(formData);
  if ("error" in parsed) return { error: parsed.error };
  const { scheduledAt: _drop1, customPublishedAt: _drop2, ...data } = parsed.data;
  void _drop1;
  void _drop2;
  await prisma.article.create({
    data: {
      ...data,
      authorId: me.id,
      publishedAt: initialPublishedAt(parsed.data),
    },
  });
  redirect(ADMIN_HOME);
}

export async function updateArticle(
  id: string,
  _prev: ArticleFormState,
  formData: FormData
): Promise<ArticleFormState> {
  await requireRole("ADMIN");
  const current = await prisma.article.findUnique({
    where: { id },
    select: { status: true, publishedAt: true },
  });
  if (!current) redirect(ADMIN_HOME);
  const parsed = readForm(formData);
  if ("error" in parsed) return { error: parsed.error };
  const d = parsed.data;

  // Tính publishedAt theo trạng thái mới:
  //  - PUBLISHED: nếu trước đã đăng thì GIỮ ngày đăng gốc; nếu mới đăng lần đầu thì lấy giờ hiện tại.
  //  - SCHEDULED: lấy đúng mốc giờ hẹn.
  //  - DRAFT: giữ lại ngày đăng cũ (nếu từng đăng) để sau đăng lại nhớ.
  let publishedAt: Date | null;
  if (d.status === "PUBLISHED") {
    publishedAt =
      d.customPublishedAt ??
      (current.status === "PUBLISHED" ? current.publishedAt ?? new Date() : new Date());
  } else if (d.status === "SCHEDULED") {
    publishedAt = d.scheduledAt;
  } else {
    publishedAt = current.publishedAt;
  }

  const { scheduledAt: _drop1, customPublishedAt: _drop2, ...data } = d;
  void _drop1;
  void _drop2;
  await prisma.article.update({
    where: { id },
    data: { ...data, publishedAt },
  });
  redirect(ADMIN_HOME);
}

export async function deleteArticle(id: string) {
  await requireRole("ADMIN");
  await prisma.article.delete({ where: { id } });
  redirect(ADMIN_HOME);
}

export async function togglePin(id: string) {
  await requireRole("ADMIN");
  const a = await prisma.article.findUnique({ where: { id }, select: { pinned: true } });
  if (!a) {
    refresh();
    return;
  }
  await prisma.article.update({ where: { id }, data: { pinned: !a.pinned } });
  refresh();
}

/** Nút trong danh sách: đã đăng -> chuyển nháp; nháp HOẶC đang hẹn giờ -> đăng ngay (huỷ lịch hẹn). */
export async function togglePublish(id: string) {
  await requireRole("ADMIN");
  const a = await prisma.article.findUnique({
    where: { id },
    select: { status: true, publishedAt: true },
  });
  if (!a) {
    refresh();
    return;
  }
  if (a.status === "PUBLISHED") {
    await prisma.article.update({ where: { id }, data: { status: "DRAFT" } });
  } else {
    await prisma.article.update({
      where: { id },
      data: { status: "PUBLISHED", publishedAt: a.publishedAt ?? new Date() },
    });
  }
  refresh();
}
