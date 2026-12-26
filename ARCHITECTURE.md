# Cấu trúc của game

Mỗi gameplay là một **module** nằm riêng trong `src/modules/<tên>/`. Module không gọi thẳng nhau, nên sửa hoặc bỏ một
module không làm hỏng module khác.

```
src/
  game.ts          ghép game lại và nối với Falcon SDK
  core/            máy móc chung: vòng lặp, camera, điều khiển, lưu game, âm thanh, giao diện, lời thoại, bản đồ
  town/            luật chung của thị trấn: hàng hoá, túi đồ, cư dân, độ thân, ngày chơi, và các "ổ cắm" (slots.ts)
  modules/         từng gameplay; index.ts là danh sách module đang bật
```

Chiều phụ thuộc chỉ đi một hướng: `modules` → `town` → `core`. `npm run check` (chạy sẵn trong `npm run build`) kiểm tra bốn thứ:

- `tools/check-modules.mjs`: báo lỗi nếu một file gọi sai chiều hoặc một module gọi thẳng module khác.
- `tools/check-traffic.mjs`: cho xe chạy thử nửa giờ (tính nhanh, mất vài giây), báo lỗi nếu có xe ra khỏi đường, chạm xe khác hoặc
  bị kẹt; thuyền và đàn vịt cũng phải tránh nhau.
- `tools/check-words.mjs`: câu nào người chơi đọc được cũng phải có bản tiếng Việt (xem "Ngôn ngữ").
- `tsc`: kiểm tra kiểu dữ liệu.

## Các module

| Module | Làm gì | Chỉnh số liệu ở |
|---|---|---|
| `home` | căn phòng của mèo, vào từ cửa nhà trong vườn ("Go inside"): đi lại, xem đồ, pha trà, ra cửa | `home/plan.ts` (đồ đạc, chỗ đứng, camera) |
| `farm` | trồng, tưới, thu hoạch | `farm/data.ts` |
| `stall` | quầy hàng, khách mua | `stall/data.ts` |
| `kitchen` | nấu ăn, mini game khuấy nồi | `kitchen/data.ts` |
| `fishing` | câu cá, mini game kéo cá | `fishing/data.ts` |
| `decor` | trang trí thị trấn | `decor/data.ts` |
| `neighbours` | trò chuyện, tặng quà | `town/people.ts` |
| `routines` | việc hằng ngày của mười hàng xóm: ai làm gì, ở đâu, buổi nào; tối thì nghỉ trên ghế, ở quán | `routines/data.ts` |
| `orders` | đơn hàng của cư dân (cần `neighbours`) | `orders/index.ts` |
| `store` | cửa hàng của Bruno | mỗi module tự khai món mình bán |
| `upgrades` | thẻ nâng cấp (cần `store`) | module nào được nâng cấp thì khai ở đó |
| `welcome` | màn chào mừng, chỉ hiện một lần với người chơi mới | `welcome/index.ts` |
| `trade` | buổi sáng đầu tiên: nhận chìa khoá, làm thử nghề mặc định (hoặc chọn một nghề, khi `START` là `null`); đổi nghề ở cửa hàng (cần `store`) | `trade/data.ts`; các màn làm thử ở `trade/morning.ts` |
| `tea` | ca làm ở quầy trà: pha đúng ly khách gọi | `tea/data.ts` |
| `flowers` | ca làm ở xe hoa: bó hoa, thắt nơ, viết thiệp | `flowers/data.ts` |
| `cake` | ca làm ở bàn bánh: đánh bột, nướng, phết kem, trang trí | `cake/data.ts` |
| `reunion` | chuyến tàu bốn giờ: đón mẹ của Pip, hai cách chơi, chụp ảnh | `reunion/data.ts` |
| `memories` | sổ kỷ niệm: tấm ảnh, các bó hoa và chiếc bánh đã làm | đọc từ `town/made.ts` |
| `chapters` | 12 chương, mục tiêu, thắng / chơi lại | `chapters/data.ts` |
| `map` | bản đồ nhỏ ở góc màn hình (`map/mini.ts`) và bản đồ lớn, chạm để đi tới | `core/map.ts`; cách vẽ bản đồ nhỏ ở `map/plan.ts` |
| `story` | kịch bản: cảnh thoại, thư của ông, nhật ký | `story/data.ts` |
| `guide` | nhiệm vụ khởi đầu có thưởng, mẹo hướng dẫn từng bước, dấu chân dẫn đường, trang "How to play" | nhiệm vụ ở `guide/missions.ts`; mẹo ở `guide/data.ts` |
| `daily` | trang "Today": quà, hôm nay muốn làm gì, 3 việc nhỏ, món được ưa chuộng | `daily/data.ts`; lịch trong tuần ở `town/week.ts` |
| `wishtree` | cây điều ước, tưới mỗi ngày một lần | `wishtree/data.ts` |
| `finds` | kỷ vật rải trong thung lũng, bộ sưu tập 12 món | `finds/data.ts` |
| `city` | mua lô đất, xây và sơn nhà, tiền thuê, cấp thành phố | `city/data.ts` |
| `citizens` | người dân thành phố: đi chợ, ngồi quán, chờ tàu, về nhà | `citizens/data.ts` |
| `train` | tàu hoả chạy vòng quanh thành phố, đi nhờ tàu | đầu file `train/index.ts`; đường ray và ga ở `core/citymap.ts` |
| `toytrain` | đoàn tàu nhỏ chạy vòng quanh công viên trước nhà: rung chuông gọi tàu, nhảy lên, nhảy xuống | đầu file `toytrain/index.ts`; đường ray là `TOY_RAIL` trong `core/map.ts` |
| `balloon` | khinh khí cầu giữa các khu | đầu file `balloon/index.ts`; các bến ở `core/citymap.ts` |
| `bike` | xe đạp của người chơi | đầu file `bike/index.ts` |
| `traffic` | xe tải, người đạp xe, thuyền buồm, đàn vịt | `traffic/data.ts`; làn xe và luật nhường đường ở `core/roads.ts` |
| `bag`, `menu` | túi đồ, menu | |

## Muốn thêm gì thì sửa ở đâu

| Muốn thêm | Sửa |
|---|---|
| Món hàng | một dòng trong `town/items.ts` và model `item_<id>` |
| Cây trồng | một dòng trong `farm/data.ts`, món hàng cùng tên, model `crop_<id>1` và `crop_<id>2` |
| Món ăn | một dòng trong `kitchen/data.ts` và món hàng cùng tên |
| Loại cá | một dòng trong `fishing/data.ts` và món hàng cùng tên |
| Chỗ đứng của cửa hàng, quầy, bếp, bảng tin, quầy trà, bàn bánh, xe hoa, cây điều ước; chỗ hàng xóm hay dạo tới | `HUB`, `STROLLS` trong `core/hub.ts`; chuyển một quán ở đây thì đồ đạc, nút bấm, người đứng cạnh và bản đồ đều theo |
| Đất rộng hơn, lối đi, hồ, cây, mảng hoa, địa điểm có tên | `core/map.ts` (chỉ có số liệu; `world.ts` dựng theo đó). Mép đất phía bắc là `northEnd`, bờ kè phía đông là `PROMENADE`, bờ biển là `COAST` và `BAY` trong `core/citymap.ts` |
| Luống hoa oải hương, hoa tulip | một dòng trong `ROWS_OF_FLOWERS` của `core/map.ts` |
| Một thứ hiện trên bản đồ nhỏ | thứ đứng yên: ổ `mapPins`; nhà người chơi xây: ổ `mapHouses`; thứ đang chạy: ổ `mapMovers` (đều trong `town/slots.ts`) |
| Kiểu nhà nào vừa lô nào | `city/fits.ts` tự tính từ bề rộng trong `SIZE`: không ra đường xe chạy, không đâm vào nhà bên cạnh |
| Khuôn viên trong phố (của mèo và hàng xóm): chỗ nào, rộng bao nhiêu, cây gì, luống trồng gì | một dòng trong `LOTS` của `core/map.ts` |
| Kiểu bày của mọi khuôn viên: hàng rào, cổng hoa, lối đi, luống, viền hoa, cây hai bên nhà | `core/yards.ts`; sửa một chỗ, mọi khuôn viên đổi theo |
| Công viên Daisy Green và đường ray quanh nó | `GREEN`, `TOY_RAIL` trong `core/map.ts` |
| Một đoàn tàu nữa | một đường ray trong `core/lines.ts` và một module dùng `Train` của `core/trains.ts` |
| Đồ đạc trong nhà | một dòng trong `FURNITURE` của `home/plan.ts`; model dựng ở `tools/art/build_room.py` |
| Tường bên và mái gác của căn phòng (che kín cảnh phố ở mọi cỡ màn hình) | `build_sides`, `build_loft` trong `tools/art/build_room.py`. Nới `FRAME` rộng ra thì chạy lại `npm test -- rides` |
| Một thứ để xem hoặc làm trong nhà (trên bàn, trên kệ, trên tường) | ổ `roomThings` trong `town/slots.ts` |
| Một cảnh phải diễn ra trước cốt truyện và mẹo hướng dẫn | ổ `prologue` trong `town/slots.ts` |
| Loại nhà, cửa hàng, công trình lớn | một mục trong `BUILDINGS` của `city/data.ts`, chỗ đứng trong `SIZE` và cửa trong `DOOR` của `core/citymap.ts`, model cùng tên |
| Cấp thành phố, tiền thưởng, khu nào mở lúc nào | `RANKS` trong `city/data.ts` |
| Lô đất, nhà có sẵn, đường phố, cầu, ga tàu, bến khinh khí cầu | `core/citymap.ts` (chỉ có số liệu; `city.ts` dựng theo đó) |
| Một khu mới | `DISTRICTS`, đường, nhà và lô đất trong `core/citymap.ts`, rồi cho một cấp trong `RANKS` mở khu đó (`opens` là một danh sách, một cấp mở được nhiều khu) |
| Xe, người đạp xe, thuyền, đàn vịt | một dòng trong `traffic/data.ts` (`beat`: chỉ chạy quanh những làn này); `npm run check` sẽ cho chạy thử |
| Chỗ người dân hay tới, câu họ nói | `SPOTS`, `TALK` trong `citizens/data.ts`; câu riêng của chủ một cửa hàng là `line` trong `city/data.ts` |
| Việc hằng ngày của một hàng xóm, câu họ nói về việc đó | một mục trong `HABITS` của `routines/data.ts` (bốn số `hours` là mức muốn làm vào sáng, trưa, chiều, tối) |
| Một dáng làm việc mới (quét, đóng đinh, đan…) | tên trong `Pose` và một `case` trong `core/actors.ts`; dụng cụ cầm thẳng dù tay cử động thì khai trong `STEADY` ở đó |
| Đồ trang trí | một dòng trong `decor/data.ts` và model cùng tên |
| Cư dân | một mục trong `town/people.ts` và bộ model `<id>_head`, `<id>_body`… |
| Nghề, vai khởi đầu | một mục trong `trade/data.ts` và một màn làm thử trong `trade/morning.ts`; xem "Mỗi nghề một khởi đầu riêng" |
| Loại trà, câu khách nói | `tea/data.ts` |
| Nguyên liệu mới trên khay của quầy trà | trong `tea/index.ts`: khai hình và tên ở `LOOKS`, thêm vào cuối `TRAY`, thêm một chỗ trong `TRAY_LOOK.wide`; đừng đổi thứ tự các món cũ |
| Loại hoa, đồ trang trí bánh, màu kem | `town/made.ts` (dùng chung cho quầy, sổ kỷ niệm và sân ga) |
| Dịp tặng hoa, đơn bánh | `flowers/data.ts`, `cake/data.ts` |
| Ca làm mới | một module cắm một `Shift` vào ổ `shifts` (`town/shifts.ts`), xem mục dưới |
| Một lựa chọn trên trang "Today" | ổ `todayCards` trong `town/slots.ts` |
| Hoạt động theo ngày trong tuần | `town/week.ts` |
| Chương, mục tiêu | `chapters/data.ts`, kèm một phần cùng thứ tự trong `story/data.ts` |
| Lời thoại, thư, câu tán gẫu | `story/data.ts` |
| Nhiệm vụ khởi đầu | `MISSIONS` trong `guide/missions.ts`: mỗi nghề một danh sách; người chơi đang làm nghề gì thì đọc ở `town/role.ts` |
| Mẹo hướng dẫn, trang "How to play" | `STEPS` và `PAGES` trong `guide/data.ts` |
| Quà hằng ngày, việc trên bảng tin | `GIFTS` và `JOBS` trong `daily/data.ts` |
| Lời chúc trên cây điều ước | `WISHES` trong `wishtree/data.ts` |
| Kỷ vật | một dòng trong `finds/data.ts` và model `find_<id>`; chỗ rơi mới (`spots`) phải qua hai bài `things to find…` của nhóm `town` |
| Gameplay mới | một thư mục trong `modules/` và khai báo trong `modules/index.ts` |
| Một bài test | một hàm trong `export default` của một file trong `tests/checks/`, xem mục "Bộ test" |
| Việc và luật của một agent | file cùng tên trong `.claude/agents/`, xem mục "Đội agent" |

Tên trong mã (`carrot`, `bear`…) được lưu trong save của người chơi. Đổi tên hiển thị thì thoải mái, đừng đổi tên trong mã.

## Các module phối hợp với nhau thế nào

Không import nhau, mà qua bốn chỗ chung:

1. **Ổ cắm** (`town/slots.ts`): thêm một phần vào chỗ của module khác. Ví dụ `farm` cắm hạt giống vào `storeGoods`, cửa hàng
   tự hiện ra mà không cần biết `farm` là gì. Có ổ cho món bán, thẻ cửa hàng, nâng cấp, việc với cư dân, menu, trang "Today"
   (`todayParts`), câu tán gẫu (`smallTalk`), trang cuối chương (`endNotes`), việc hằng ngày của hàng xóm (`pastimes`), luống ai đó gieo sẵn trong vườn (`gardens`), hình nhỏ trên bản đồ (`mapPins`), tàu và xe đang chạy trên bản đồ nhỏ (`mapMovers`)…
   Căn phòng của mèo cũng chỉ là chỗ cắm: cuốn sổ trên bàn là của `daily`, kỷ vật trên kệ là của `finds`, tấm ảnh trên tường là của
   `memories`. Tắt module nào thì chỉ thứ đó biến mất.
   Người dân thành phố cũng vậy: ai có nhà cho họ ở thì thêm vào ổ `residents` (`town/residents.ts`).
2. **Hệ số** (`core/bonus.ts`): đổi một con số của module khác. `farm` hỏi `bonus('growth', 1)`; nghề nông dân đăng ký nhân 1,34.
3. **Bộ đếm** (`town/stats.ts`): `count('harvest')` ghi lại việc đã làm; mục tiêu chương hay module mới đọc bằng `stat('harvest')`.
4. **Đồ dùng chung** trong `town/`: túi đồ, tiền, cư dân (`sendOn` nhờ một cư dân làm việc gì đó), độ thân.

## Một module gồm những gì

Khai báo theo `GameModule` trong `core/module.ts`; phần nào không cần thì bỏ:

| Phần | Khi nào chạy |
|---|---|
| `icons` | lúc khởi động: chụp hình model làm biểu tượng |
| `init` | một lần, khi thị trấn đã dựng xong: đặt đồ vào cảnh, cắm vào ổ. Lúc này save chưa đọc |
| `away` | sau khi đọc save, kèm số giây người chơi vắng mặt |
| `reset` | mỗi khi một chương bắt đầu hoặc chơi lại: vẽ lại từ dữ liệu lưu |
| `tick` | mỗi khung hình |
| `acts` | những việc người chơi làm được và ở đâu; nút bấm, vòng sáng và chạm để đi tới có sẵn |
| `places` | nơi mục tiêu chương có thể dẫn tới |
| `needs` | module bắt buộc phải có |

Dữ liệu lưu: `slice('tên', () => giá trị ban đầu)`. Mỗi module một ngăn riêng. Thêm trường mới thì save cũ tự nhận giá trị
ban đầu. Đổi dữ liệu xong thì gọi `touch()`. Thêm `{ keep: true }` cho những gì phải còn lại khi người chơi chơi lại chương
(quà, cây điều ước, bộ sưu tập, phần truyện đã xem).

Việc kéo dài và chiếm nút bấm (thả câu, cầm đồ đi đặt) dùng `enterMode` trong `core/flow.ts`. Mini game phủ màn hình dùng
`playMini` trong `core/mini.ts`. Khi có thứ chở người chơi đi (tàu, khinh khí cầu) thì đặt `ride: true`: người chơi không tự đi
được, và chương đợi họ xuống mới báo thắng. `focus` và `zoom` cho camera đi theo thứ khác và lùi ra xa.

### Ngôn ngữ

Mã nguồn viết bằng tiếng Anh. Bản dịch là một danh sách "câu tiếng Anh → câu tiếng Việt", mỗi phần của game giữ danh sách của mình trong
file `vi.ts` nằm cạnh nó (`src/core/vi.ts`, `src/town/vi.ts`, `src/modules/<tên>/vi.ts`) và đăng ký bằng dòng `words: { vi }`.
Câu nào nhiều module cùng nói thì để ở `src/town/vi.ts`.

- **Chữ đi qua `el`, `toast`, `title`, `openPanel`… được dịch tự động**, không phải gọi gì thêm.
- **Câu có chèn số hay tên** phải viết `` phrase`You need ${n} more coins` ``; khoá trong danh sách là `'You need {0} more coins'`. Đừng nối chuỗi
  bằng dấu `+`: câu ghép như vậy không tra được. Bản dịch được đổi thứ tự `{0}`, `{1}`; `{0~}` là chèn vào và viết thường chữ đầu.
- **Vẽ chữ lên canvas** thì gọi `tr('…')`, và thêm một hàm vào `onTongue` để vẽ lại khi người chơi đổi ngôn ngữ.
- Tên người không dịch: `names([...])` trong `src/town/people.ts`.
- `npm run check` báo câu chưa dịch và câu dịch không còn ai nói. `node tools/check-words.mjs --todo` in ra những câu còn thiếu.
- Máy của người chơi dùng tiếng Việt thì game nói tiếng Việt. Người chơi đổi ở màn chào mừng hoặc trong Menu; lựa chọn nằm trong save. Khi thử,
  thêm `?lang=vi` hoặc `?lang=en` vào địa chỉ.
- **Thêm một ngôn ngữ nữa**: thêm một dòng vào `TONGUES` trong `src/core/words.ts`, rồi thêm danh sách tương tự cạnh mỗi file `vi.ts`.
- Cách xưng hô: ông và bà nói "ông/bà – cháu"; Bruno, Truffle, Jasper, Clover, Biscuit nói "bác – cháu"; các bạn còn lại nói "mình – bạn"; trẻ con nói
  "tớ – cậu". Giao diện gọi người chơi là "bạn".

### Ca làm và cảnh diễn

Hai kiểu trải nghiệm nhập vai dùng chung một nền là `Stage` (`core/stage.ts`): một cảnh 3D riêng, camera có khung hình cho màn
dọc và màn ngang, đồ vật cầm được bằng ngón tay. Mỗi đồ vật có một nút trong suốt nằm trên nó, nên bàn phím và máy kiểm tra cũng
dùng được.

- **Ca làm** (`town/shop.ts`): một quầy hàng, khách tới, nói điều mình muốn, có phiếu ghi món. Module cắm một `Shift` vào ổ `shifts`;
  trang "Today", cấp tay nghề, tiền công và trang tổng kết (`finishShift`) có sẵn. Mỗi khách xong là lưu ngay, nên bỏ dở giữa
  chừng rồi quay lại vẫn còn nguyên.
- **Cốc thuỷ tinh và ấm rót** (`town/cup.ts`): `Cup` vẽ các lớp nước, đá, nắp, ống hút; `Spouts` nghiêng ấm trà hay bình sữa và cho dòng nước chảy. Quầy trà
  và buổi sáng đầu tiên dùng chung; chuyện cốc có đúng món khách gọi không thì nằm riêng ở `tea/cup.ts`.
- **Khay kéo trên quầy** (`town/tray.ts`): `new Tray(stage, quầy, { gap, z, wide })` cho một hàng chỗ cố định. Màn hẹp thì kéo sang
  trái, phải hoặc bấm mũi tên; màn rộng thì mọi món nằm sẵn trước mặt. Hiện quầy trà dùng khay này, quầy khác cắm vào được ngay.
- **Cảnh diễn** (`town/scene.ts`): lớp `Play` cho nhân vật đi lại, nói, hỏi. Cả cảnh viết thành một hàm `async`, đọc từ trên xuống
  dưới như kịch bản: `await play.go(…)`, `await play.say(…)`, `const chọn = await play.ask(…)`. Ví dụ: `reunion/index.ts`,
  `trade/morning.ts`. `play.go` trả về `false` khi nhân vật bị gọi đi chỗ khác giữa đường, nên việc chỉ làm được ở nơi đến phải hỏi lại kết quả này.
- **Khung hình không bị lời thoại che** (chỉ trong cảnh diễn): thêm `clear: true` vào khung hình, camera lùi ra và đưa cả cảnh lên phần màn
  hình phía trên khung lời thoại. Dùng khi người chơi phải nhìn thấy một thứ nhỏ, như phao câu: `WATCH` trong `trade/morning.ts`.

Vài điều cần nhớ:

- Dụng cụ trên quầy có chỗ cố định từ ca đầu tiên và không biến mất giữa chừng. Món chưa mở thì chừa sẵn chỗ kèm cấp sẽ mở; món mới
  được giới thiệu đúng một lần. Bấm nhầm thứ tự thì nhắc nhẹ ("Lid first"), không khoá, không giấu.
- Thời gian trong cảnh phải đi qua `stage.wait` và `stage.glide`, đừng dùng `setTimeout`: game tạm dừng thì cảnh cũng dừng.
- Người chơi thoát giữa chừng thì các lệnh `await` còn lại không bao giờ chạy tiếp. Vì vậy thưởng và lưu phải làm ngay khi việc
  xong, đừng để dồn tới cuối.
- Trong cảnh dùng chất liệu `paint`, không dùng `houseMat` (loại này tự mờ đi quanh nhân vật chính ở thị trấn).
- Thứ người chơi tự làm ra (bó hoa, bánh) lưu bằng vài con số trong `town/made.ts` và dựng lại được ở bất cứ đâu.

### Mỗi nghề một khởi đầu riêng

Module `trade` ghi nghề của người chơi vào `role.id` (`town/role.ts`); ai cần thì đọc ở đó, không ai phải biết module `trade`. Một nghề có thể có:

| Phần | Ở đâu |
|---|---|
| Tên, lợi thế, quà buổi sáng, câu nói, nút đi tiếp | `TABLE`, `GIFTS`, `HANDOVER`, `SAYS`, `REMEMBER` trong `trade/data.ts` |
| Màn làm thử | một hàm trong `trade/morning.ts` |
| Quầy mở ngay từ ngày đầu | `trade: '<nghề>'` trong `Shift` của module có quầy đó; bếp của Truffle thì là `HELPER` và `known` trong `kitchen/data.ts` |
| Tên, lời dẫn, mục tiêu của một chương | `as: { <nghề>: … }` của chương đó trong `chapters/data.ts` |
| Lời thoại của một chương | `as: { <nghề>: … }` của phần đó trong `story/data.ts` |
| Nhiệm vụ khởi đầu | một danh sách trong `MISSIONS`, `guide/missions.ts` |

Phần nào không khai thì dùng bản chung. Người chơi mới hiện luôn bắt đầu bằng nghề nông dân. Muốn thử nghề khác thì mở một ván mới (cửa sổ
ẩn danh) với `?role=tea` hoặc `?role=baker` ở cuối địa chỉ; `?role=choose` cho hiện các lá bài để chọn. Muốn mọi người chơi mới đều được chọn thì cho `START` trong
`trade/data.ts` mặc định là `null`.

### Giao diện của module

Nguyên tắc: **mỗi màn hình một điểm nhấn**. Một bảng có một hình lớn, một câu cho biết bảng để làm gì, và nhiều nhất một nút màu
san hô. Phần còn lại để phẳng, không khung, không viền.

- Nút ở góc màn hình: `addTool(tên, id biểu tượng, mở)`; biểu tượng là hình chụp model, khai trong `icons`.
- Bảng: `openPanel(tiêu đề, vẽ, { img, tone, sub, spend, foot })`. `img` là hình lớn trên cùng, `tone` là sắc màu ở phần đầu
  (`var(--leaf)`…), `sub` là câu dưới tiêu đề, `spend: true` giữ túi tiền sáng khi bảng có thứ để mua, `foot` là các nút luôn nằm
  ở cuối bảng. Tiêu đề, `img` và `sub` có thể là hàm nếu thay đổi khi bảng đang mở.
- Nút: `button(chữ, việc)` là nút nhẹ. Thêm `'main'` cho việc chính (mỗi bảng một nút), `'gold'` cho phần thưởng chờ nhận, `'plain'`
  cho việc phụ.
- Dòng và ô có sẵn trong `town/cells.ts`: `row` (dòng có nút), `link` (chạm cả dòng để đi tới), `cell` (ô món đồ), `tick` (đã xong).
  Xếp các dòng vào một `el('div', { class: 'list' }, …)`. Dùng chúng trước khi viết kiểu dáng mới.
- Thêm vào menu: `menuParts` nhận trang (`pages`), công tắc (`switches`) và nút phụ (`buttons`). Thêm vào trang "Today": `todayParts`
  nhận một dòng `row` hoặc `link`.

Ba công cụ nữa mà module nào cũng dùng được:

- `speak([...])` trong `core/talk.ts`: cho cư dân nói ở dải lời thoại phía dưới; `hint({...})` hiện một mẹo cho tới khi gỡ.
- `today` trong `town/today.ts`: hôm nay là ngày thứ mấy, người chơi đã ghé bao nhiêu ngày. `dice(ngày)` cho số ngẫu nhiên
  giống nhau suốt cả ngày, nên mở lại game không đổi được quà hay việc.
- `lead.at` trong `town/lead.ts`: tạm dời mũi tên chỉ đường khỏi mục tiêu của chương.

### Ví dụ: bụi dâu dại

Toàn bộ file `src/modules/forage/index.ts`, đã chạy thử:

```ts
// Strawberries that grow wild behind the pond: one picking a minute.
import * as THREE from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import type { GameModule } from '../../core/module';
import { me, work } from '../../core/player';
import { slice, touch } from '../../core/save';
import { fly } from '../../core/ui';
import { scene } from '../../core/world';
import { give } from '../../town/bag';
import { makes } from '../../town/slots';
import { count } from '../../town/stats';

const SPOT = new THREE.Vector3(3, 0, 10.5);
const AGAIN = 60;
const forage = slice('forage', () => ({ wait: 0 }));
let bush: THREE.Object3D;

function pick(): void {
  forage.wait = AGAIN;
  touch();
  give('strawberry', 2);
  count('foraged', 2);
  fly('+2', SPOT, 'strawberry');
  sfx('pop');
}

export const forageModule: GameModule = {
  id: 'forage',
  places: { wild: { at: () => SPOT } },
  init() {
    bush = make('crop_strawberry2');
    bush.position.copy(SPOT);
    scene.add(bush);
    makes.add(['strawberry']);
  },
  away(seconds) { forage.wait -= seconds; },
  tick(dt) {
    forage.wait -= dt;
    bush.visible = forage.wait <= 0;
  },
  acts: () => (forage.wait > 0 ? [] : [{
    key: 'forage', at: SPOT, r: 1.4, img: 'strawberry', text: 'Pick', run: () => { me.face(SPOT.x, SPOT.z); work('dig', '', 0.4, pick); },
  }]),
};
```

Thêm vào `src/modules/index.ts` một dòng `import` và một dòng trong `MODULES` là xong. Muốn chương nào đó yêu cầu hái dâu dại,
thêm vào `chapters/data.ts`: `{ stat: 'foraged', n: 4, text: 'Pick wild strawberries', at: 'wild' }`.

## Thành phố dựng từ đâu

- Trung tâm của cuộc sống hằng ngày là khối nhà của mèo: sau nhà là quảng trường chợ (`core/hub.ts`), trước cổng là con phố, bên kia phố
  là một dãy nhà nữa, và sau dãy đó, qua đường ray, là công viên Daisy Green (`GREEN` trong `core/map.ts`). Muốn dời cả khu đi chỗ khác thì đổi `HUB`, khuôn viên có `mine` trong `LOTS`, và `GREEN`; các module không ghi toạ độ riêng.
- `core/citymap.ts` là toàn bộ số liệu: sông, cầu, đường, ray, ga, nhà có sẵn, lô đất. `x` sang phải, `z` về phía camera, nhà nhìn về phía camera.
- `core/city.ts` dựng cảnh theo số liệu đó. `core/lines.ts` lo những thứ chạy theo đường: vị trí trên ray, khoảng cách tới phố.
- Model nằm trong `src/assets/city.glb`, dựng bằng `tools/art/build_city.py`. Xe và tàu ở `build_rides.py`, đồ đạc ngoài phố ở
  `build_street.py`, đồ trong vườn (viền hoa, khóm hoa dại, chậu cây, bồn nước cho chim, dây phơi) ở `build_garden.py`, phần dùng chung (bo góc, bánh xe, vải…) ở `parts.py`; các file này được gọi từ script chính. Phần mái và phần tường tô màu riêng, nên một model
  nhà dùng được với mọi màu.
- Chỉ người dân ở quanh người chơi mới thật sự có trong cảnh (nhiều nhất 13), nên thêm nhà không làm game chậm vì đông người.
- Tên lô đất (`m1`, `g2`…) và tên loại nhà được lưu trong save: thêm thì được, đừng đổi tên hay dùng lại tên cũ cho chỗ khác.

### Rải cây và bụi

- Cây và bụi ngoài kế hoạch được rải tự động (`WOODS` trong `city.ts`). Hàm `room` ở đó quyết định chỗ nào còn trống: tránh đường, lối đi,
  vòng xe đạp, ga tàu, bến khinh khí cầu, nhà và lô đất. Thêm một loại công trình cần chỗ trống thì thêm một điều kiện vào hàm này.
- Mỗi khu rừng có dãy số ngẫu nhiên riêng (`dice` trong `WOODS`, đặt lại bằng `strewFrom` của `core/world.ts`), nên thêm đồ vào một sân không làm
  cây ở nơi khác đổi chỗ. Một khu rừng che mất thứ gì thì đổi số `dice` của riêng khu đó.
- Thứ xa quá `HAZE` (trong `core/world.ts`) đã chìm hẳn trong sương nên không vẽ nữa.

### Nút hành động

- `within` trong `core/acts.ts` chọn một hoặc hai nút cho những thứ quanh mèo, gần nhất đứng trước. Luống đất dưới chân luôn giữ một nút, dù có
  bao nhiêu người đứng cạnh.
- `pair` cho một việc đứng nhất và chọn luôn nút thứ hai. Quầy hàng và cửa hàng dùng nó, nên khách đứng gần không đổi mất nút chính.
- Nơi mà mũi tên và dấu chân dẫn tới là `places` của từng module. `farm` trả về luống gần nhất đang cần người (chín, rồi khô, rồi trống),
  nên người đang đứng ở luống chín không bị dẫn đi chỗ khác.
- Màn hình ngang có ít chiều cao: khi có khung lời ở chân màn hình, `keepClear` trong `core/view.ts` nâng hình lên nửa chiều cao của khung.

### Mười hàng xóm làm gì cả ngày

- `town/folk.ts` lo phần chung: đi tới chỗ, làm việc, đứng dậy, dừng lại khi mèo bắt chuyện, bỏ dở khi quầy hàng gọi (`sendOn`). Nó không biết
  việc đó là gì, chỉ hỏi ổ `pastimes` xem kế tiếp làm gì. Không ai trả lời thì họ đi dạo.
- Trên đường đi, ai gặp mèo chắn lối thì đi vòng qua (`step`). Chỉ người đang đi dạo mới dừng lại khi mèo đứng sát.
- `modules/routines` trả lời câu hỏi đó. Tắt module này thì hàng xóm chỉ đi dạo như trước, mọi thứ khác vẫn chạy.
- Ghế trong phố dùng chung với người dân: ai ngồi thì đặt `taken` của ghế (`SEATS` trong `core/city.ts`), nên không có hai người một chỗ.

### Bản đồ nhỏ

- `map/plan.ts` vẽ cả thung lũng một lần từ số liệu trong `core/map.ts` và `core/citymap.ts`, và vẽ lại khi người chơi xây thêm nhà.
  `map/mini.ts` chỉ cắt ra phần quanh mèo rồi vẽ tàu, nhà của mèo, chỗ cần tới và mũi tên lên trên. Sửa đường hay hồ thì bản đồ tự đổi theo.

### Khuôn viên nhà

- `core/yards.ts` là một bản thiết kế duy nhất: cổng ở giữa, lối đi tới cửa, luống hai bên, nhà ở cuối, cây hai bên nhà. Nhà ở phố cũ
  và nhà người chơi tự xây đều bày theo nó, chỉ khác bề rộng, màu và loại cây.
- Khuôn viên của mèo khép kín (`closed`: không có cổng sau): vườn bên trái nhà (`left` là bề rộng phía đó), bãi cỏ có cây và ghế bên phải.
  Sáu nhà hàng xóm quanh đó là các dòng ngay dưới nó trong `LOTS`: hai dãy, ở giữa là một lối nhỏ, và một nhà cạnh bờ sông. Thêm hay bớt một nhà là thêm hay bớt một dòng.
  Khoảng trống bên cạnh nhà quyết định ở đó có gì: trên 1,9 m thì có cây, trên 2,2 m thì có thêm món ghi ở `beside`. Chỗ của từng luống là `bedAt` trong `yards.ts`, thứ tự mở luống là `LAYOUT` trong `farm/data.ts`.
- Chỗ chưa đào luống không để trống: `NOOK` trong `farm/data.ts` ghi món nào đứng ở đâu và nhường chỗ ở cấp nâng cấp nào (`until`); module `farm`
  đặt và cất chúng. Phần cố định của sân (bàn trà, dây đèn, cẩm tú cầu bên phải) nằm trong `core/yards.ts`.
- Bên kia phố, đối diện nhà mèo, là một dãy ba nhà quay mặt vào phố, nên ta thấy lưng nhà. Trong `LOTS`, nhà như vậy có `front` nhỏ hơn `z`;
  hàm `facing` trong `core/map.ts` trả về 1 hoặc -1, mọi chỗ tính theo khuôn viên đều nhân với nó. Mặt lưng là model riêng: `cottage_back`,
  `cottage2_back` (hàm `build_backs` trong `build_city.py`). Giữa hai nhà có lối đi thẳng từ vạch sang đường trước cổng nhà mèo tới Daisy Green.
- Giữa các sân ở dãy sau có một góc nhỏ (`corner` trong `city.ts`): ghế, bồn hoa, cây, bàn thợ mộc của Rusty.
- Ghế trong sân nhà ai thì có `yard` trong `SEATS`: mười hàng xóm không vào đó ngồi, người dân thì có.
- Làng cũ bên kia sông giữ kiểu nông thôn: chỉ có nhà thấp (`TOWN_HOUSES` trong `core/map.ts`), đèn gỗ, và ruộng lúa mì, rơm, tổ ong do `village` trong `city.ts` đặt.
- File này chỉ tính vị trí. `city.ts` đặt đồ cho nhà có sẵn, module `city` đặt cho nhà mới xây, module `farm` đặt các luống của mèo.
- Đồ thấp sát đất (luống, viền hoa, chậu…) không đổ bóng để cảnh nhẹ hơn: danh sách `LOW` trong `city.ts`.

### Tàu chạy thế nào

- `core/lines.ts` giữ hai đường ray (`CITY_RAIL`, `GREEN_RAIL`). `core/trains.ts` lo việc chung của mọi đoàn tàu: nối toa, chạy theo ray, phanh khi
  có người đứng trên ray, chở mèo, vẫy khách. Mỗi module tàu chỉ khai báo toa nào, dừng ở đâu.

### Xe cộ chạy thế nào

- `core/roads.ts` tự dựng làn xe từ đường trong `citymap.ts`: mỗi đường hai làn, đi bên phải, qua ngã tư theo đường cong. File này chỉ
  tính toán, không vẽ gì, nên kiểm tra được mà không cần mở game.
- Xe giữ khoảng cách với xe trước, nhường nhau ở ngã tư và dừng khi có người đứng trên đường, kể cả mèo.
- `modules/traffic` chỉ khai báo ai chạy, bắt đầu ở đâu, rồi đặt model vào chỗ mà `core/roads.ts` tính ra.
- Thêm hoặc sửa đường trong `citymap.ts` thì làn xe tự đổi theo. Nếu có chỗ đi không được, `npm run check` chỉ ra làn nào.

## Bộ test

Các robot trong `tests/` mở game trong trình duyệt ẩn và chơi qua đúng những nút người chơi bấm. Lần đầu trên một máy mới, chạy
`npm install --prefix tests`. Trình duyệt do công cụ falcon-browser mở; Falcon IDE cài sẵn công cụ này, nếu để chỗ khác thì đặt biến
`FALCON_BROWSER`.

```bash
npm test -- --list                       # các nhóm bài, mỗi nhóm một câu mô tả
npm test -- garden people                # chỉ chạy vài nhóm
npm test -- chapters --only "chapter 4"  # chỉ chạy bài có chữ này trong tên
npm test                                 # tất cả, trừ nhóm đo tốc độ
npm test -- speed --base HEAD            # tốc độ và dung lượng, so với lần commit gần nhất
npm test -- screens --lang vi            # một nhóm bài, chơi bằng tiếng Việt
```

- Lệnh tự dựng game từ mã nguồn và giữ trong bộ nhớ, không đụng tới `dist/`. Mỗi lúc chỉ một lượt chạy, lượt sau tự xếp hàng.
- Bài hỏng được chơi lại một lần ở cuối. Vẫn hỏng thì ảnh màn hình và trạng thái game nằm trong `tests/out/failed/`.
- **Thêm một bài**: thêm một hàm vào nhóm gần nhất trong `tests/checks/`. Mỗi file ở đó là một nhóm, dòng chú thích đầu tiên là câu mô tả
  cho `--list`. Xem mẫu ở `tests/checks/garden.mjs`; các động tác có sẵn (trồng, bán, nấu, câu, xây…) ở `tests/player.mjs`.
- Robot hỏi game xem có thể làm gì, ở đâu, nên dời một quán hay một ngôi nhà không làm hỏng bài. Đừng ghi cứng toạ độ trong bài.
- **Tự xem bằng mắt**: `node tests/look.mjs "go stall" "tap Your stall" "shot quay-hang"` làm từng bước rồi chụp ảnh vào `tests/out/look/`.
  Đầu file đó ghi đủ các lệnh.
- `npm run check:docs` kiểm tra tài liệu: file được nhắc phải tồn tại, tên bảng phải có trong file được nhắc, module nào cũng có một dòng ở
  bảng đầu trang này.

## Đội agent

Năm agent của Claude Code nằm trong `.claude/agents/`, mỗi agent một file:

| Agent | Làm gì | Được sửa |
|---|---|---|
| `dev` | thêm và sửa game | mã nguồn, `tools/`, cấu hình dựng game |
| `test-func` | chạy các robot, tách lỗi của game khỏi lỗi của robot, viết bài mới | `tests/` |
| `test-qa` | chơi thử như người, xem ảnh màn dọc và màn ngang | không sửa gì |
| `test-perf` | đo tốc độ và dung lượng, so với một bản trước | không sửa gì |
| `docs` | giữ tài liệu khớp với mã nguồn | ba file tài liệu ở thư mục gốc, thư mục docs, và `.falcon/dna/dna.json` |

- **Gọi**: nói tự nhiên trong Claude Code ("cho test-qa chơi thử quán trà"), gõ `@agent-` rồi chọn tên, hoặc mở bằng
  `claude --agent test-qa`.
- **Thay đổi lớn**: `dev` → `test-func` và `test-qa` cùng lúc → `dev` sửa theo góp ý → `test-perf` chạy một mình → `docs` → cuộc trò chuyện
  chính đọc lại, chạy `npm run check` rồi commit. Thay đổi nhỏ thì không cần agent. Luật đầy đủ ở cuối `CLAUDE.md`.
- `.claude/hooks/lane.mjs` chặn agent dùng công cụ sửa file ở ngoài phần của mình, và chặn lệnh commit, push. Phần của mỗi agent là các đường dẫn
  ghi sau tên hook, ở đầu file của agent đó.

## Khi có lỗi

- Một module bị lỗi thì chỉ module đó dừng; lỗi được báo một lần trong console kèm tên module, phần còn lại vẫn chạy.
- Thử game khi thiếu một module: `npm run dev` rồi mở `?off=fishing` (nhiều module thì cách nhau dấu phẩy). Mục tiêu chương cần
  module đó sẽ tự được bỏ qua. Chỉ có tác dụng khi phát triển.
- Mỗi module có file `style.css` riêng nếu cần; kiểu dáng dùng chung nằm ở `core/ui.css`.
- Preview trong Falcon IDE báo một lỗi mà `npm run dev` không có: máy chủ Preview đang giữ bản cũ của một file. Lưu lại file đó một lần.

## Save của bản đầu tiên

Bản đầu lưu tất cả trong một khối (`town`). `town/old-save.ts` đọc khối đó và chia vào các ngăn mới (`town2`); khối cũ vẫn
được giữ nguyên. Không cần sửa file này khi thêm module mới.
