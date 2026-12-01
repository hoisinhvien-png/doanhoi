-- Bổ sung 01/12/2026: thêm trạng thái "Hẹn giờ đăng" cho Tin tức.
-- Chỉ THÊM một giá trị vào enum, không đụng dữ liệu cũ, không bỏ giá trị nào.
-- AlterEnum
ALTER TYPE "ArticleStatus" ADD VALUE 'SCHEDULED' BEFORE 'PUBLISHED';
