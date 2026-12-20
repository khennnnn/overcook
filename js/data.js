window.NB = window.NB || {};

window.NB.INGREDIENTS = {
  lettuce: { name: "Xà lách", short: "XÀ", color: "#4ade80", choppable: true },
  tomato: { name: "Cà chua", short: "CÀ", color: "#ef4444", choppable: true },
  cucumber: { name: "Dưa leo", short: "DƯA", color: "#22c55e", choppable: true },
  mushroom: { name: "Nấm", short: "NẤM", color: "#d6b89c", choppable: true },
  onion: { name: "Hành tây", short: "HÀNH", color: "#e9d5ff", choppable: true },
  beef: { name: "Thịt bò", short: "BÒ", color: "#dc2626", choppable: true },
  cheese: { name: "Phô mai", short: "PM", color: "#facc15", choppable: true },
  bun: { name: "Bánh mì", short: "BÁNH", color: "#f59e0b", choppable: false },
  potato: { name: "Khoai tây", short: "KHOAI", color: "#d97706", choppable: true },
  tortilla: { name: "Tortilla", short: "TRT", color: "#fde047", choppable: false },
  rice: { name: "Gạo", short: "CƠM", color: "#f8fafc", choppable: false },
  salmon: { name: "Cá hồi", short: "HỒI", color: "#fb7185", choppable: true },
  nori: { name: "Rong biển", short: "RONG", color: "#475569", choppable: false },
  ramen: { name: "Mì Ramen", short: "RMN", color: "#fde68a", choppable: false },
  pasta: { name: "Mì Ý", short: "MÌ Ý", color: "#fef08a", choppable: false },
  pork: { name: "Thịt heo", short: "HEO", color: "#f472b6", choppable: true },
  scallion: { name: "Hành lá", short: "HLÁ", color: "#84cc16", choppable: true },
  cabbage: { name: "Bắp cải", short: "CẢI", color: "#a3e635", choppable: true },
  dough: { name: "Bột bánh", short: "BỘT", color: "#fef3c7", choppable: false },
  pepperoni: { name: "Xúc xích", short: "XX", color: "#b91c1c", choppable: true },
  steak: { name: "Bít tết", short: "STK", color: "#991b1b", choppable: false },
  fish: { name: "Cá phi lê", short: "CÁ", color: "#38bdf8", choppable: true },
  shrimp: { name: "Tôm tươi", short: "TÔM", color: "#fb923c", choppable: true },
  flour: { name: "Bột mì", short: "B.MÌ", color: "#f1f5f9", choppable: false },
  egg: { name: "Trứng", short: "TRỨNG", color: "#fef9c3", choppable: false },
  strawberry: { name: "Dâu tây", short: "DÂU", color: "#f43f5e", choppable: true },
  wagyu: { name: "Bò Wagyu", short: "WGY", color: "#be123c", choppable: true },
  tomato_soup_pot: { name: "Súp Cà Chua", short: "SÚP", color: "#ef4444", choppable: false },
  mushroom_onion_soup_pot: { name: "Súp Nấm", short: "S.NẤM", color: "#a8a29e", choppable: false },
  steamed_gyoza_done: { name: "Gyoza Hấp", short: "GYZ", color: "#fef3c7", choppable: false },
  margherita_done: { name: "Pizza Margh", short: "PZM", color: "#f97316", choppable: false },
  pepperoni_done: { name: "Pizza Pepp", short: "PZP", color: "#dc2626", choppable: false },
  berry_batter: { name: "Bột Dâu", short: "B.DÂU", color: "#fbcfe8", choppable: false },
  berry_cake_done: { name: "Bánh Dâu", short: "BÁNH", color: "#f472b6", choppable: false },
  herbs: { name: "Rau thơm", short: "RAU", color: "#16a34a", choppable: true },
  lobster: { name: "Tôm hùm", short: "T.HÙM", color: "#dc2626", choppable: true },
  butter: { name: "Bơ lạt", short: "BƠ", color: "#fde047", choppable: false },
  chocolate: { name: "Sô-cô-la", short: "SÔCÔ", color: "#5c2d16", choppable: true },
  truffle: { name: "Nấm Truffle", short: "TRF", color: "#44403c", choppable: true },
  pho_bo_pot: { name: "Phở Bò", short: "PHỞ", color: "#b45309", choppable: false },
  shrimp_tempura_done: { name: "Tempura", short: "TMP", color: "#f59e0b", choppable: false },
  butter_lobster_done: { name: "Tôm Hùm Bơ", short: "HÙM", color: "#ef4444", choppable: false },
  truffle_risotto_done: { name: "Risotto", short: "RSO", color: "#fde68a", choppable: false },
  choco_batter: { name: "Bột Sôcôla", short: "B.SCL", color: "#78350f", choppable: false },
  choco_lava_done: { name: "Bánh Lava", short: "LAVA", color: "#451a03", choppable: false }
};

window.NB.APPLIANCE_RECIPES = [
  { app: "pot", in: ["tomato:chopped", "tomato:chopped", "tomato:chopped"], out: "tomato_soup_pot:pot", cook: 7, burn: 14 },
  { app: "pot", in: ["mushroom:chopped", "mushroom:chopped", "onion:chopped"], out: "mushroom_onion_soup_pot:pot", cook: 7, burn: 14 },
  { app: "pot", in: ["ramen:raw"], out: "ramen:pot", cook: 6, burn: 13.5 },
  { app: "pot", in: ["pasta:raw"], out: "pasta:pot", cook: 6, burn: 13.5 },
  { app: "pan", in: ["beef:chopped"], out: "beef:pan", cook: 5.5, burn: 12 },
  { app: "pan", in: ["pork:chopped"], out: "pork:pan", cook: 5.5, burn: 12 },
  { app: "pan", in: ["tomato:chopped"], out: "tomato:pan", cook: 4.8, burn: 11.5 },
  { app: "pan", in: ["mushroom:chopped"], out: "mushroom:pan", cook: 4.8, burn: 11.5 },
  { app: "pan", in: ["steak:raw"], out: "steak:pan", cook: 6.2, burn: 12 },
  { app: "pan", in: ["fish:chopped"], out: "fish:pan", cook: 5.2, burn: 11.5 },
  { app: "pan", in: ["shrimp:chopped"], out: "shrimp:pan", cook: 5, burn: 11.5 },
  { app: "pan", in: ["wagyu:chopped"], out: "wagyu:pan", cook: 5.8, burn: 11.5 },
  { app: "pan", in: ["egg:raw"], out: "egg:pan", cook: 4.2, burn: 11 },
  { app: "fryer", in: ["potato:chopped"], out: "potato:fryer", cook: 5, burn: 11.5 },
  { app: "fryer", in: ["pork:chopped"], out: "pork:fryer", cook: 5.5, burn: 12 },
  { app: "rice_cooker", in: ["rice:raw"], out: "rice:rice", cook: 5.5, burn: 14 },
  { app: "steamer", in: ["dough:raw", "pork:chopped", "cabbage:chopped"], out: "steamed_gyoza_done:steamer", cook: 6.5, burn: 14.5 },
  { app: "mixer", in: ["flour:raw", "egg:raw", "strawberry:chopped"], out: "berry_batter:mixed", cook: 4.5, burn: 9999 },
  { app: "oven", in: ["dough:raw", "tomato:chopped", "cheese:chopped"], out: "margherita_done:oven", cook: 7, burn: 13 },
  { app: "oven", in: ["dough:raw", "tomato:chopped", "cheese:chopped", "pepperoni:chopped", "mushroom:chopped"], out: "pepperoni_done:oven", cook: 7.5, burn: 13 },
  { app: "oven", in: ["berry_batter:mixed"], out: "berry_cake_done:oven", cook: 6.8, burn: 13 },
  { app: "pot", in: ["rice:raw", "beef:chopped", "onion:chopped"], out: "pho_bo_pot:pot", cook: 7.5, burn: 14 },
  { app: "fryer", in: ["shrimp:chopped", "flour:raw"], out: "shrimp_tempura_done:fryer", cook: 5.5, burn: 12 },
  { app: "pan", in: ["lobster:chopped", "butter:raw"], out: "butter_lobster_done:pan", cook: 6.2, burn: 12 },
  { app: "pan", in: ["rice:rice", "truffle:chopped", "butter:raw"], out: "truffle_risotto_done:pan", cook: 6.5, burn: 12 },
  { app: "mixer", in: ["flour:raw", "egg:raw", "chocolate:chopped"], out: "choco_batter:mixed", cook: 4.8, burn: 9999 },
  { app: "oven", in: ["choco_batter:mixed"], out: "choco_lava_done:oven", cook: 6.8, burn: 13 }
];

window.NB.RECIPES = {
  garden_salad: { id: "garden_salad", name: "Salad Vườn", pts: 35, time: 48, needs: ["lettuce:chopped", "tomato:chopped"], crates: ["lettuce", "tomato"], st: ["B"], hint: "Thái Xà lách + Cà chua → Đĩa" },
  deluxe_salad: { id: "deluxe_salad", name: "Salad Dưa Leo", pts: 48, time: 55, needs: ["lettuce:chopped", "tomato:chopped", "cucumber:chopped"], crates: ["lettuce", "tomato", "cucumber"], st: ["B"], hint: "Thái Xà lách + Cà chua + Dưa leo → Đĩa" },
  tomato_soup: { id: "tomato_soup", name: "Súp Cà Chua", pts: 55, time: 62, needs: ["tomato_soup_pot:pot"], crates: ["tomato"], st: ["B", "O"], hint: "3x Cà chua thái → Nồi(O) → Đĩa" },
  mushroom_onion_soup: { id: "mushroom_onion_soup", name: "Súp Nấm Hành", pts: 62, time: 65, needs: ["mushroom_onion_soup_pot:pot"], crates: ["mushroom", "onion"], st: ["B", "O"], hint: "2x Nấm thái + 1x Hành thái → Nồi(O) → Đĩa" },
  classic_burger: { id: "classic_burger", name: "Burger Phô Mai", pts: 65, time: 66, needs: ["bun:raw", "beef:pan", "cheese:chopped"], crates: ["bun", "beef", "cheese"], st: ["B", "A"], hint: "Bánh mì + Bò thái chiên(A) + Phô mai thái" },
  deluxe_burger_fries: { id: "deluxe_burger_fries", name: "Burger & Khoai", pts: 85, time: 78, needs: ["bun:raw", "beef:pan", "lettuce:chopped", "tomato:chopped", "potato:fryer"], crates: ["bun", "beef", "lettuce", "tomato", "potato"], st: ["B", "A", "Y"], hint: "Bánh + Bò(A) + Xà lách + Cà chua + Khoai(Y)" },
  street_taco: { id: "street_taco", name: "Taco Bò Phố", pts: 65, time: 64, needs: ["tortilla:raw", "beef:pan", "tomato:chopped", "cheese:chopped"], crates: ["tortilla", "beef", "tomato", "cheese"], st: ["B", "A"], hint: "Tortilla + Bò(A) + Cà chua + Phô mai thái" },
  salmon_sushi_roll: { id: "salmon_sushi_roll", name: "Sushi Cá Hồi", pts: 70, time: 68, needs: ["nori:raw", "rice:rice", "salmon:chopped", "cucumber:chopped"], crates: ["nori", "rice", "salmon", "cucumber"], st: ["B", "I"], hint: "Rong biển + Cơm(I) + Cá hồi + Dưa leo thái" },
  spicy_tonkotsu_ramen: { id: "spicy_tonkotsu_ramen", name: "Mì Ramen Heo", pts: 85, time: 78, needs: ["ramen:pot", "pork:pan", "scallion:chopped"], crates: ["ramen", "pork", "scallion"], st: ["B", "O", "A"], hint: "Ramen luộc(O) + Heo thái chiên(A) + Hành lá" },
  steamed_gyoza: { id: "steamed_gyoza", name: "Há Cảo Gyoza", pts: 68, time: 68, needs: ["steamed_gyoza_done:steamer"], crates: ["dough", "pork", "cabbage"], st: ["B", "M"], hint: "Bột + Heo thái + Bắp cải thái → Xửng hấp(M)" },
  margherita_pizza: { id: "margherita_pizza", name: "Pizza Margherita", pts: 78, time: 74, needs: ["margherita_done:oven"], crates: ["dough", "tomato", "cheese"], st: ["B", "V"], hint: "Bột + Cà chua + Phô mai thái → Lò gạch(V)" },
  pepperoni_truffle_pizza: { id: "pepperoni_truffle_pizza", name: "Pizza Pepperoni", pts: 95, time: 84, needs: ["pepperoni_done:oven"], crates: ["dough", "tomato", "cheese", "pepperoni", "mushroom"], st: ["B", "V"], hint: "Bột+Cà+Phô mai+Xúc xích+Nấm thái → Lò(V)" },
  pasta_bolognese: { id: "pasta_bolognese", name: "Mì Ý Sốt Bò", pts: 82, time: 76, needs: ["pasta:pot", "beef:pan", "tomato:pan"], crates: ["pasta", "beef", "tomato"], st: ["B", "O", "A"], hint: "Mì Ý(O) + Bò thái(A) + Cà chua thái(A)" },
  steak_frites: { id: "steak_frites", name: "Bít Tết Khoai", pts: 88, time: 75, needs: ["steak:pan", "potato:fryer", "mushroom:pan"], crates: ["steak", "potato", "mushroom"], st: ["B", "A", "Y"], hint: "Bít tết(A) + Khoai(Y) + Nấm thái(A)" },
  katsu_bento: { id: "katsu_bento", name: "Cơm Bento Katsu", pts: 92, time: 80, needs: ["rice:rice", "pork:fryer", "cabbage:chopped"], crates: ["rice", "pork", "cabbage"], st: ["B", "I", "Y"], hint: "Cơm(I) + Heo thái chiên ngập(Y) + Bắp cải" },
  seafood_platter: { id: "seafood_platter", name: "Hải Sản Nướng", pts: 92, time: 80, needs: ["fish:pan", "shrimp:pan", "potato:fryer"], crates: ["fish", "shrimp", "potato"], st: ["B", "A", "Y"], hint: "Cá thái(A) + Tôm thái(A) + Khoai(Y)" },
  berry_layer_cake: { id: "berry_layer_cake", name: "Bánh Kem Dâu", pts: 98, time: 86, needs: ["berry_cake_done:oven"], crates: ["flour", "egg", "strawberry"], st: ["B", "W", "V"], hint: "Bột mì+Trứng+Dâu thái → Trộn(W) → Lò(V)" },
  wagyu_fried_rice: { id: "wagyu_fried_rice", name: "Cơm Chiên Wagyu", pts: 108, time: 88, needs: ["rice:rice", "wagyu:pan", "egg:pan", "scallion:chopped"], crates: ["rice", "wagyu", "egg", "scallion"], st: ["B", "I", "A"], hint: "Cơm(I) + Wagyu(A) + Trứng(A) + Hành lá" },
  egg_benedict: { id: "egg_benedict", name: "Trứng Benedict", pts: 68, time: 66, needs: ["bun:raw", "egg:pan", "cheese:chopped", "butter:raw"], crates: ["bun", "egg", "cheese", "butter"], st: ["B", "A"], hint: "Bánh mì + Trứng áp chảo(A) + Phô mai thái + Bơ" },
  shrimp_tempura: { id: "shrimp_tempura", name: "Tôm Chiên Tempura", pts: 76, time: 72, needs: ["shrimp_tempura_done:fryer", "cabbage:chopped"], crates: ["shrimp", "flour", "cabbage"], st: ["B", "Y"], hint: "Tôm thái + Bột mì → Chiên(Y) + Bắp cải thái" },
  pho_bo: { id: "pho_bo", name: "Phở Bò Hà Nội", pts: 84, time: 76, needs: ["pho_bo_pot:pot", "herbs:chopped"], crates: ["rice", "beef", "onion", "herbs"], st: ["B", "O"], hint: "Gạo + Bò thái + Hành thái → Nồi(O) + Rau thơm thái" },
  butter_steak: { id: "butter_steak", name: "Bít Tết Bơ Thảo Mộc", pts: 92, time: 78, needs: ["steak:pan", "butter:raw", "potato:fryer", "herbs:chopped"], crates: ["steak", "butter", "potato", "herbs"], st: ["B", "A", "Y"], hint: "Bít tết(A) + Bơ + Khoai chiên(Y) + Rau thơm thái" },
  butter_lobster: { id: "butter_lobster", name: "Tôm Hùm Sốt Bơ", pts: 104, time: 84, needs: ["butter_lobster_done:pan", "herbs:chopped"], crates: ["lobster", "butter", "herbs"], st: ["B", "A"], hint: "Tôm hùm thái + Bơ → Áp chảo(A) + Rau thơm thái" },
  truffle_risotto: { id: "truffle_risotto", name: "Risotto Nấm Truffle", pts: 112, time: 88, needs: ["truffle_risotto_done:pan", "cheese:chopped"], crates: ["rice", "truffle", "butter", "cheese"], st: ["B", "I", "A"], hint: "Cơm(I) + Truffle thái + Bơ → Chảo(A) + Phô mai thái" },
  choco_lava_cake: { id: "choco_lava_cake", name: "Bánh Lava Sô-cô-la", pts: 106, time: 88, needs: ["choco_lava_done:oven", "strawberry:chopped"], crates: ["flour", "egg", "chocolate", "strawberry"], st: ["B", "W", "V"], hint: "Bột+Trứng+Sôcôla thái → Trộn(W) → Lò(V) + Dâu thái" }
};

window.NB.WORLDS = [
  {
    id: 1, name: "World 1: Cozy Bistro", color: "#f59e0b",
    flA: "#4a382c", flB: "#3f2f25",
    wallTop: "#5c4132", wallFront: "#34221a", wallTrim: "#d97706",
    counterTop: "#d6b896", counterEdge: "#b5916b", counterFront: "#5b3d2b",
    accent: "#fbbf24"
  },
  {
    id: 2, name: "World 2: Street Food Alley", color: "#ef4444",
    flA: "#2d3244", flB: "#252938",
    wallTop: "#3b4259", wallFront: "#1f2433", wallTrim: "#f97316",
    counterTop: "#94a3b8", counterEdge: "#64748b", counterFront: "#334155",
    accent: "#fb7185"
  },
  {
    id: 3, name: "World 3: Artisan Trattoria", color: "#10b981",
    flA: "#3c4b43", flB: "#313e37",
    wallTop: "#6d4637", wallFront: "#43281f", wallTrim: "#34d399",
    counterTop: "#e6dec8", counterEdge: "#c2b699", counterFront: "#5a4638",
    accent: "#34d399"
  },
  {
    id: 4, name: "World 4: Extreme Expeditions", color: "#3b82f6",
    flA: "#223147", flB: "#1b273a",
    wallTop: "#364c69", wallFront: "#1c2b3e", wallTrim: "#38bdf8",
    counterTop: "#93a5bc", counterEdge: "#647891", counterFront: "#2c3d52",
    accent: "#38bdf8"
  },
  {
    id: 5, name: "World 5: Neon Cyber-Kitchen", color: "#a855f7",
    flA: "#1b1530", flB: "#140f26",
    wallTop: "#2b224a", wallFront: "#130d24", wallTrim: "#c084fc",
    counterTop: "#3b4266", counterEdge: "#22d3ee", counterFront: "#191c33",
    accent: "#c084fc"
  }
];

window.NB.LEVELS = [
  { id: 1, world: 1, name: "Morning Prep", dur: 180, stars: [140, 260, 390], maxOrd: 3, ordInt: 16, dishes: ["garden_salad", "deluxe_salad"], layout: "open", tip: "Bếp mở khởi động: 1 người thái rau trên thớt (B), người kia xếp đĩa, giao món (S) và rửa đĩa ở bồn (K)." },
  { id: 2, world: 1, name: "Soup Kitchen", dur: 180, stars: [180, 320, 470], maxOrd: 3, ordInt: 15, dishes: ["tomato_soup", "mushroom_onion_soup"], layout: "open", extraSt: ["O", "O"], tip: "Cho 3 nguyên liệu thái vào Nồi (O)! Nếu cháy nhớ cầm Bình cứu hỏa (X) nhấn F dập ngay." },
  { id: 3, world: 1, name: "Burger Rush", dur: 180, stars: [210, 360, 530], maxOrd: 4, ordInt: 15, dishes: ["classic_burger", "garden_salad"], layout: "island", extraSt: ["A"], tip: "Đảo lắp ráp ở giữa: 1 người đứng bếp chiên thịt bò (A), 1 người làm Salad & lắp Burger." },
  { id: 4, world: 1, name: "Split Counter", dur: 195, stars: [230, 390, 560], maxOrd: 4, ordInt: 14, dishes: ["egg_benedict", "classic_burger"], layout: "split", extraSt: ["A"], tip: "Quầy ngăn đôi bếp! Đặt đồ lên quầy giữa hoặc bấm Q/J ném nguyên liệu qua cho đồng đội." },
  { id: 5, world: 1, name: "Bistro Boss Rush", dur: 210, stars: [300, 500, 720], maxOrd: 4, ordInt: 13, rushAt: 60, dishes: ["tomato_soup", "classic_burger", "deluxe_burger_fries"], layout: "island", extraSt: ["O", "A", "Y"], tip: "Chung kết World 1! Giới thiệu Nồi chiên dầu (Y) & đợt đơn dồn dập 60 giây cuối." },

  { id: 6, world: 2, name: "Taco Truck Crossing", dur: 195, stars: [250, 420, 620], maxOrd: 4, ordInt: 14, pedestrians: true, dishes: ["street_taco", "garden_salad"], layout: "crosswalk", extraSt: ["A"], tip: "Người đi bộ băng qua đường giữa đẩy lùi đầu bếp! Ném đồ qua đường để tối ưu tốc độ." },
  { id: 7, world: 2, name: "Conveyor Sushi Bar", dur: 195, stars: [270, 450, 660], maxOrd: 4, ordInt: 14, dishes: ["salmon_sushi_roll", "shrimp_tempura"], layout: "conveyor", extraSt: ["I", "Y"], tip: "Nấu gạo trong Nồi cơm (I) và đặt nguyên liệu lên băng chuyền chạy vòng giữa bếp!" },
  { id: 8, world: 2, name: "Ramen Express", dur: 210, stars: [310, 510, 730], maxOrd: 4, ordInt: 14, dishes: ["spicy_tonkotsu_ramen", "steamed_gyoza"], layout: "corridor", extraSt: ["O", "A", "M"], tip: "Hành lang hẹp đòi hỏi phân khu rõ ràng & tận dụng Dash (Shift) linh hoạt." },
  { id: 9, world: 2, name: "Dual Kitchen Bridge", dur: 210, stars: [290, 480, 700], maxOrd: 4, ordInt: 14, bridgeCycle: [12, 6], dishes: ["street_taco", "salmon_sushi_roll"], layout: "bridge", extraSt: ["A", "I"], tip: "Cầu rút (=) mở đóng định kỳ (cảnh báo vàng trước 3s). Nguyên liệu ném qua kênh nước được!" },
  { id: 10, world: 2, name: "Night Market Chaos", dur: 225, stars: [370, 600, 860], maxOrd: 5, ordInt: 12, rushAt: 60, dishes: ["pho_bo", "spicy_tonkotsu_ramen", "shrimp_tempura"], layout: "conveyor", extraSt: ["O", "A", "Y"], tip: "Chung kết World 2! Chợ đêm 3 phương pháp nấu kết hợp băng chuyền & Rush Wave." },

  { id: 11, world: 3, name: "Brick Oven Basics", dur: 195, stars: [290, 480, 700], maxOrd: 4, ordInt: 14, dishes: ["margherita_pizza", "pepperoni_truffle_pizza"], layout: "island", extraSt: ["V", "V"], tip: "Lò gạch (V): Cho Bột+Cà+Phô mai rồi bấm F nướng Margherita, hoặc thêm Xúc xích+Nấm để tự nướng Pizza Pepperoni!" },
  { id: 12, world: 3, name: "Pasta & Pho Fresca", dur: 210, stars: [310, 520, 760], maxOrd: 4, ordInt: 13, dishes: ["pasta_bolognese", "pho_bo"], layout: "open", extraSt: ["O", "O", "A", "A"], tip: "Luộc Mì Ý & Súp trong Nồi (O) song song chiên Bò & Cà chua thái trên Chảo (A)." },
  { id: 13, world: 3, name: "Rotating Dining Floor", dur: 210, stars: [330, 550, 790], maxOrd: 4, ordInt: 13, rotateInterval: 16, dishes: ["margherita_pizza", "steak_frites"], layout: "rotate", extraSt: ["V", "A", "Y"], tip: "Đảo bếp trung tâm xoay 90° sau mỗi 16 giây — chú ý chọn đúng hướng tiếp cận trạm nấu!" },
  { id: 14, world: 3, name: "Slippery Oil & Flame", dur: 210, stars: [340, 570, 810], maxOrd: 4, ordInt: 13, fastFire: true, dishes: ["butter_steak", "pasta_bolognese"], layout: "oil", extraSt: ["O", "A", "A", "Y"], tip: "Sàn loang dầu (vàng hổ phách) gây trượt quán tính & lửa cháy lan nhanh gấp đôi!" },
  { id: 15, world: 3, name: "Grand Trattoria Gala", dur: 225, stars: [410, 660, 940], maxOrd: 5, ordInt: 12, vipChance: 0.30, dishes: ["pepperoni_truffle_pizza", "pasta_bolognese", "berry_layer_cake"], layout: "island", extraSt: ["O", "A", "V", "W"], tip: "Chung kết World 3! Máy trộn (W) tạo bột Bánh Dâu rồi nướng Lò (V). Đơn VIP Vàng thưởng x2!" },

  { id: 16, world: 4, name: "Bullet Train Galley", dur: 210, stars: [350, 580, 840], maxOrd: 4, ordInt: 13, bridgeCycle: [14, 8], dishes: ["katsu_bento", "salmon_sushi_roll"], layout: "bridge", extraSt: ["I", "Y"], tip: "Hai toa tàu tách rời 8 giây mỗi 14 giây! Chuẩn bị sẵn nguyên liệu trên toa trước khi tách." },
  { id: 17, world: 4, name: "Pirate Ship Deck", dur: 210, stars: [370, 610, 870], maxOrd: 4, ordInt: 13, shipTilt: 13, dishes: ["seafood_platter", "butter_lobster"], layout: "rails", extraSt: ["O", "A", "A", "Y"], tip: "Boong tàu nghiêng mỗi 13 giây làm 2 xe đẩy quầy trượt qua lại trên đường ray!" },
  { id: 18, world: 4, name: "Portal Bakery", dur: 225, stars: [390, 640, 920], maxOrd: 5, ordInt: 12, dishes: ["berry_layer_cake", "choco_lava_cake"], layout: "portals3", extraSt: ["W", "V", "V"], tip: "Cổng Xanh ( ) và Cổng Cam [ ] nối 3 hòn đảo tách biệt — dịch chuyển cả đầu bếp lẫn đồ ném!" },
  { id: 19, world: 4, name: "Volcano Teppanyaki", dur: 225, stars: [410, 680, 960], maxOrd: 5, ordInt: 12, burnMult: 1.25, bridgeCycle: [13, 7], dishes: ["wagyu_fried_rice", "butter_lobster", "butter_steak"], layout: "bridge", extraSt: ["I", "A", "A", "Y"], tip: "Nhiệt núi lửa làm chảo cháy nhanh hơn 25% + khe dung nham đóng mở chia cắt bếp!" },
  { id: 20, world: 4, name: "Skyscraper Elevator", dur: 240, stars: [450, 740, 1060], maxOrd: 5, ordInt: 12, vipChance: 0.25, switchMode: "bridge", dishes: ["deluxe_burger_fries", "katsu_bento", "berry_layer_cake"], layout: "switch_bridge", extraSt: ["A", "Y", "I", "W", "V"], tip: "Chung kết World 4! Nhấn F lên Công tắc (!) hai bên để đóng/mở cầu thang máy nối hai tháp." },

  { id: 21, world: 5, name: "Conveyor Matrix", dur: 225, stars: [450, 740, 1060], maxOrd: 5, ordInt: 11, switchMode: "conveyor", dishes: ["truffle_risotto", "steamed_gyoza", "wagyu_fried_rice"], layout: "conveyor_sw", extraSt: ["O", "I", "A", "A", "M"], tip: "Nhấn F vào Công tắc (!) để đảo chiều toàn bộ ma trận băng chuyền tốc độ cao!" },
  { id: 22, world: 5, name: "Blackout Bistro", dur: 225, stars: [450, 740, 1060], maxOrd: 5, ordInt: 11, blackoutInterval: 28, switchMode: "breaker", dishes: ["egg_benedict", "butter_steak", "pho_bo"], layout: "blackout", extraSt: ["O", "A", "A", "Y"], tip: "Mất điện mỗi 28s! Chỉ thấy qua đèn pha đội đầu — chạy tới Cầu dao (!) bấm F khôi phục điện." },
  { id: 23, world: 5, name: "Zero-G Space Station", dur: 240, stars: [490, 800, 1140], maxOrd: 5, ordInt: 11, bridgeCycle: [12, 6], dishes: ["deluxe_burger_fries", "pepperoni_truffle_pizza", "spicy_tonkotsu_ramen"], layout: "zerog", extraSt: ["O", "A", "Y", "V"], tip: "Sàn không trọng lực trượt quán tính + Cổng dịch chuyển + Cửa khoang áp suất đóng mở!" },
  { id: 24, world: 5, name: "Clockwork Grand Kitchen", dur: 240, stars: [530, 860, 1220], maxOrd: 6, ordInt: 10, vipChance: 0.30, rotateInterval: 16, dishes: ["truffle_risotto", "butter_lobster", "choco_lava_cake", "berry_layer_cake"], layout: "clockwork", extraSt: ["I", "O", "A", "A", "Y", "W", "V"], tip: "Thử thách áp chót: 4 món cao cấp, đảo giữa xoay 90°, cổng dịch chuyển & 2 bồn rửa!" },
  {
    id: 25, world: 5, name: "Iron Chef Gauntlet", dur: 270, stars: [650, 1050, 1500], maxOrd: 6, ordInt: 9, vipChance: 0.35,
    bossActs: [
      { from: 270, to: 180, title: "HỒI 1: KHAI VỊ (Salad & Súp)", dishes: ["garden_salad", "tomato_soup"] },
      { from: 180, to: 90, title: "HỒI 2: MÓN CHÍNH (Burger, Ramen, Pizza, Wagyu)", dishes: ["deluxe_burger_fries", "spicy_tonkotsu_ramen", "pepperoni_truffle_pizza", "wagyu_fried_rice"] },
      { from: 90, to: 0, title: "HỒI 3: ĐẠI TIỆC MICHELIN VIP", dishes: ["truffle_risotto", "butter_lobster", "wagyu_fried_rice", "choco_lava_cake"] }
    ],
    dishes: ["garden_salad", "tomato_soup", "deluxe_burger_fries", "spicy_tonkotsu_ramen", "pepperoni_truffle_pizza", "wagyu_fried_rice", "truffle_risotto", "butter_lobster", "choco_lava_cake"],
    layout: "boss", extraSt: ["O", "O", "A", "A", "Y", "I", "W", "V", "V"],
    tip: "TRÙM CUỐI 4p30s! Biến hình 3 Hồi từ Khai vị → Món chính → Đại tiệc VIP. Đạt 1500 điểm nhận Cúp Vàng!"
  }
];

window.NB.sameSet = function (a, b) {
  if (a.length !== b.length) return false;
  const sa = a.slice().sort(), sb = b.slice().sort();
  return sa.every((v, i) => v === sb[i]);
};

window.NB.isSubSet = function (sub, sup) {
  if (sub.length > sup.length) return false;
  const m = {};
  sup.forEach(x => { m[x] = (m[x] || 0) + 1; });
  for (const x of sub) {
    if (!m[x]) return false;
    m[x]--;
  }
  return true;
};

window.NB.buildLevelGrid = function (lvl) {
  const neededCrates = [];
  const neededSt = new Set();
  lvl.dishes.forEach(did => {
    const r = window.NB.RECIPES[did];
    r.crates.forEach(c => { if (!neededCrates.includes(c)) neededCrates.push(c); });
    r.st.forEach(s => neededSt.add(s));
  });

  const W = lvl.layout === 'boss' ? 24 : (neededCrates.length > 9 || lvl.layout === 'portals3' ? 18 : 16);
  const H = lvl.layout === 'boss' ? 11 : 10;
  const g = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1) ? '#' : '.')
  );

  let p1 = { x: 3.5, y: 3.5 }, p2 = { x: W - 4.5, y: H - 3.5 };
  const midX = Math.floor(W / 2), midY = Math.floor(H / 2);

  if (lvl.layout === 'island') {
    for (let x = midX - 2; x <= midX + 1; x++) g[midY][x] = 'C';
  } else if (lvl.layout === 'split') {
    for (let y = 1; y < H - 1; y++) g[y][midX] = 'C';
    p1 = { x: 3.5, y: midY + 0.5 }; p2 = { x: W - 3.5, y: midY + 0.5 };
  } else if (lvl.layout === 'crosswalk') {
    for (let y = 1; y < H - 1; y++) { g[y][midX - 1] = ':'; g[y][midX] = ':'; }
    p1 = { x: 3.5, y: midY + 0.5 }; p2 = { x: W - 3.5, y: midY + 0.5 };
  } else if (lvl.layout === 'conveyor' || lvl.layout === 'conveyor_sw') {
    for (let x = 4; x <= W - 5; x++) { g[3][x] = '>'; g[H - 4][x] = '<'; }
    if (lvl.layout === 'conveyor_sw') g[midY][midX] = '!';
  } else if (lvl.layout === 'corridor') {
    for (let y = 2; y <= H - 3; y++) if (y !== midY) g[y][midX - 2] = '#';
    for (let x = midX + 1; x <= W - 4; x++) g[midY][x] = 'C';
  } else if (lvl.layout === 'bridge' || lvl.layout === 'switch_bridge') {
    for (let y = 1; y < H - 1; y++) g[y][midX] = (y >= midY - 1 && y <= midY + 1) ? '=' : '~';
    if (lvl.layout === 'switch_bridge') { g[midY][midX - 1] = '!'; g[midY][midX + 1] = '!'; }
    p1 = { x: 3.5, y: midY + 0.5 }; p2 = { x: W - 3.5, y: midY + 0.5 };
  } else if (lvl.layout === 'rotate' || lvl.layout === 'clockwork') {
    g[midY - 1][midX - 1] = 'C'; g[midY - 1][midX] = 'C'; g[midY - 1][midX + 1] = 'C';
    g[midY][midX - 1] = 'C'; g[midY][midX + 1] = 'C';
    g[midY + 1][midX - 1] = 'C'; g[midY + 1][midX] = 'C'; g[midY + 1][midX + 1] = 'C';
    if (lvl.layout === 'clockwork') { g[2][3] = '('; g[2][W - 4] = ')'; }
  } else if (lvl.layout === 'oil') {
    for (let y = 2; y < H - 2; y++) for (let x = 4; x < W - 4; x++) g[y][x] = 'o';
    g[midY][midX - 1] = 'C'; g[midY][midX] = 'C';
  } else if (lvl.layout === 'rails') {
    for (let x = 4; x <= W - 5; x++) { g[3][x] = 'D'; g[H - 4][x] = 'D'; }
  } else if (lvl.layout === 'portals3') {
    const c1 = Math.floor(W / 3), c2 = Math.floor(2 * W / 3);
    for (let y = 1; y < H - 1; y++) { g[y][c1] = '~'; g[y][c2] = '~'; }
    g[midY][c1 - 1] = '('; g[midY][c1 + 1] = ')';
    g[midY][c2 - 1] = '['; g[midY][c2 + 1] = ']';
    p1 = { x: 2.5, y: 2.5 }; p2 = { x: c1 + 2.5, y: 2.5 };
  } else if (lvl.layout === 'blackout') {
    g[midY][midX] = '!';
    g[midY][midX - 2] = 'C'; g[midY][midX + 2] = 'C';
  } else if (lvl.layout === 'zerog') {
    for (let y = 1; y < H - 1; y++) {
      g[y][midX - 1] = 'o'; g[y][midX + 1] = 'o';
      g[y][midX] = (y >= midY - 1 && y <= midY) ? '=' : '~';
    }
    g[2][midX - 2] = '('; g[2][midX + 2] = ')';
    p1 = { x: 3.5, y: midY + 0.5 }; p2 = { x: W - 3.5, y: midY + 0.5 };
  } else if (lvl.layout === 'boss') {
    for (let x = 4; x <= W - 5; x++) { g[3][x] = '>'; g[H - 4][x] = '<'; }
    g[2][4] = '('; g[2][W - 5] = ')';
    p1 = { x: 3.5, y: midY + 0.5 }; p2 = { x: W - 4.5, y: midY + 0.5 };
  }

  const appList = [];
  const baseSt = Array.from(neededSt).filter(s => s !== 'B');
  baseSt.forEach(s => appList.push(s));
  (lvl.extraSt || []).forEach(s => { if (s !== 'B' && appList.filter(x => x === s).length < 2) appList.push(s); });
  if (appList.some(s => 'OAYIMV'.includes(s))) appList.push('X');

  const validTopX = [];
  const startX = lvl.layout === 'split' ? midX + 1 : 1;
  for (let x = startX; x < W - 1; x++) {
    if (g[1][x] !== '~' && g[1][x] !== '#' && g[1][x] !== 'C') validTopX.push(x);
  }
  const step = (appList.length * 2 <= validTopX.length && lvl.layout !== 'split') ? 2 : 1;
  let placed = 0;
  for (let i = 0; i < validTopX.length && placed < appList.length; i += step) {
    g[0][validTopX[i]] = appList[placed++];
  }
  for (let i = 0; i < validTopX.length && placed < appList.length; i++) {
    const x = validTopX[i];
    if (g[0][x] === '#') g[0][x] = appList[placed++];
  }

  let ry = 1;
  ['P', 'P', 'P', 'P', 'S', 'S', 'C'].forEach(ch => {
    if (ry < H - 1) { g[ry][W - 1] = ch; ry++; }
  });

  g[2][0] = 'B'; g[4][0] = 'B'; if (H >= 9) g[6][0] = 'B'; g[H - 2][0] = 'T';
  g[H - 1][W - 3] = 'R'; g[H - 1][W - 5] = 'K';
  if (lvl.id >= 24) g[H - 1][W - 6] = 'K';

  const cratePositions = {};
  const perimeterSlots = [];
  for (let y = 1; y < H - 1; y++) if (g[y][0] === '#') perimeterSlots.push([0, y]);
  for (let x = 1; x < W - 1; x++) if (g[H - 1][x] === '#' && g[H - 2][x] !== '~' && g[H - 2][x] !== 'C') perimeterSlots.push([x, H - 1]);
  for (let x = 1; x < W - 1; x++) if (g[0][x] === '#' && g[1][x] !== '~' && g[1][x] !== 'C') perimeterSlots.push([x, 0]);
  for (let y = 1; y < H - 1; y++) if (g[y][W - 1] === '#') perimeterSlots.push([W - 1, y]);

  neededCrates.forEach((cid, i) => {
    const slot = perimeterSlots[i];
    if (slot) { g[slot[1]][slot[0]] = '?'; cratePositions[slot[0] + ',' + slot[1]] = cid; }
  });

  for (let x = 2; x < W - 2; x += 3) if (g[0][x] === '#' && g[1][x] !== '~' && g[1][x] !== 'C') g[0][x] = 'C';

  return { W, H, grid: g, cratePositions, p1, p2 };
};
