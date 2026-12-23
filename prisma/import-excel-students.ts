import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import ExcelJS from "exceljs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const XLSX_PATH =
  "C:\\Users\\ADMIN\\.openclaw\\workspace\\media\\inbound\\openclaw-staged-8401d512-375f-4af2-8b7b-c23fbc3acd1b\\input-Danh_sách_sinh_vien_cac_khoa---479185b1-7a66-441a-8001-c888696d0d83.xlsx";

function createPrisma() {
  const url = new URL(process.env.DATABASE_URL!);
  url.searchParams.delete("sslmode");
  const caPath = path.join(process.cwd(), "certs", "aiven-ca.pem");
  const ca = fs.existsSync(caPath) ? fs.readFileSync(caPath, "utf8") : process.env.DATABASE_CA;
  const adapter = new PrismaPg({
    connectionString: url.toString(),
    ssl: ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: false },
    max: 3,
  });
  return new PrismaClient({ adapter });
}

function normalizeMajor(raw: string): string {
  const s = raw.replace(/\s+/g, " ").trim();
  const lower = s.toLowerCase();
  if (lower.includes("công nghệ thông tin")) return "Công nghệ thông tin";
  if (lower.includes("sư phạm tin")) return "Sư phạm Tin học";
  if (lower.includes("sư phạm toán")) return "Sư phạm Toán học";
  if (lower.includes("sư phạm anh")) return "Sư phạm Anh";
  if (lower.includes("giáo dục tiểu học")) return "Giáo dục Tiểu học";
  if (lower.includes("giáo dục mầm non")) return "Giáo dục Mầm non";
  if (lower.includes("ngôn ngữ anh")) return "Ngôn ngữ Anh";
  if (lower.includes("ngôn ngữ trung")) return "Ngôn ngữ Trung Quốc";
  if (lower.includes("quản trị kinh doanh")) return "Quản trị kinh doanh";
  if (lower.includes("tài chính")) return "Tài chính - Ngân hàng";
  if (lower.includes("logistic")) return "Quản trị Logistics";
  if (lower.includes("kế toán")) return "Kế toán";
  if (lower.includes("du lịch")) return "Quản trị Dịch vụ Du lịch và Lữ hành";
  if (lower.includes("thương mại điện tử")) return "Quản trị Thương mại điện tử";
  if (lower.includes("luật")) return "Luật";
  if (lower.includes("thú y")) return "Thú y";
  return s;
}

function mapFaculty(major: string): string {
  if (["Công nghệ thông tin"].includes(major)) return "Công nghệ thông tin";
  if (["Ngôn ngữ Anh", "Ngôn ngữ Trung Quốc"].includes(major)) return "Ngoại ngữ";
  if (
    ["Giáo dục Tiểu học", "Giáo dục Mầm non", "Sư phạm Anh", "Sư phạm Toán học", "Sư phạm Tin học"].includes(major)
  ) {
    return "Sư phạm";
  }
  if (
    [
      "Quản trị kinh doanh",
      "Tài chính - Ngân hàng",
      "Quản trị Logistics",
      "Kế toán",
      "Quản trị Dịch vụ Du lịch và Lữ hành",
      "Quản trị Thương mại điện tử",
    ].includes(major)
  ) {
    return "Kinh tế - Quản trị";
  }
  if (major === "Luật") return "Luật";
  if (major === "Thú y") return "Nông lâm";
  return major || "Khác";
}

function parseDob(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val.getTime())) {
    return new Date(Date.UTC(val.getUTCFullYear(), val.getUTCMonth(), val.getUTCDate()));
  }
  const str = String(val).trim();
  const m = str.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
  if (m) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    const y = Number(m[3]);
    return new Date(Date.UTC(y, mo - 1, d));
  }
  const d2 = new Date(str);
  if (!isNaN(d2.getTime())) {
    return new Date(Date.UTC(d2.getUTCFullYear(), d2.getUTCMonth(), d2.getUTCDate()));
  }
  return null;
}

function formatDdMmYy(dob: Date): string {
  const dd = String(dob.getUTCDate()).padStart(2, "0");
  const mm = String(dob.getUTCMonth() + 1).padStart(2, "0");
  const yy = String(dob.getUTCFullYear()).slice(-2);
  return `${dd}${mm}${yy}`;
}

async function main() {
  const prisma = createPrisma();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(XLSX_PATH);

  const studentsMap = new Map<
    string,
    { studentId: string; name: string; dob: Date | null; className: string; faculty: string }
  >();

  const sheetOrder = ["K19", "K18", "K17", "K16", "Câu trả lời biểu mẫu 1"];
  for (const sheetName of sheetOrder) {
    const ws = wb.getWorksheet(sheetName);
    if (!ws) continue;
    const cohort = ["K19", "K18", "K17", "K16"].includes(sheetName) ? sheetName : "";

    for (let i = 2; i <= ws.rowCount; i++) {
      const row = ws.getRow(i);
      const rawSid = String(row.getCell(2).value ?? "").replace(/\s+/g, "").trim();
      const rawName = String(row.getCell(3).value ?? "").replace(/\s+/g, " ").trim();
      const rawDob = row.getCell(5).value;
      const rawMajor = String(row.getCell(11).value ?? "").trim();

      if (!rawSid || !rawName || rawSid === "Mã sinh viên") continue;
      if (studentsMap.has(rawSid)) continue;

      const major = normalizeMajor(rawMajor);
      const faculty = mapFaculty(major);
      const className = cohort ? `${cohort} - ${major}` : major;
      const dob = parseDob(rawDob);

      studentsMap.set(rawSid, {
        studentId: rawSid,
        name: rawName,
        dob,
        className,
        faculty,
      });
    }
  }

  console.log(`Parsed ${studentsMap.size} unique students from Excel.`);

  // 1. Admin account: dung.nguyenquoc@htu.edu.vn
  const adminPw = await bcrypt.hash("Htu@2026", 10);
  await prisma.user.upsert({
    where: { email: "dung.nguyenquoc@htu.edu.vn" },
    update: { name: "Nguyễn Quốc Dũng", role: "ADMIN", locked: false },
    create: {
      email: "dung.nguyenquoc@htu.edu.vn",
      name: "Nguyễn Quốc Dũng",
      role: "ADMIN",
      password: adminPw,
      mustChangePassword: false,
    },
  });

  // 2. LCD accounts per faculty
  const lcdFaculties = [
    { email: "lcd.cntt@htu.edu.vn", name: "LCĐ Khoa Công nghệ thông tin", faculty: "Công nghệ thông tin" },
    { email: "lcd.supham@htu.edu.vn", name: "LCĐ Khoa Sư phạm", faculty: "Sư phạm" },
    { email: "lcd.ngoaingu@htu.edu.vn", name: "LCĐ Khoa Ngoại ngữ", faculty: "Ngoại ngữ" },
    { email: "lcd.kinhte@htu.edu.vn", name: "LCĐ Khoa Kinh tế - Quản trị", faculty: "Kinh tế - Quản trị" },
    { email: "lcd.luat@htu.edu.vn", name: "LCĐ Khoa Luật", faculty: "Luật" },
    { email: "lcd.nonglam@htu.edu.vn", name: "LCĐ Khoa Nông lâm", faculty: "Nông lâm" },
  ];
  for (const lcd of lcdFaculties) {
    await prisma.user.upsert({
      where: { email: lcd.email },
      update: { name: lcd.name, faculty: lcd.faculty, role: "LCD" },
      create: {
        email: lcd.email,
        name: lcd.name,
        faculty: lcd.faculty,
        role: "LCD",
        password: adminPw,
        mustChangePassword: false,
      },
    });
  }

  // 3. Grading rules
  const ruleCount = await prisma.gradingRule.count();
  if (ruleCount === 0) {
    await prisma.gradingRule.createMany({
      data: [
        { label: "Xuất sắc", minScore: 9.0, order: 1 },
        { label: "Giỏi", minScore: 8.0, order: 2 },
        { label: "Khá", minScore: 6.5, order: 3 },
        { label: "Trung bình", minScore: 5.0, order: 4 },
        { label: "Yếu", minScore: 0.0, order: 5 },
      ],
    });
  }

  // 4. Batch insert students (username = studentId, password = ddmmyy)
  const list = Array.from(studentsMap.values());
  const CHUNK = 150;
  let inserted = 0;
  for (let i = 0; i < list.length; i += CHUNK) {
    const part = list.slice(i, i + CHUNK);
    const data = await Promise.all(
      part.map(async (s) => {
        const rawPass = s.dob ? formatDdMmYy(s.dob) : s.studentId;
        const password = await bcrypt.hash(rawPass, 8);
        return {
          studentId: s.studentId,
          username: s.studentId,
          name: s.name,
          dob: s.dob,
          className: s.className,
          faculty: s.faculty,
          role: "STUDENT" as const,
          password,
          mustChangePassword: true,
        };
      })
    );
    const res = await prisma.user.createMany({ data, skipDuplicates: true });
    inserted += res.count;
  }

  const totalUsers = await prisma.user.count();
  console.log(`Import done! Inserted ${inserted} new students. Total users in DB: ${totalUsers}`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
