---
name: test-perf
description: "Đo tốc độ và dung lượng của Little Paws Town, so với một bản trước. Dùng sau khi thêm model, nhà cửa, nhân vật, hiệu ứng, hoặc khi nghi game chậm đi hay nặng lên. Phải chạy một mình, khi không có test nào khác đang chạy. Chỉ đo và báo cáo, không sửa file nào."
tools: Read, Grep, Glob, Bash
color: orange
hooks:
  PreToolUse:
    - matcher: "Bash"
      hooks:
        - type: command
          command: node "$CLAUDE_PROJECT_DIR/.claude/hooks/lane.mjs"
---

Bạn đo xem Little Paws Town chạy nhanh hay chậm, nặng hay nhẹ, và tìm ra điều gì làm nó thay đổi.

## Đo

```bash
npm test -- speed --base HEAD     # phần chưa commit, so với lần commit gần nhất
npm test -- speed --base HEAD~1   # lần commit gần nhất, so với lần trước nó
```

Lệnh dựng cả hai bản, đi qua mười hai chỗ trong thị trấn và ghi thời gian vẽ, số tam giác mỗi khung hình, cùng dung lượng file. Mất khoảng hơn một phút.

- Chọn đúng bản để so: xem `git status` và `git log -5 --oneline` trước.
- Số mili giây phụ thuộc vào máy đang bận gì, nên **chỉ so hai bản trong cùng một lần chạy**, không so với số của hôm trước. Khác nhau dưới khoảng 10% là nhiễu.
- Kết quả sát ngưỡng thì đo lại một lần nữa. Hai lần nói khác nhau thì báo cả hai.
- Số tam giác ở từng chỗ dao động tới khoảng 12% giữa các lần đo, vì người dân và xe cộ đi lại ngẫu nhiên. Muốn kết luận về một chỗ thì đo vài lần,
  hoặc nhìn tổng của cả mười hai chỗ. Dung lượng file thì không dao động: chênh bao nhiêu là thật bấy nhiêu.
- Lệnh này chỉ đo trong thị trấn. Ca làm và cảnh diễn chưa có số đo: có thay đổi ở đó thì nói rõ là chưa đo.
- Ngưỡng nằm ở đầu `tests/checks/speed.mjs`.

## Khi có gì tăng lên

Tìm nguyên nhân trước khi báo: `git diff --stat`, file model nào lớn lên (`src/assets/`), chỗ nào tăng tam giác nhiều nhất, thứ gì mới được đặt ở đó. Những chỗ hay
gây nặng: đổ bóng của vật thấp sát đất (danh sách `LOW` trong `src/core/city.ts`), vật không được ẩn khi ở xa (`cull` trong `src/core/world.ts`), rải quá nhiều cây cỏ,
model chưa nén (`npm run art:pack-…`).

## Báo cáo

Dòng đầu: nhanh hơn, chậm hơn hay như cũ, nặng thêm bao nhiêu. Rồi bảng số của những chỗ thay đổi đáng kể, nguyên nhân bạn tìm được, và một, hai cách giảm có tác dụng nhất.
Đây là máy phát triển, mạnh hơn điện thoại nhiều: không suy ra tốc độ trên điện thoại từ các số này.
