# Little Paws Town

Game web của Falcon, khung chuẩn: Vite + TypeScript + `@falcongames/game-client-sdk`.

```bash
npm install
npm run dev      # hoặc mở Preview trong Falcon IDE
npm run build    # dist/index.html, một tệp duy nhất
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
- Hướng màn hình của game (`"orientation"`) đặt trong `.falcon/sdk-config.json`.

## Model 3D

Toàn bộ model do một script Blender dựng: `tools/art/build_town.py`, tô bằng màu đỉnh, không dùng texture.
Chạy script trong Blender (`blender --background --python tools/art/build_town.py`), rồi `npm run art:pack` để nén
kết quả thành `src/assets/town.glb`.

Dàn nhân vật hiện tại (11 con vật, mắt và đuôi là phần rời để chớp mắt, vẫy đuôi) nằm ở `tools/art/build_folk.py`;
nén bằng `npm run art:pack-folk` thành `src/assets/folk.glb`. Dàn nhân vật đầu tiên vẫn còn nguyên trong
`build_town.py` và `town.glb`: mở game với `?folk=old` để xem lại.

## Code nằm ở đâu

- `src/data.ts`: hàng hoá, giá, cây trồng, công thức, cư dân, nâng cấp và 8 chương. Cân bằng game ở đây.
- `src/game.ts`: vòng lặp, người chơi, điều khiển, HUD và hợp đồng `FalconGame`.
- `src/folk.ts`: cư dân, đơn hàng, khách mua; `src/minigames.ts`: khuấy nồi và kéo cá; `src/panels.ts`: các bảng.
- `src/world.ts`: mặt đất, bố cục, va chạm, ánh sáng; `src/state.ts`: dữ liệu lưu.
