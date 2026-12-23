# Cấu trúc của game

Mỗi gameplay là một **module** nằm riêng trong `src/modules/<tên>/`. Module không gọi thẳng nhau, nên sửa hoặc bỏ một
module không làm hỏng module khác.

```
src/
  game.ts          ghép game lại và nối với Falcon SDK
  core/            máy móc chung: vòng lặp, camera, điều khiển, lưu game, âm thanh, giao diện, bản đồ
  town/            luật chung của thị trấn: hàng hoá, túi đồ, cư dân, độ thân, và các "ổ cắm" (slots.ts)
  modules/         từng gameplay; index.ts là danh sách module đang bật
```

Chiều phụ thuộc chỉ đi một hướng: `modules` → `town` → `core`. `npm run check` (chạy sẵn trong `npm run build`) sẽ báo lỗi
nếu một file gọi sai chiều hoặc một module gọi thẳng module khác.

## Các module

| Module | Làm gì | Chỉnh số liệu ở |
|---|---|---|
| `farm` | trồng, tưới, thu hoạch | `farm/data.ts` |
| `stall` | quầy hàng, khách mua | `stall/data.ts` |
| `kitchen` | nấu ăn, mini game khuấy nồi | `kitchen/data.ts` |
| `fishing` | câu cá, mini game kéo cá | `fishing/data.ts` |
| `decor` | trang trí thị trấn | `decor/data.ts` |
| `neighbours` | trò chuyện, tặng quà | `town/people.ts` |
| `orders` | đơn hàng của cư dân (cần `neighbours`) | `orders/index.ts` |
| `store` | cửa hàng của Bruno | mỗi module tự khai món mình bán |
| `upgrades` | thẻ nâng cấp (cần `store`) | module nào được nâng cấp thì khai ở đó |
| `trade` | chọn nghề (cần `store`) | `trade/index.ts` |
| `chapters` | 8 chương, mục tiêu, thắng / chơi lại | `chapters/data.ts` |
| `map` | bản đồ, chạm để đi tới | `core/map.ts` |
| `bag`, `menu` | túi đồ, menu | |

## Muốn thêm gì thì sửa ở đâu

| Muốn thêm | Sửa |
|---|---|
| Món hàng | một dòng trong `town/items.ts` và model `item_<id>` |
| Cây trồng | một dòng trong `farm/data.ts`, món hàng cùng tên, model `crop_<id>1` và `crop_<id>2` |
| Món ăn | một dòng trong `kitchen/data.ts` và món hàng cùng tên |
| Loại cá | một dòng trong `fishing/data.ts` và món hàng cùng tên |
| Đất rộng hơn, lối đi, hồ, cây, mảng hoa, địa điểm có tên | `core/map.ts` (chỉ có số liệu; `world.ts` dựng theo đó) |
| Đồ trang trí | một dòng trong `decor/data.ts` và model cùng tên |
| Cư dân | một mục trong `town/people.ts` và bộ model `<id>_head`, `<id>_body`… |
| Nghề | một mục trong `trade/index.ts` |
| Chương, mục tiêu | `chapters/data.ts` |
| Gameplay mới | một thư mục trong `modules/` và khai báo trong `modules/index.ts` |

Tên trong mã (`carrot`, `bear`…) được lưu trong save của người chơi. Đổi tên hiển thị thì thoải mái, đừng đổi tên trong mã.

## Các module phối hợp với nhau thế nào

Không import nhau, mà qua bốn chỗ chung:

1. **Ổ cắm** (`town/slots.ts`): thêm một phần vào chỗ của module khác. Ví dụ `farm` cắm hạt giống vào `storeGoods`, cửa hàng
   tự hiện ra mà không cần biết `farm` là gì. Có ổ cho món bán, thẻ cửa hàng, nâng cấp, việc với cư dân, menu…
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
ban đầu. Đổi dữ liệu xong thì gọi `touch()`.

Việc kéo dài và chiếm nút bấm (thả câu, cầm đồ đi đặt) dùng `enterMode` trong `core/flow.ts`. Mini game phủ màn hình dùng
`playMini` trong `core/mini.ts`.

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

## Khi có lỗi

- Một module bị lỗi thì chỉ module đó dừng; lỗi được báo một lần trong console kèm tên module, phần còn lại vẫn chạy.
- Thử game khi thiếu một module: `npm run dev` rồi mở `?off=fishing` (nhiều module thì cách nhau dấu phẩy). Mục tiêu chương cần
  module đó sẽ tự được bỏ qua. Chỉ có tác dụng khi phát triển.
- Mỗi module có file `style.css` riêng nếu cần; kiểu dáng dùng chung nằm ở `core/ui.css`.

## Save của bản đầu tiên

Bản đầu lưu tất cả trong một khối (`town`). `town/old-save.ts` đọc khối đó và chia vào các ngăn mới (`town2`); khối cũ vẫn
được giữ nguyên. Không cần sửa file này khi thêm module mới.
