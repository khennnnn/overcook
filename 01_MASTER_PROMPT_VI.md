# MASTER PROMPT: XÂY DỰNG GAME OVERCOOKED CO-OP 2 NGƯỜI CHƠI (25 MÀN CHUYÊN NGHIỆP)

> **Hướng dẫn sử dụng:** Copy toàn bộ nội dung file này (có thể đính kèm thêm 3 file trong thư mục `specs/` nếu dùng Cursor / Windsurf / Claude Code / Gemini Code Assist) để yêu cầu AI lập trình trọn bộ game hoàn chỉnh, không bỏ sót màn chơi, không để `// TODO`.

---

## VAI TRÒ & MỤC TIÊU TỐI THƯỢNG
Bạn là **Principal Game Architect & Full-Stack Multiplayer Engineer**. Hãy thiết kế và lập trình trọn vẹn một tựa game Web 2D góc nhìn Top-Down phong cách **Overcooked! 2** tên là **"NEON BISTRO: CO-OP CHAOS"** với chất lượng thương mại:
- **25 màn chơi (Levels) được thiết kế thủ công (handcrafted)** chia thành **5 Thế giới (Worlds)** với độ khó, cơ chế địa hình và áp lực phối hợp tăng dần.
- **18+ món ăn đa dạng** với quy trình sơ chế nhiều công đoạn (cắt, luộc, chiên áp chảo, chiên ngập dầu, nấu cơm, hấp, nướng lò gạch, trộn bột, rửa đĩa).
- **Chế độ tạo phòng (Room Code 6 ký tự) chơi Online Co-op 2 người** thời gian thực mượt mà, kèm chế độ **Chơi 2 người chung máy (Local Co-op)** và **Solo điều khiển 2 đầu bếp (`Tab` đổi người)** để test ngay lập tức.
- **Không dùng link ảnh/âm thanh bên ngoài dễ lỗi (zero broken external assets)**: Toàn bộ đồ họa vẽ bằng **HTML5 Canvas 2D Procedural Rendering** sắc nét (bóng đổ, animation tay/mũ đầu bếp, hạt khói/lửa/dầu sôi, thanh tiến độ tròn, popup cộng điểm) và toàn bộ âm thanh tổng hợp bằng **Web Audio API Synthesizer** (tiếng thái dao, xèo chảo, chuông ting, còi cháy, nhạc nền có nút Mute).

---

## 1. KIẾN TRÚC CÔNG NGHỆ (TECH STACK)
Tổ chức dưới dạng **Monorepo TypeScript** sạch sẽ, chạy ngay bằng `npm install && npm run dev`:
- `shared/`: Logic cốt lõi thuần TypeScript dùng chung giữa Client và Server (types, `recipes.ts`, `levels.ts`, physics/collision, state machine chế biến món, hệ thống tính điểm).
- `server/`: **Node.js + Express + Socket.io (TypeScript)** quản lý phòng chơi, sinh mã phòng 6 ký tự (loại bỏ `O/0/I/1`), đồng bộ trạng thái **Server-Authoritative (30Hz tick, phát snapshot 20Hz)**, hỗ trợ pause tự động 30s khi mất kết nối và rejoin.
- `client/`: **React 19 + TypeScript + Vite + Tailwind CSS + HTML5 Canvas 2D (60 FPS)** với Client-side interpolation, HUD trực quan, màn hình World Map chọn 25 màn, Lobby tạo/vào phòng, chọn ngoại hình đầu bếp, hiển thị Ping (ms) và bảng Emote nhanh.

---

## 2. CƠ CHẾ GAMEPLAY CỐT LÕI (BẮT BUỘC ĐẦY ĐỦ)

### 2.1 Điều khiển & Vật lý mượt mà
- Di chuyển 8 hướng mượt mà, va chạm hình tròn với lưới tile (wall sliding không bị kẹt góc).
- **Highlight Ô mục tiêu (Tile Targeting)**: Tự động tô sáng quầy/vật phẩm trước mặt đầu bếp để người chơi không bao giờ đặt nhầm chỗ.
- **5 Hành động cốt lõi**:
  1. **Pick up / Drop (`E` / `K`)**: Nhặt, đặt nguyên liệu, gộp nguyên liệu vào đĩa/nồi/chảo, lấy đĩa sạch, nộp món tại băng chuyền trả món.
  2. **Interact / Chop / Wash (`F` / `L` — giữ hoặc nhấn)**: Thái nguyên liệu trên thớt, rửa đĩa bẩn ở bồn rửa, gạt công tắc, kích hoạt bình cứu hỏa.
  3. **Dash (`Shift` / `Space`)**: Lướt nhanh một đoạn ngắn có cooldown 0.7s kèm hiệu ứng bụi chân (hữu ích khi né chướng ngại và chạy đua thời gian).
  4. **Throw / Toss (`Q` / `J`)**: Ném nguyên liệu sống hoặc đã thái qua quầy chắn/khoảng trống sang cho đồng đội (hoặc ném thẳng vào nồi/bắt dính trên tay đồng đội!). Không cho ném đĩa/nồi để tránh làm vỡ.
  5. **Quick Emotes (`1–6`)**: Hiện bong bóng thoại nhanh trên đầu nhân vật (`1: Thái đi!`, `2: Nấu đi!`, `3: Rửa đĩa!`, `4: CHÁY!`, `5: Ném qua!`, `6: Tuyệt!`) đồng bộ qua mạng.

### 2.2 Máy trạng thái Chế biến & Rủi ro (Cooking & Hazard State Machine)
- Mỗi nguyên liệu có trạng thái: `RAW` → `CHOPPED` → `COOKING` → `COOKED` → `OVERCOOKING (cảnh báo nhấp nháy + còi)` → `BURNT (bốc cháy)`.
- **Hệ thống Cháy lan & Bình cứu hỏa**: Nếu nồi/chảo/lò bị cháy quá 5 giây, lửa bùng lên và lan sang quầy kế cận sau mỗi 4 giây. Người chơi phải cầm **Bình cứu hỏa** xịt bọt trắng để dập lửa (có particle bọt khí).
- **Kinh tế Đĩa bẩn (Dirty Plate Loop)**: Mỗi màn chỉ có giới hạn 3–5 đĩa sạch. Khi giao món thành công, sau 4 giây đĩa bẩn sẽ quay về ô `Plate Return`, buộc người chơi phải đem ra `Sink` rửa sạch mới dùng tiếp được.

### 2.3 Hệ thống Đơn hàng, Combo Tip & Đánh giá Sao
- Hàng chờ đơn hàng ở góc trên bên trái: mỗi phiếu hiển thị tên món, icon các nguyên liệu thành phần, thanh đếm ngược đổi màu (Xanh → Vàng → Đỏ).
- **Combo Multiplier (`x1` → `x2` → `x3` → `x4`)**: Giao đúng thứ tự đơn cũ nhất bên trái để tăng hệ số tiền Tip.
- **Đơn VIP Vàng (từ Màn 15+)**: Thời gian ngắn hơn 30% nhưng thưởng gấp đôi điểm.
- Kết thúc màn: Hiện bảng tổng kết chi tiết (Số món giao, Tiền Tip, Phạt quá hạn, Tổng điểm, **1★ / 2★ / 3★**), tự động lưu tiến độ vào `localStorage` + đồng bộ với Host.

---

## 3. HỆ THỐNG 18 MÓN ĂN ĐA DẠNG (CHIA THEO ĐỘ PHỨC TẠP)
Phải cài đặt đầy đủ 18 món ăn với công thức chặt chẽ (tham chiếu `specs/recipes_database.json`):
1. **Garden Salad**: Xà lách thái + Cà chua thái → Đĩa.
2. **Deluxe Cucumber Salad**: Xà lách + Cà chua + Dưa leo (đều thái) → Đĩa.
3. **Roasted Tomato Soup**: 3x Cà chua thái → Luộc Nồi → Đổ ra Đĩa.
4. **Wild Mushroom Onion Soup**: 2x Nấm thái + 1x Hành thái → Luộc Nồi → Đĩa.
5. **Classic Cheeseburger**: Thịt bò thái + Chiên Chảo + Phô mai thái + Vỏ bánh → Đĩa.
6. **Deluxe Burger & Fries**: Thịt chiên + Xà lách + Cà chua + Khoai tây thái chiên ngập dầu + Vỏ bánh → Đĩa.
7. **Street Beef Taco**: Thịt bò chiên + Cà chua thái + Phô mai thái + Bánh Tortilla → Đĩa.
8. **Salmon Maki Roll**: Cơm nấu nồi cơm điện + Cá hồi thái + Dưa leo thái + Rong biển → Đĩa.
9. **Tonkotsu Ramen**: Nước dùng + Mì (luộc nồi) + Thịt heo chiên + Hành lá thái → Đĩa.
10. **Steamed Pork Gyoza**: Thịt heo thái + Bắp cải thái + Vỏ bánh → Hấp xửng tre → Đĩa.
11. **Wood-Fired Margherita Pizza**: Bột + Cà chua thái + Phô mai thái → Nướng Lò gạch → Đĩa.
12. **Pepperoni Mushroom Pizza**: Bột + Cà chua + Phô mai + Xúc xích Pepperoni + Nấm (thái) → Nướng Lò gạch → Đĩa.
13. **Pasta Bolognese**: Mì Ý (luộc nồi) + Sốt thịt bò cà chua (chiên chảo) → Đĩa.
14. **Garlic Herb Steak Frites**: Bít tết áp chảo + Khoai tây chiên ngập dầu + Nấm xào → Đĩa.
15. **Express Katsu Bento**: Cơm nấu + Thịt heo tẩm chiên ngập dầu + Bắp cải thái → Đĩa.
16. **Captain's Grilled Seafood**: Cá áp chảo + Tôm áp chảo + Khoai tây chiên → Đĩa.
17. **Artisan Berry Cake**: Bột + Trứng + Đường + Dâu tây thái → Máy trộn (Mixer) → Nướng Lò → Đĩa.
18. **Teppanyaki Wagyu Fried Rice**: Cơm nấu + Thịt Wagyu chiên + Trứng chiên + Hành lá thái → Đảo chảo tổng hợp → Đĩa.

---

## 4. THIẾT KẾ CHI TIẾT 25 MÀN CHƠI CHUYÊN NGHIỆP (5 THẾ GIỚI — ĐỘ KHÓ TĂNG DẦN)
**Bắt buộc cài đặt đầy đủ cả 25 màn chơi với sơ đồ lưới (ASCII/Tile map) riêng biệt, không lặp lại layout, không rút gọn:**

### World 1: Cozy Bistro (Màn 1–5 — Nhập môn & Phối hợp cơ bản)
- **Màn 1 — Morning Prep**: Bếp mở rộng rãi. Món: Garden Salad, Deluxe Salad. Học cắt, xếp đĩa, giao món, rửa đĩa.
- **Màn 2 — Soup Kitchen**: 3 nồi nấu súp, giới thiệu nguy cơ cháy & bình cứu hỏa. Món: Tomato Soup, Mushroom Onion Soup.
- **Màn 3 — Burger Rush**: Dây chuyền chảo rán + quầy lắp ráp. Món: Classic Burger, Garden Salad.
- **Màn 4 — Split Counter**: Quầy ngăn đôi phòng bếp — buộc 2 người chia vai (1 người sơ chế & ném/đặt lên quầy giữa, 1 người nấu, lắp ráp & rửa đĩa). Món: Salad, Burger.
- **Màn 5 — Bistro Boss Rush**: Giới thiệu nồi chiên ngập dầu (Deep Fryer) + đợt khách dồn dập (Rush Wave) phút cuối. Món: Soup, Burger, Deluxe Burger & Fries.

### World 2: Street Food Alley (Màn 6–10 — Chuyển động & Băng chuyền)
- **Màn 6 — Taco Truck Crossing**: 2 xe tải đồ ăn ngăn cách bởi đường đi bộ có người qua lại (va vào bị đẩy lùi mỗi 12s). Ném nguyên liệu qua đường là chìa khóa! Món: Street Taco, Salad.
- **Màn 7 — Conveyor Sushi Bar**: Giới thiệu Nồi cơm điện + Băng chuyền chạy vòng quanh bếp vận chuyển nguyên liệu và đĩa bẩn. Món: Salmon Sushi Roll, Deluxe Salad.
- **Màn 8 — Ramen Express**: Hành lang hẹp 1 ô + Xửng hấp tre — yêu cầu dùng Dash khéo léo và phân khu để không kẹt đường. Món: Tonkotsu Ramen, Steamed Gyoza.
- **Màn 9 — Dual Kitchen Bridge**: Cầu nối 2 khu bếp đóng/mở theo chu kỳ 18s (có đèn cảnh báo trước 3s; rơi xuống kênh bị hồi sinh sau 3s). Món: Street Taco, Sushi Roll.
- **Màn 10 — Night Market Chaos**: Chung kết World 2 — Chợ đêm đông đúc kết hợp băng chuyền, xửng hấp, nồi luộc, chảo rán và Rush Wave. Món: Sushi, Ramen, Gyoza.

### World 3: Artisan Trattoria (Màn 11–15 — Lò nướng & Chướng ngại vật lý)
- **Màn 11 — Brick Oven Basics**: Giới thiệu Lò nướng gạch (nướng nhanh nhưng cháy cực nhanh). Món: Margherita Pizza, Pepperoni Mushroom Pizza.
- **Màn 12 — Pasta Fresca**: Phối hợp song song luộc mì và xào sốt thịt liên tục. Món: Pasta Bolognese, Tomato Soup.
- **Màn 13 — Rotating Dining Floor**: Đảo bếp trung tâm `5x5` xoay 90 độ mỗi 20 giây, thay đổi hướng tiếp cận lò nướng và bồn rửa. Món: Pizza, Steak Frites.
- **Màn 14 — Slippery Oil & Flame**: Sàn bếp loang dầu giảm ma sát (trượt quán tính) + lửa cháy lan nhanh. Món: Steak Frites, Pasta Bolognese.
- **Màn 15 — Grand Trattoria Gala**: Chung kết World 3 — Giới thiệu Máy trộn bột (Stand Mixer) & Đơn VIP Vàng thưởng x2. Món: Pepperoni Pizza, Pasta Bolognese, Berry Layer Cake.

### World 4: Extreme Expeditions (Màn 16–20 — Biến đổi môi trường nâng cao)
- **Màn 16 — Bullet Train Galley**: Hai toa tàu cao tốc tách rời trong 10 giây sau mỗi 25 giây — phải chuẩn bị sẵn nguyên liệu trước khi tách toa! Món: Express Katsu Bento, Sushi Roll.
- **Màn 17 — Pirate Ship Deck**: Boong tàu nghiêng trái/phải mỗi 16 giây làm các quầy bánh xe trượt dọc theo thanh ray! Món: Captain's Grilled Seafood, Mushroom Soup.
- **Màn 18 — Portal Bakery**: Giới thiệu **Cổng dịch chuyển (Teleporter Portals)** Xanh/Cam nối 3 hòn đảo tách biệt — dịch chuyển được cả đầu bếp lẫn nguyên liệu ném vào! Món: Berry Layer Cake, Margherita Pizza.
- **Màn 19 — Volcano Teppanyaki**: Nhiệt độ môi trường khiến chảo cháy nhanh hơn 25% + vết nứt dung nham dịch chuyển mỗi 22 giây làm đổi đường đi. Món: Wagyu Fried Rice, Steak Frites.
- **Màn 20 — Skyscraper Elevator**: Chung kết World 4 — Thang máy/sàn trượt điều khiển bằng **Nút dẫm (Pressure Switch)**: 1 người đứng giữ hoặc kích hoạt nút để đưa đồng đội qua lại giữa các trạm. Món: Deluxe Burger, Katsu Bento, Berry Cake.

### World 5: Neon Cyber-Kitchen (Màn 21–25 — Đỉnh cao Co-op Chuyên nghiệp)
- **Màn 21 — Conveyor Matrix**: Mạng lưới băng chuyền tốc độ cao có nút đảo chiều trực tiếp bằng công tắc sàn. Món: Ramen, Gyoza, Wagyu Fried Rice.
- **Màn 22 — Blackout Bistro**: Mất điện định kỳ mỗi 35 giây! Cả bếp chìm vào bóng tối, chỉ còn vùng sáng hình nón từ đèn đội đầu của 2 đầu bếp cho tới khi có người gạt cầu dao khẩn cấp. Món: Taco, Steak Frites, Soup.
- **Màn 23 — Zero-G Space Station**: Trạm không gian kết hợp Cổng dịch chuyển, Cửa khoang áp suất đóng mở theo chu kỳ 15s và sàn trượt ma sát thấp. Món: Deluxe Burger, Pepperoni Pizza, Ramen.
- **Màn 24 — Clockwork Grand Kitchen**: Bếp đồng hồ khổng lồ với 2 đảo xoay, cổng dịch chuyển, 2 bồn rửa và 4 món cao cấp cùng lúc. Món: Katsu Bento, Seafood Platter, Pasta Bolognese, Berry Cake.
- **Màn 25 — The Final Service: Iron Chef Gauntlet**: Màn Trùm Cuối dài 4 phút 30 giây (`20x12`), **biến hình 3 giai đoạn (3-Act Morphing Arena)**:
  - *Act 1 (0–90s)*: Khai vị (Salad + Soup).
  - *Act 2 (90–180s)*: Món chính (Burger + Ramen + Pizza + Wagyu Fried Rice) — bật băng chuyền & cổng dịch chuyển.
  - *Act 3 (180–270s)*: Cao trào & Tráng miệng (Tổng hợp + Berry Cake + Đơn VIP liên hoàn) — đạt 3★ (1500 điểm) mở khóa Cúp Vàng Iron Chef!

---

## 5. HỆ THỐNG TẠO PHÒNG 2 NGƯỜI CHƠI (MULTIPLAYER ROOM & LOBBY)
1. **Màn hình chính (Home Screen)** phong cách Neon Bistro hiện đại:
   - Nút **Tạo Phòng Online (Create Room)** → Sinh mã 6 ký tự (VD: `WOK74B`) + Nút **Copy Link Mời** (`?room=WOK74B`).
   - Ô **Vào Phòng (Join Room)** → Nhập mã 6 ký tự để kết nối ngay.
   - Nút **Chơi 2 Người Chung Máy (Local Co-op)** và **Chơi Đơn 2 Đầu Bếp (Solo Switch)**.
2. **Phòng Chờ (Co-op Lobby)**:
   - Hiển thị 2 slot đầu bếp (Host & Guest), tùy chỉnh tên, màu mũ/tạp dề, nút **Sẵn sàng (Ready)**.
   - Host mở **Bản đồ 5 Thế giới (World Map 25 màn)** để chọn màn chơi, xem trước thực đơn & cơ chế màn.
   - Có nút **"Unlock All 25 Levels (Dev/Sandbox Mode)"** để người chơi có thể nhảy vào thử ngay bất kỳ màn nào từ 1 đến 25.
   - Hiển thị **Ping (ms)** trực tiếp và trạng thái kết nối.

---

## 6. QUY TRÌNH THỰC THI NGHIÊM NGẶT CHO AI CODER
Hãy triển khai dự án theo từng giai đoạn rõ ràng, đảm bảo **code chạy được 100%, không rút gọn, không placeholder**:
1. **Giai đoạn 1 — Khởi tạo Monorepo**: `package.json` root (chạy song song `server` + `client` bằng `concurrently`), cấu hình TypeScript, Vite, Tailwind.
2. **Giai đoạn 2 — Shared Core Engine**: Khai báo đầy đủ `recipes.ts` (18 món), `levels.ts` (đủ 25 màn với tile-map đầy đủ và hàm validate map đảm bảo màn nào cũng có đủ nguyên liệu & dụng cụ cho mọi món của màn đó!), engine vật lý, state machine nấu ăn, cháy lan, băng chuyền, đảo xoay, cổng dịch chuyển, mất điện.
3. **Giai đoạn 3 — Multiplayer Server**: Socket.io room manager, 30Hz game loop, 20Hz snapshot broadcast, disconnect pause & rejoin.
4. **Giai đoạn 4 — Canvas Renderer & Web Audio**: Vẽ top-down 2D đẹp mắt, đèn pha khi mất điện, particle lửa/khói/nước rửa bát, thanh tiến độ nấu ăn, bộ tổng hợp âm thanh Web Audio API.
5. **Giai đoạn 5 — UI/UX hoàn chỉnh**: Home, Lobby tạo phòng, World Map 25 màn với tiến độ Sao, HUD trong trận, Emote Wheel, Pause/Results Modal.
6. **Giai đoạn 6 — Kiểm thử & Xác minh**: Viết một script kiểm tra (`scripts/validate_levels.ts`) tự động quét cả 25 màn chơi để chắc chắn **100% các món ăn trong mỗi màn đều có đủ thùng nguyên liệu, trạm sơ chế, nồi/lò, bồn rửa và quầy giao món**; chạy `npm run build` không lỗi TypeScript.

Bắt đầu ngay từ Giai đoạn 1 và tạo đầy đủ mã nguồn cho toàn bộ dự án!
