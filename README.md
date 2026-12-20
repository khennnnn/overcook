# NEON BISTRO: CO-OP CHAOS — AI Coding Prompt Pack (25 Levels + 2P Online Room)

Gói tài liệu thiết kế và Prompt chuẩn kiến trúc giúp AI lập trình trọn vẹn game phong cách **Overcooked! 2** (25 màn chơi chuyên nghiệp, 18 món ăn, tạo phòng 2 người chơi Online Co-op + Local Co-op + Solo).

## Cấu trúc gói ZIP
- `01_MASTER_PROMPT_VI.md` — **Prompt tổng hợp đầy đủ bằng Tiếng Việt** (copy-paste dùng ngay trong 1 lần).
- `02_MASTER_PROMPT_EN.md` — **Prompt tổng hợp đầy đủ bằng Tiếng Anh** (tối ưu độ chính xác code cho các IDE AI như Cursor, Windsurf, Claude Code, Gemini Code Assist).
- `specs/levels_25_blueprint.json` — Bản thiết kế dữ liệu chuẩn JSON cho toàn bộ **25 màn chơi (5 Thế giới)** kèm kích thước lưới, món ăn, cơ chế môi trường và mốc điểm 1★/2★/3★.
- `specs/recipes_database.json` — Cơ sở dữ liệu chuẩn JSON gồm **15 loại trạm bếp** và **18 món ăn** nhiều công đoạn.
- `specs/multiplayer_protocol.md` — Đặc tả kỹ thuật mạng **Socket.io 2 người chơi tạo phòng** (mã phòng 6 ký tự, 30Hz server tick, 20Hz sync, tự pause khi mất kết nối & rejoin).

## Cách sử dụng hiệu quả nhất
1. **Dùng nhanh (Chat AI / Web IDE)**: Copy toàn bộ nội dung `01_MASTER_PROMPT_VI.md` (hoặc `02_MASTER_PROMPT_EN.md`) dán thẳng vào AI code.
2. **Dùng chuyên sâu (Cursor / Windsurf / Claude Code / Antigravity)**:
   - Giải nén gói ZIP này vào thư mục gốc dự án (VD: `docs/prompt-pack/`).
   - Yêu cầu Agent đọc `@01_MASTER_PROMPT_VI.md` cùng toàn bộ thư mục `@specs/` và thực thi tuần tự từ Giai đoạn 1 đến Giai đoạn 6 (kèm script kiểm tra tự động `validate_levels.ts`).
