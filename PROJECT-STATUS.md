# Little Paws Town: tình hình dự án

Cập nhật: 24/12/2026

## Tóm tắt

Game đã dựng đủ nội dung: 8 chương, 10 cư dân và các hoạt động trồng trọt, nấu ăn, câu cá,
bán hàng, trang trí. Cả 8 chương đã được máy chơi thử tới lúc thắng. Người thật chưa chơi liền mạch, và game
chưa được thử trên điện thoại thật. Game chưa nộp duyệt trên Falcon.

## Đã làm xong

**Lối chơi**
- Trồng, tưới và thu hoạch 4 loại cây: cà rốt, dâu, lúa mì, bí ngô.
- Nấu 4 món (mứt, bánh cà rốt, súp cá, bánh bí ngô) và câu 3 loại cá, mỗi việc có mini game riêng.
- Bày bán ở quầy, giao đơn hàng, trò chuyện và tặng quà để tăng tim với cư dân.
- 3 nghề để chọn (nông dân, thợ bánh, người câu cá), 4 loại nâng cấp, 16 món trang trí.
- Bản đồ: xem mình đang ở đâu, chạm vào một nơi để tự đi tới. Đường dài thì mèo chạy nhanh hơn.
- Tự lưu tiến trình; có thể chơi lại chương từ đầu.

**Hình ảnh**
- Thị trấn 3D dựng bằng Blender, ánh sáng ban ngày.
- Bản đồ rộng 84 × 46 m, có 5 vùng mới quanh thị trấn: vườn táo, đồng oải hương, đồi thả diều, hồ sen, trại rừng thông.
  Các vùng này hiện để dạo chơi và đặt đồ trang trí, chưa có hoạt động riêng.
- Tông tươi sáng kiểu đồng cỏ: cỏ dày, 6 loại hoa mọc thành mảng màu, lối đi lát đá, bướm và cánh hoa bay.
- Nắng ấm và bóng xanh mát; mặt nước kiểu tranh vẽ với viền bọt trắng.
- Đồ mới: 9 biển tên địa điểm, cổng hoa, picnic, gốc cây, nhà chim, cột mốc, chong chóng, 5 con diều, đá phủ rêu.
- Góc màn hình màu kem, vòng hoa dưới tên chương.
- Dàn nhân vật mới: mèo (người chơi) và 10 cư dân, mỗi con có dáng, màu mắt và trang phục riêng, biết chớp mắt; tất cả
  trừ ếch có đuôi cử động.
- Dàn nhân vật đầu tiên vẫn được giữ: thêm `?folk=old` vào địa chỉ để xem.

**Kỹ thuật**
- Đã nối Falcon SDK: lưu game và ghi nhận chơi / thắng / thua từng chương.
- Đã sửa lỗi chạm vào cư dân phải ấn giữ mới nói chuyện được.
- Mã nguồn chia thành 14 module gameplay độc lập, có công cụ tự kiểm tra ranh giới (xem `ARCHITECTURE.md`).
- Đã sửa lỗi khách không mua được khi người chơi đứng ngay trước quầy.

## 8 chương

| # | Tên | Nội dung chính |
|---|---|---|
| 1 | First sprouts | Thu hoạch cà rốt, bán ở quầy |
| 2 | Open for business | Giao đơn hàng, trồng dâu |
| 3 | The smell of jam | Mở bếp, nấu và bán món đã nấu |
| 4 | By the pond | Câu cá, chọn nghề |
| 5 | A place of my own | Trang trí, mua nâng cấp |
| 6 | Good neighbours | Kết thân với cư dân, giao đơn |
| 7 | Golden fields | Trồng bí ngô, làm bánh bí ngô |
| 8 | The town fair | Hội chợ: bán hàng và giao đơn số lượng lớn |

## Kết quả kiểm tra

| Hạng mục | Kết quả |
|---|---|
| 8 chương, máy tự chơi (tăng tốc cây lớn, thêm tiền và nguyên liệu) | Đạt, thắng được cả 8 |
| Nấu ăn, câu cá, mua nâng cấp, chọn nghề, trang trí, giao đơn, tặng quà | Đạt |
| Chơi lại chương, lưu và mở lại, đọc save của bản đầu | Đạt |
| Tắt lần lượt từng module (trừ `chapters`), cố tình làm hỏng một module | Phần còn lại vẫn chạy |
| Chạm để nói chuyện và mở cửa hàng (màn hình cảm ứng giả lập) | Đạt 7/7 trường hợp |
| Tốc độ | Khoảng 60 hình/giây trên máy tính phát triển. Cảnh nặng nhất khoảng 1,06 triệu tam giác, vẽ mất khoảng 2 ms; máy yếu tự giảm độ nét và bớt cỏ hoa |
| Dung lượng bản build | 6,2 MB, khoảng 2,9 MB khi nén gzip |
| Người thật chơi liền mạch 8 chương | **Chưa làm** |
| Điện thoại thật | **Chưa làm** |

## Việc còn lại

1. Thử trên điện thoại thật: tốc độ, độ nóng máy, thao tác chạm, cả màn dọc lẫn màn ngang.
2. Cho người thật chơi liền mạch 8 chương để chỉnh độ khó, giá cả và thời gian chờ.
3. Nghĩ hoạt động cho các vùng mới (hái táo, câu cá ở hồ sen, hái oải hương).
4. Chạy bước chuẩn bị nộp trong Falcon IDE, rồi bấm Submit.

**Chưa có trong game:** quảng cáo, cửa hàng nạp tiền, mạng chơi. Các phần này chỉ làm khi có yêu cầu.

## Lưu ý

- Bản build nặng thêm khoảng 1,4 MB vì chứa cả hai dàn nhân vật. Khi chốt dùng dàn mới, có thể bỏ dàn cũ khỏi bản phát
  hành để giảm bớt, còn file gốc vẫn giữ.
- Bản lưu trên Google Drive (`LitllePawsTown`) là bản chép tay, không tự đồng bộ với thư mục dự án.

## Tìm ở đâu

| Cần gì | Ở đâu |
|---|---|
| Chạy thử | `npm run dev`; thêm `?level=N` để vào thẳng một chương |
| Bản build | `npm run build`, ra `dist/index.html` |
| Bản chơi thử trên web | https://lamdx22.github.io/LittlePawsTown/ (nhánh `gh-pages`, chỉ chứa bản build) |
| Thêm, sửa gameplay và số liệu | `ARCHITECTURE.md` chỉ rõ từng file |
| Nhân vật mới | `tools/art/build_folk.py`, `src/assets/folk.glb` |
| Thị trấn và nhân vật cũ | `tools/art/build_town.py`, `src/assets/town.glb` |
| Giải thích mã nguồn | `README.md` |
