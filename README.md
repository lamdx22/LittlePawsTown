# Little Paws Town

Chọn một trong sáu nhân vật (mèo, cún, thỏ, gấu trúc, gấu trúc đỏ, hamster) rồi về sống ở thị trấn của ông: làm nông trại riêng (trồng cây, nuôi gà, ong, bò, dựng chuồng trại và cối xay gió), bán hàng ở quầy, làm ca
ở quầy trà, xe hoa, bàn bánh, kết thân với hàng xóm. Thị trấn có ngày và đêm, ngoài trời có đá bóng, bắt bướm, lửa trại, pháo hoa, trốn tìm. 12 chương, chơi được cả màn dọc lẫn màn ngang. Tình hình hiện tại: [PROJECT-STATUS.md](PROJECT-STATUS.md).

Game web của Falcon, khung chuẩn: Vite + TypeScript + `@falcongames/game-client-sdk`.

```bash
npm install
npm run dev      # hoặc mở Preview trong Falcon IDE
npm run build    # dist/index.html, một tệp duy nhất

npm install --prefix tests   # một lần trên mỗi máy, trước lần chạy test đầu tiên
npm test                     # robot tự chơi thử game; cách chạy từng phần: mục "Bộ test" trong ARCHITECTURE.md
```

- `src/game.ts` thực hiện hợp đồng `FalconGame`; `registerFalconGame` (trong `src/falcon-game.ts`)
  tự nối phần LUÔN BẬT của SDK: bridge với shell app, save (`userData`) và analytics `log_level`.
- Các tính năng tuỳ chọn (quảng cáo, shop/IAP, lives, remove-ads, booster) KHÔNG dựng sẵn: khi cần, game tự
  làm UI theo design riêng và gọi SDK (`SDK.ads.*`, `SDK.shop.*`, …). Xem `CLAUDE.md`: file đó hướng dẫn
  AI làm đúng cách khi bạn nhờ nó viết.
- Lúc Submit, công tắc shop/ads trên CMS quyết định module nào bật trong bản phát hành; IDE kiểm chứng
  bản build trong trình duyệt thật trước khi gửi.
- `gameId` của SDK KHÔNG nằm trong source: lúc Publish, Falcon IDE đặt nó bằng **package name** của game
  (`VITE_FALCON_GAME_ID`). Lúc develop nó là `dev`.
- Game có tiếng Anh và tiếng Việt. Cách dịch một câu mới: mục "Ngôn ngữ" trong [ARCHITECTURE.md](ARCHITECTURE.md).
- Hướng màn hình của game (`"orientation"`) đặt trong `.falcon/sdk-config.json`.

## Model 3D

Toàn bộ model do script Blender trong `tools/art/` dựng, tô bằng màu đỉnh, không dùng texture. Thị trấn cũ: `tools/art/build_town.py`.
Chạy script trong Blender (`blender --background --python tools/art/build_town.py`), rồi `npm run art:pack` để nén
kết quả thành `src/assets/town.glb`.

Thành phố (nhà, tàu, xe, khinh khí cầu, thuyền) nằm ở `tools/art/build_city.py`; nén bằng `npm run art:pack-city`
thành `src/assets/city.glb`.

Đồ dùng trong các ca làm và cảnh diễn (quầy trà, hoa, bánh, sân ga, buổi sáng đầu tiên) nằm ở `tools/art/build_shop.py`;
nén bằng `npm run art:pack-shop` thành `src/assets/shop.glb`.

Đồ trong vườn (viền hoa, chậu cây, bồn nước, dây phơi) nằm ở `tools/art/build_garden.py`, được `build_city.py` gọi.

Căn phòng của mèo nằm ở `tools/art/build_room.py`; nén bằng `npm run art:pack-room` thành `src/assets/room.glb`.

Nông trại (chuồng gà, chuồng bò, tháp nước, cổng, gà, bò, trứng, mật ong, táo, sữa…) và nhà mèo ở ba cỡ lớn hơn nằm ở `tools/art/build_farm.py`;
nén bằng `npm run art:pack-farm` thành `src/assets/farm.glb`.

Dàn nhân vật hiện tại (12 con vật, mắt và đuôi là phần rời để chớp mắt, vẫy đuôi) nằm ở `tools/art/build_folk.py`;
nén bằng `npm run art:pack-folk` thành `src/assets/folk.glb`. Dàn nhân vật đầu tiên vẫn còn nguyên trong
`build_town.py` và `town.glb`: mở game với `?folk=old` để xem lại.

Đồ của các trò chơi ngoài trời (bóng, khung thành, vợt, bướm, vòng hoa, củi, kẹo dẻo, pháo hoa) nằm ở `tools/art/build_play.py`;
nén bằng `npm run art:pack-play` thành `src/assets/play.glb`.

Trước khi nén, mỗi lệnh `art:pack` chạy `tools/art/lift.mjs`: hai mặt nằm trùng khít nhau sẽ nhấp nháy khi camera di chuyển, nên công cụ nhấc một mặt lên vài mm.
Xem trước mà không sửa gì: `node tools/art/lift.mjs --look town`.

Năm nhân vật nữa để người chơi chọn (cún, thỏ cụp tai, gấu trúc, gấu trúc đỏ, hamster) nằm ở `tools/art/build_heroes.py`, dùng lại các hàm của `build_folk.py`;
nén bằng `npm run art:pack-heroes` thành `src/assets/heroes.glb`.

## Code nằm ở đâu

Mỗi gameplay (trồng trọt, công trình nông trại, xây thêm nhà, quầy hàng, quầy trà, bó hoa, làm bánh, câu cá, lửa trại, trốn tìm, tàu hoả, cốt truyện, trang "Today"…)
là một module riêng trong `src/modules/`, chạy trên phần chung `src/core/` và `src/town/`. Cách thêm, sửa, bỏ một phần: xem [ARCHITECTURE.md](ARCHITECTURE.md).
