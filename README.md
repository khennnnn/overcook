# 🍳 NEON BISTRO: CO-OP CHAOS

Game nấu ăn phối hợp 2 người chơi phong cách **Overcooked! 2** viết hoàn toàn bằng **HTML5 Canvas + CSS + JavaScript thuần**, sẵn sàng đẩy thẳng lên **GitHub Pages** để chơi Online 2 người không cần server riêng.

## ✨ Tính năng nổi bật
- **25 màn chơi chuyên nghiệp chia thành 5 Thế giới** (độ khó và cơ chế tăng dần):
  1. *World 1 — Cozy Bistro (Màn 1–5):* Khởi động, nồi súp & cháy lan/bình cứu hỏa, quầy chia đôi ném nguyên liệu, nồi chiên ngập dầu + Rush Wave.
  2. *World 2 — Street Food Alley (Màn 6–10):* Người đi bộ cắt ngang, băng chuyền vòng, hành lang hẹp + xửng hấp, cầu rút đóng mở theo chu kỳ.
  3. *World 3 — Artisan Trattoria (Màn 11–15):* Lò nướng pizza gạch, đảo bếp xoay 90°, sàn dầu trơn trượt + lửa lan nhanh, máy trộn bột & đơn VIP Vàng (x2 điểm).
  4. *World 4 — Extreme Expeditions (Màn 16–20):* Tàu cao tốc tách toa, boong tàu hải tặc nghiêng trượt quầy ray, cổng dịch chuyển Xanh/Cam, núi lửa cháy nhanh, thang máy điều khiển bằng nút dẫm.
  5. *World 5 — Neon Cyber-Kitchen (Màn 21–25):* Ma trận băng chuyền đảo chiều, mất điện dùng đèn pha đội đầu + cầu dao, trạm không trọng lực, đại bếp đồng hồ và **Màn 25 Trùm Cuối 3 Hồi**.
- **18 món ăn đa công đoạn** với máy trạng thái chặt chẽ (thái, luộc, chiên chảo, chiên ngập dầu, nấu cơm điện, hấp, trộn bột, nướng lò gạch, rửa đĩa bẩn).
- **Tạo phòng Online 2 người chơi P2P (WebRTC / PeerJS)**: Sinh mã phòng 6 ký tự + nút Copy Link Mời `?room=XXXXXX` chơi ngay trên GitHub Pages.
- **Hỗ trợ Offline tức thì**: Local Co-op 2 người chung bàn phím + Solo 2 đầu bếp (`Tab` đổi người) + nút **Mở khóa cả 25 màn**.

## 🚀 Cách đẩy lên GitHub Pages và chơi trong 60 giây
1. Giải nén file ZIP này.
2. Tạo một Repository **Public** mới trên GitHub (ví dụ `neon-bistro-coop`).
3. Tải toàn bộ các tệp trong thư mục giải nén (`index.html`, `.nojekyll`, `README.md`, `css/`, `js/`) lên nhánh `main` của Repo.
4. Vào **Settings → Pages → Build and deployment → Branch**, chọn `main` và thư mục `/ (root)` rồi bấm **Save**.
5. Mở link `https://<ten-github-cua-ban>.github.io/neon-bistro-coop/` — bấm **🔥 Tạo Phòng Mới** và gửi link mời cho bạn bè chơi cùng!

## 🎮 Phím điều khiển
| Hành động | Người chơi 1 (Host / Solo) | Người chơi 2 (Local) |
| :--- | :--- | :--- |
| Di chuyển | `W A S D` | `Phím Mũi tên` |
| Nhặt / Đặt / Gộp / Giao | `E` | `K` |
| Thái / Rửa / Dập lửa / Gạt nút | `F` | `L` |
| Ném nguyên liệu | `Q` | `J` |
| Lướt nhanh (Dash) | `Left Shift` | `Right Shift` / `Space` |
| Đổi đầu bếp (Chế độ Solo) | `Tab` | — |
| Emote nhanh | `1` – `6` | `1` – `6` |
