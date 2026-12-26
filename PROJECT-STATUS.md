# Little Paws Town: tình hình dự án

Cập nhật: 26/12/2026

## Tóm tắt

Hướng của game: **một thế giới sống, nơi mỗi ngày người chơi tự chọn mình muốn làm gì.** Xây thị trấn là mục tiêu dài hạn; các
trải nghiệm nhập vai ngắn (pha trà, bó hoa, làm bánh, đón tàu) là lý do để mở game mỗi ngày.

Game đã dựng đủ nội dung: 12 chương có cốt truyện xuyên suốt. Mèo sống ngay giữa thành phố, bên quảng trường chợ. 8 chương đầu gây dựng lại
quầy hàng và hội chợ; 4 chương sau xây thêm cả thành phố. Thành phố có tàu hoả, khinh khí cầu, xe đạp và người dân sinh hoạt cả ngày.
Cả 12 chương đã được máy chơi thử tới lúc thắng. Người thật chưa chơi liền mạch, và game chưa được thử trên điện thoại thật.
Game chưa nộp duyệt trên Falcon.

## Đã làm xong

**Tiếng Việt** (đợt mới nhất)
- Toàn bộ game có hai ngôn ngữ, tiếng Anh và tiếng Việt: giao diện, lời thoại của cả 12 chương, thư của ông và bà, lời khách ở các quầy, tên đồ vật
  và địa danh. Tổng cộng gần 1.500 câu.
- Máy dùng tiếng Việt thì game tự nói tiếng Việt. Người chơi đổi ngôn ngữ ở màn chào mừng hoặc trong Menu, đổi lúc nào cũng được, không phải tải lại.
- Tên nhân vật và tên game giữ nguyên. Mỗi nhân vật có cách xưng hô riêng.
- Mỗi lần build đều tự kiểm tra: thêm câu mới mà quên dịch thì build báo ngay.

**Căn phòng của mèo kín tường, kín mái**
- Trước đây trên màn dọc, phía trên bức tường lộ ra nhà cửa và cây ngoài phố. Giờ phòng có mái gác bằng gỗ với cửa sổ trời, chùm sao
  treo trên giường, thảo mộc khô trên bếp, và hai bức tường bên cao kín có treo tranh. Màn hình nào cũng chỉ thấy bên ngoài qua cửa sổ.
- Chạm vào giường hai lần, mèo không còn ngủ lơ lửng bên cạnh giường. Đang đi tới một chỗ mà được gọi đi chỗ khác thì mèo đổi hướng, không
  làm việc cũ giữa đường.
- Nút "Go out" bấm được cả khi mèo đang ngủ: mèo dậy rồi ra ngoài.

**Vai người pha trà và vai thợ bánh**
- Người chơi mới vẫn bắt đầu bằng vai nông dân. Để thử hai vai này, mở cửa sổ ẩn danh và thêm `?role=tea` hoặc `?role=baker` vào cuối địa chỉ game.
- Mỗi vai có buổi sáng đầu tiên, tên chương 1, mục tiêu, lời thoại và danh sách nhiệm vụ khởi đầu riêng. Quầy của vai đó mở ngay từ chương 1.
- **Pha trà**: Clover mang ấm tới cổng, người chơi rót trà rồi rót sữa tới vạch, đẩy ly sang và nhận tấm tạp dề thứ hai.
  Chín nhiệm vụ: hai ca pha trà, xen với trồng vườn, chào hàng xóm và bán hàng. Lợi thế: khách ở mọi quầy để lại tiền tip nhiều gấp rưỡi.
- **Thợ bánh**: phết kem lên bánh mẫu của Truffle, rồi làm hai chiếc bánh cho khách ở bàn bánh. Sau đó là một vòng làm bánh trọn vẹn: trồng cà rốt,
  mua đường và lúa mì, nướng bánh cà rốt ở bếp Truffle, bày bán ở quầy. Mười nhiệm vụ. Lợi thế: mỗi mẻ nấu thêm một phần.
- Trong cửa hàng Bruno (từ chương 4), "Tea maker" là nghề thứ tư có thể đổi sang.

**Màn chào mừng, nhiệm vụ khởi đầu, và khuôn viên nhà mèo được lấp đầy**
- Người chơi mới gặp màn chào mừng trước tiên: thị trấn thật đang sinh hoạt phía sau, tên game, một câu chào và nút "Start". Màn này chỉ
  hiện một lần.
- Sau đó Jasper trao thư và chìa khoá, rồi vào thẳng vai người làm vườn: tưới ba luống cùng Mochi. Bước chọn nghề bằng các lá bài tạm cất đi,
  mã vẫn còn, bật lại bằng một dòng (`START` trong `src/modules/trade/data.ts`).
- Chín nhiệm vụ khởi đầu ("Your first days"): đi vài bước, trồng, tưới, chào hàng xóm, thu hoạch, bày quầy, bán hàng, mua hạt, mở quà. Mỗi việc
  có tiến độ và phần thưởng, có dấu chân dẫn đường. Chạm vào khung nhắc việc thì thấy cả danh sách. Xong cả chín thì có quà lớn.
- Khuôn viên nhà mèo hết trống: chỗ chưa đào luống giờ có ghế xích đu, ao sen, giàn hồng, hoa hướng dương, xe cút kít chở hoa, tấm bạt dã ngoại; mua thêm
  luống thì các món này lùi dần. Bãi cỏ bên phải có bàn trà dưới ô và cẩm tú cầu. Dọc rào sau có dây đèn.

**Dãy nhà đối diện nhà mèo, và sửa các lỗi chơi thử tìm ra**
- Bên kia phố, đối diện nhà mèo, giờ cũng là một dãy ba nhà có sân, rào trắng, cổng hoa và người ở. Giữa hai nhà có lối nhỏ, nối thẳng
  với vạch sang đường trước cổng nhà mèo.
- Công viên Daisy Green và đoàn tàu nhỏ dời ra sau dãy nhà đó, qua đường ray. Từ cổng nhà mèo đi bộ khoảng 30 m là tới.
- Nghề Farmer: ba luống tưới trong buổi sáng đầu tiên giờ lớn tiếp trong vườn thật, và tấm biển của Mochi đứng ở đó luôn.
- Mũi tên và dấu chân dẫn tới luống gần nhất đang cần người: luống chín trước, rồi luống khô, rồi luống trống.
- Kỷ vật to hơn, có vầng sáng vàng trên mặt đất và một cột sáng phía trên. Tám chỗ rơi được dời để không nằm trong sân nhà ai hay sau cây.
- Quầy hàng: hàng bày từ giữa quầy ra, nhìn thấy ngay. Mèo đứng ở đầu quầy, khách đi vòng qua mèo và đứng trước quầy. Bảng quầy hàng có nút
  "Open the stall" và báo khi đã bày hết. Nút "Your stall" không bị đổi khi có khách tới gần.
- Nút nhỏ thứ hai có thêm hình, nên biết "Talk" là nói với ai.
- Màn hình ngang: khi có lời nhắc, hình được nâng lên để thấy luống gần nhất. Cảnh nghề Baker thấy đủ mặt mèo và Truffle.
- Màn hình dọc: thông báo không còn che nút quà.
- Dấu chân dẫn đường có viền nâu, nhìn rõ cả trên đường đá.
- Khách đang tới quầy mà bị gọi đi thì chỗ của họ nhường cho người sau. Trước đây chỗ đó bị giữ mãi, đủ ba lần là quầy hết khách.

**Kỷ vật dễ thấy hơn, máy tự chơi thử và đội trợ lý AI**
- Mười một kỷ vật từng bị lều, chòi, mái nhà hoặc tán cây che đã được dời ra chỗ nhìn thấy được.
- Buổi sáng đầu tiên của nghề Angler: khi cầm ngang, khung lời thoại không còn che phao câu lúc chờ cá cắn.
- Các robot chơi thử giờ nằm hẳn trong dự án, trước đây chỉ là file tạm. Một lệnh là chúng tự chơi 12 chương, buổi sáng đầu tiên, các ca làm,
  chuyến tàu bốn giờ, save, bản đồ, các cỡ màn hình…, rồi báo bài nào hỏng, kèm ảnh chụp.
- Có năm trợ lý AI chia việc: lập trình, chạy robot, chơi thử như người, đo tốc độ, viết tài liệu. Mỗi trợ lý chỉ được sửa phần file của mình
  (chơi thử và đo tốc độ thì không sửa gì), và không tự lưu vào lịch sử dự án hay đưa gì lên mạng.
- Có thêm một lệnh kiểm tra tài liệu còn khớp với mã nguồn hay không.

**Khu nhà vườn quanh nhà mèo, và làng cũ giữ nét nông thôn**
- Quanh nhà mèo có sáu nhà hàng xóm cùng một kiểu sân: rào trắng, cổng hoa hồng, bãi cỏ, cây cạnh nhà, ghế hoặc dây phơi hoặc tổ ong. Mỗi nhà
  một màu mái. Hai dãy nhà cách nhau một lối nhỏ, một góc sân có bàn thợ của Rusty. Nhà phố cao tầng và quán cà phê ở ô phố này đã bỏ.
- Sân nhà mèo rộng hơn (khoảng 15 × 8 m), sân trước sâu hơn: vườn bên trái, bãi cỏ có cây và ghế bên phải.
- Làng cũ bên kia sông (trên bản đồ là "Old Village") chỉ còn nhà thấp kiểu nông thôn, đèn gỗ, thêm ruộng lúa mì có bù nhìn, cuộn rơm, tổ ong.

**Khuôn viên khép kín, hàng xóm có việc hằng ngày**
- Nhà của mèo là ngôi nhà mái cam, khung gỗ, cửa xanh, nằm trong khuôn viên khép kín. Sáu luống đầu ở cùng một phía.
- Mười hàng xóm có việc riêng theo nghề và theo buổi: Bruno quét bậc cửa, Truffle khuấy nồi, Mochi tưới bồn hoa và xem xe hoa, Rusty đóng ghế ở bàn
  thợ, Pip quét bậc toà thị chính và ngó đồng hồ, Biscuit câu cá bên sông, Clover ngồi đan khăn, Puddle vớt lá trong đài phun nước, Jasper đưa thư
  từng nhà, Dilly vẽ tranh. Buổi tối nhiều người ngồi ghế đá, ngồi quán.
- Bắt chuyện thì họ dừng tay, hay kể về việc đang làm, rồi làm tiếp. Hàng xóm không đi xuyên qua vườn nhà ai.
- Lúc nấu ăn, mèo đứng cạnh nồi và nhìn vào nồi. Trước đây chỗ đứng lệch khỏi nồi gần một mét.

**Bắt đầu giữa thành phố**
- Mở game là mèo đứng trong vườn nhà mình ở khu thành phố bên kia cầu, trước cổng là con phố có người và xe qua lại,
  tháp đồng hồ toà thị chính nhìn thấy qua mái nhà.
- Cửa hàng Bruno, quầy hàng, quầy trà, bàn bánh, xe hoa, bếp, bảng tin và cây điều ước chuyển về quảng trường chợ, ngay sau nhà.
- Quảng trường được bày lại: đài phun nước, bồn hoa, ghế, cờ, bàn ăn ngoài trời. Sau toà thị chính có thêm hai con phố, phía đông có bờ kè đi dạo.
- Bên kia cầu là một ngôi làng yên tĩnh, có vườn, quán cà phê, tiệm hoa và hồ câu cá.
- Đứng sau cửa hàng, toà nhà hay mái bếp vẫn nhìn thấy mèo. Hàng xóm đứng cạnh luống không còn che mất nút trồng cây.
- Hết hiện tượng màn hình chớp một nhịp khi máy yếu tự giảm độ nét.

**Đất rộng về phía bắc và bản đồ nhỏ**
- Biển phía sau phố cũ được đẩy đi. Ở đó giờ là khu Buttercup Row: hai dãy phố, 6 khuôn viên có người ở, hồ vịt, nhà chòi, sân chơi,
  cánh đồng tulip có cối xay gió, rừng thông và đồi.
- Khu mới có 6 lô đất để xây (mở từ cấp Village), một bến khinh khí cầu, và thêm bốn xe chạy quanh phố.
- Bản đồ nhỏ hình tròn ở góc trên bên phải: thấy phố quanh mèo, hai đoàn tàu đang chạy, nhà mình và chỗ cần tới. Chạm vào thì mở bản đồ lớn.
- Khi mua đất, game chỉ mời những kiểu nhà vừa lô đó. Trước đây có 8 lô hẹp ở chợ và bến cảng cho đặt cả nhà quá rộng, lấn ra đường.

**Khuôn viên nhà trong phố và đoàn tàu nhỏ**
- Nhà và vườn là một khuôn viên trọn vẹn: rào trắng, cổng hoa, lối đá tới cửa, luống hai bên, cây hai bên nhà, viền hoa, khóm hoa dại,
  ghế, chuồng chim, bồn nước cho chim, dây phơi. Mọi nhà trong phố và nhà tự xây bày theo cùng một kiểu.
- Đoàn tàu nhỏ chở các bạn nhỏ chạy vòng quanh công viên suốt ngày. Rung chuông thì tàu dừng đón, nhảy lên và xuống lúc nào cũng được, miễn phí.
- Tàu lớn của thành phố vẫn chạy vòng của nó. Phố có thêm bốn xe, trong đó ba xe chỉ chạy quanh công viên.
- Đứng trước cửa nhà thì bấm "Go inside" để vào phòng: cuốn sổ "Your day" trên bàn, kỷ vật trên kệ, ảnh trên tường, ấm trà.

**Quầy trà và xe cộ**
- Quầy trà có đủ bộ đồ cơ bản từ ca đầu, mỗi món một chỗ cố định. Khay nguyên liệu kéo sang trái, phải được. Món mới thỉnh thoảng mới
  mở, có sẵn chỗ chờ, và được giới thiệu một lần.
- Xe tải và xe đạp chạy đúng làn bên phải, giữ khoảng cách, nhường nhau ở ngã tư và dừng khi có người đứng trên đường.

**Nhập vai mỗi ngày** (kịch bản 01 đến 05 và 09 trong `GAMEPLAY-SCENARIOS.md`)
- Trang "Today" hỏi "What would you like to do?": lời hẹn đang chờ đứng trước, rồi tới các lựa chọn khác. Mỗi thứ trong tuần có
  một điểm riêng (tiền tip gấp đôi ở một quầy, chợ đông khách, cá koi vàng ra chơi…).
- Buổi sáng đầu tiên: Jasper trao thư và chìa khoá của ông, người chơi làm thử nghề của mình ngay: tưới ba luống,
  rót một ly trà sữa, phết kem lên bánh, hoặc câu một con cá rồi giữ hay thả. Bỏ qua được, và chọn lại được ở cửa hàng Bruno.
- Ca làm ở quầy trà: 8 loại trà, rót tới vạch, lắc ly, chọn ống hút. Khách quen được nhớ món.
- Ca làm ở xe hoa: 8 loại hoa, chọn nơ và lời trên thiệp.
- Ca làm ở bàn bánh: đánh bột, nướng, phết kem, trang trí; có chiếc bánh hình đồng hồ xoay kim được.
- Không có đồng hồ đếm ngược và không thua. Làm sai thì khách góp ý, làm lại được. Bỏ dở rồi quay lại vẫn còn nguyên. Mỗi quầy
  có 30 cấp tay nghề, lên cấp thì có thêm nguyên liệu.
- Chuyến tàu bốn giờ: đón mẹ của Pip với bó hoa và chiếc bánh tự làm, theo một trong hai cách, rồi chụp ảnh. Tấm ảnh treo ở ga, đồng
  hồ toà thị chính đổi theo lựa chọn của người chơi, và chơi lại được.
- Sổ kỷ niệm trong menu giữ tấm ảnh, 9 bó hoa và 9 chiếc bánh gần nhất.

**Lối chơi hằng ngày**
- Trồng, tưới và thu hoạch 4 loại cây: cà rốt, dâu, lúa mì, bí ngô.
- Nấu 4 món (mứt, bánh cà rốt, súp cá, bánh bí ngô) và câu 3 loại cá, mỗi việc có mini game riêng.
- Bày bán ở quầy, giao đơn hàng, trò chuyện và tặng quà để tăng tim với cư dân.
- 4 nghề để chọn (nông dân, người pha trà, thợ bánh, người câu cá), 4 loại nâng cấp, 16 món trang trí.
- Giữ nút là làm liên tục: mèo tự đi từ luống này sang luống kế tiếp.
- Tự lưu tiến trình; có thể chơi lại chương từ đầu.

**Xây thành phố**
- 6 khu: quảng trường chợ (Market Square, nơi mèo ở), bến cảng (Harbour), công viên hoa (Blossom Park), đồi lá đỏ (Maple Hill), vườn ven suối
  (Riverside Gardens) và Buttercup Row ở phía bắc phố cũ. Cả 6 khu có 36 lô đất trống để người chơi mua.
- 14 loại công trình: 4 kiểu nhà ở, 5 cửa hàng, 5 công trình lớn (vòng quay ngựa gỗ, nhà kính, hải đăng, quán trà, đài thiên văn).
- Chọn kiểu nhà, màu mái và màu tường ngay trên lô đất, nhìn thấy trước khi trả tiền. Nhà lên dần có giàn giáo và thợ mộc;
  mang bữa trưa tới thì xong ngay. Sơn lại được.
- Nhà cho tiền thuê (tích tối đa 10 giờ). Cửa hàng và công trình lớn giúp việc buôn bán: cây lớn nhanh hơn, khách đông hơn, bán được giá hơn.
- 6 cấp từ xóm nhỏ (Hamlet) tới thành phố (City). Mỗi lần lên cấp có thưởng, và các cấp dưới City mở thêm khu để xây.

**Đời sống hằng ngày và phương tiện**
- Tàu hoả nhỏ chạy vòng quanh thành phố: đầu máy, hai toa khách, toa chở hoa, toa bồn tắm của đàn vịt con. 5 ga, đi miễn phí.
- Khinh khí cầu bay giữa 7 bến, 5 xu một chuyến. Xe đạp riêng của mèo, nhanh gấp đôi đi bộ.
- Xe tải giao hàng, người đạp xe, thuyền buồm, đàn vịt và thiên nga đi lại suốt ngày.
- Người dân sinh hoạt theo giờ: đi chợ, tưới hoa, chờ tàu, ngồi quán, ngồi ghế đá, câu cá, chơi, dạo phố, về nhà. Nhà mới xây thì có người dọn
  tới. Chào hỏi mỗi người một lần một ngày được 2 xu.

**Kịch bản**
- Ông của mèo rời thung lũng ba mùa thu trước, và hội chợ mùa màng cũng ngừng từ đó. Qua từng chương, quầy hàng mở lại, mỗi
  cư dân góp một phần cho hội chợ, và ông trở về ở chương 8.
- Sau hội chợ, khách muốn ở lại nên thị trấn mọc thành thành phố. Bà Marigold, em gái của ông, gửi thư từ chương 9 và dọn tới ở chương 12.
- 26 cảnh thoại ngắn (bỏ qua được), 12 bức thư, lời kết cho từng chương. Nhật ký "Story so far" trong menu để đọc lại.

**Hướng dẫn**
- 28 mẹo, mỗi lần một mẹo, đúng lúc cần; việc nào người chơi đã tự làm được thì mẹo đó không hiện.
- Dấu chân phát sáng dẫn tới nơi cần đến, nút liên quan được làm nổi.
- Trang "How to play" 14 mục trong menu, và nút tắt mẹo.

**Mỗi ngày một lần ghé**
- Quà mỗi ngày, vòng 7 món. Bỏ lỡ một ngày không mất quà, chỉ mất phần thưởng ghé liên tiếp.
- 3 việc nhỏ trên bảng tin (chọn từ 20 việc), làm đủ thì được thêm một hộp quà; mỗi ngày có một món bán được giá gấp rưỡi.
- Cây điều ước: tưới mỗi ngày một lần, lớn qua 5 giai đoạn trong 10 lần tưới, mỗi giai đoạn kéo thêm khách.
- 3 kỷ vật rải trong thung lũng mỗi ngày; sưu tập đủ 12 món (3 bộ), mỗi bộ cho một lợi ích vĩnh viễn.

**Giao diện**
- Mỗi màn hình một điểm nhấn: một hình lớn, một câu giới thiệu và nhiều nhất một nút màu san hô. Các dòng nằm chung trong khối trắng
  phẳng, chạm cả dòng để đi tới.
- Trang "Today" chia hai bước: mở quà trước, rồi mới tới câu hỏi hôm nay muốn làm gì.
- Khi chơi chỉ hiện mục tiêu đang cần làm; đủ mục tiêu của chương nằm trong menu. Chạm túi tiền để mở giỏ đồ.
- Bản đồ nhỏ luôn ở góc trên bên phải; bản đồ lớn có ga tàu, bến khinh khí cầu, lô đất đang bán và chú thích.
- Cầm dọc thì bảng trượt lên từ dưới, nút xếp thành cột. Cầm ngang thì bảng ở giữa, nút xếp thành hàng. Có màn hình chờ lúc mở game.

**Hình ảnh**
- Thế giới 3D dựng bằng Blender, rộng 179 × 147 m (trước đây 179 × 97 m), ánh sáng ban ngày, tông tươi sáng kiểu đồng cỏ.
- Xe đạp, tàu hoả, đồ đạc trên phố và quanh làng được dựng lại kỹ hơn; đồ dùng trên quầy có chi tiết nhìn gần được.
- Cỏ dày, hoa mọc thành mảng màu, phố lát đá, hai con sông có cầu, mặt nước kiểu tranh vẽ.
- Mèo và 10 cư dân chính, mỗi con có dáng, màu mắt và trang phục riêng, biết chớp mắt. Người dân thành phố dùng cùng dáng với màu áo khác.
- Dàn nhân vật đầu tiên vẫn được giữ: thêm `?folk=old` vào địa chỉ để xem.

**Kỹ thuật**
- Đã nối Falcon SDK: lưu game và ghi nhận chơi / thắng / thua từng chương.
- Mã nguồn chia thành 34 module gameplay độc lập (xem `ARCHITECTURE.md`). Mỗi lần build đều tự kiểm tra ranh giới giữa các module và
  cho xe chạy thử nửa giờ.

## 12 chương

| # | Tên | Nội dung chính |
|---|---|---|
| 1 | First sprouts | Màn chào mừng, buổi sáng đầu tiên, nhiệm vụ khởi đầu; thu hoạch cà rốt, bán ở quầy |
| 2 | Open for business | Giao đơn hàng, trồng dâu; có xe đạp; mở quầy trà và xe hoa |
| 3 | The smell of jam | Mở bếp, nấu và bán món đã nấu; mở bàn bánh |
| 4 | By the pond | Câu cá; chọn nghề nếu buổi đầu đã bỏ qua; đón chuyến tàu bốn giờ |
| 5 | A place of my own | Trang trí, mua nâng cấp, xây ngôi nhà đầu tiên bên suối |
| 6 | Good neighbours | Kết thân với cư dân, giao đơn |
| 7 | Golden fields | Trồng bí ngô, làm bánh bí ngô |
| 8 | The town fair | Hội chợ: bán hàng và giao đơn số lượng lớn, ông trở về |
| 9 | Down by the brook | Đủ 3 công trình, đi tàu, chào người dân |
| 10 | Market days | Đủ 7 công trình, mở cửa hàng, thu tiền thuê |
| 11 | Salt and petals | Đủ 12 công trình, một công trình lớn, bay khinh khí cầu |
| 12 | The city of little paws | Đủ 17 công trình, chào người dân, kiếm 1.500 xu; bà Marigold tới ở |

## Kết quả kiểm tra

Lần chạy gần nhất, ngày 26/12/2026: cả 116 bài đều đạt, chạy thành hai lượt, tổng cộng khoảng 11 phút (`npm test`). Vài dòng dưới đây ghi cả những lần thử kỹ hơn trước đó, trên nhiều cỡ màn hình hơn.

| Hạng mục | Kết quả |
|---|---|
| 12 chương, máy tự chơi (tăng tốc cây lớn, thêm tiền và nguyên liệu) | Đạt, thắng được cả 12 |
| Buổi sáng đầu tiên: ba nghề đầu, bấm nút và kéo tay, bỏ ngang, tải lại giữa chừng, trên 5 cỡ màn hình | Đạt |
| Vai pha trà và vai thợ bánh: buổi sáng đầu tiên, mọi nhiệm vụ khởi đầu, tới lúc thắng chương 1 | Đạt |
| Ca trà, hoa, bánh: ca đầu và ca ở cấp 20, bỏ dở rồi quay lại, tải lại trang giữa ca | Đạt, màn dọc và màn ngang |
| Chuyến tàu bốn giờ: cả hai cách, có và không có quà tự làm | Đạt ở 4 cỡ màn hình |
| Nấu ăn, câu cá, nâng cấp, chọn nghề, trang trí, giao đơn, tặng quà | Đạt |
| Đi tàu, bay khinh khí cầu, đi xe đạp, xây nhà, lên cấp, thu tiền thuê | Đạt |
| Xây kín cả 36 lô đất bằng kiểu nhà rộng nhất được phép, theo hai thứ tự | Không công trình nào chồng lên cây, đèn hay đường, không chắn làn xe nào |
| Chơi lại chương, lưu và mở lại, đọc save của bản đầu | Đạt |
| Bắt đầu trong vườn, vào nhà, ra lại | Đạt |
| Trong phòng: ngủ, đun nước, đổi ý giữa đường; mép ảnh ở 8 cỡ màn hình | Đạt, không chỗ nào nhìn ra ngoài qua đầu tường |
| Người chơi mới: màn chào mừng, chín nhiệm vụ khởi đầu từ đầu tới quà lớn, bỏ qua bằng "I know all this" | Đạt, màn dọc và màn ngang |
| Trồng cây khi có 1, 2 hoặc 3 hàng xóm đứng sát luống | Đạt |
| 10 giây đầu của người chơi mới, xem từng khung hình | Không còn khung hình trống |
| 41 chỗ có thể có kỷ vật: nhìn từ 2.990 vị trí, màn dọc và màn ngang | Chỗ nào cũng thấy được, không chỗ nào nằm trên đường hay trong vườn nhà ai |
| Khuôn viên: cổng, 16 luống, cửa, ghế, mọi chỗ người dân tới | Đi tới được hết |
| Mười hàng xóm tự sinh hoạt vào sáng, trưa, chiều, tối (mỗi buổi 40 giây) | Ai cũng tới đúng chỗ, không ai kẹt; bắt chuyện rồi thì làm tiếp; quầy có hàng thì họ tới mua |
| Đường đi của hàng xóm: 1.190 lối giữa các chỗ họ hay tới | Không lối nào cắt qua vườn |
| Đoàn tàu nhỏ: rung chuông, lên, xuống, tự dừng khi mèo đứng trên ray | Đạt |
| Xe cộ: 20 xe trong nửa giờ, và giờ cao điểm 38 xe | Không xe nào ra khỏi đường, không xe nào chạm nhau |
| Làn xe: 13.101 điểm dọc mọi làn | Không có cây, đèn hay nhà nào chắn |
| Tắt lần lượt 33 module (tất cả trừ `chapters`) | Phần còn lại vẫn chạy. Riêng chương 6 chỉ có mục tiêu với cư dân, nên tắt `neighbours` thì chương đó thắng ngay |
| Tiếng Việt: mở mọi trang, nói chuyện với mười hàng xóm, đứng các quầy, ở cả 12 chương | Không còn câu tiếng Anh nào; chữ không tràn khung ở màn dọc và màn ngang |
| Chạm để nói chuyện và mở cửa hàng (màn hình cảm ứng giả lập) | Đạt 7/7 trường hợp |
| Giả lập hai tuần chơi: nhận quà, bỏ lỡ ngày, qua nửa đêm lúc đang chơi, chỉnh lùi đồng hồ, chơi lại chương | Đạt |
| Bộ kiểm tra của Falcon IDE, Preview, và lượt chạy thử của IDE | Đạt, không có lỗi |
| Tốc độ | Vẽ một khung hình mất khoảng 6–11 mili giây trên máy tính phát triển lúc IDE và trình duyệt cùng chạy, tuỳ chỗ đứng. Máy yếu tự giảm độ nét, bớt cỏ hoa và vẽ bóng thưa hơn |
| Dung lượng bản build | 17,3 MB, khoảng 8,4 MB khi nén gzip (trước khi có các ca làm và đồ vật dựng lại: 10,4 MB và 5,0 MB) |
| Người thật chơi liền mạch 12 chương | **Chưa làm** |
| Điện thoại thật | **Chưa làm** |

## Việc còn lại

1. Thử trên điện thoại thật: tốc độ, độ nóng máy, thao tác chạm, cả màn dọc lẫn màn ngang. Thành phố làm cảnh nặng hơn trước
   (góc nặng nhất là vườn nhà mèo, khoảng 1,4 triệu tam giác một khung hình, tính cả bóng đổ), nên đây là việc cần làm trước nhất.
2. Cho người thật chơi liền mạch 12 chương để chỉnh giá nhà, tiền thuê, tiền công mỗi ca, thời gian chờ và nhịp của lời thoại.
3. Làm tiếp các kịch bản còn lại trong `GAMEPLAY-SCENARIOS.md`: chuyến phà gặp mưa (06), chợ đêm (07), hai chiếc va li (08), bức ảnh trong cửa tiệm (10).
4. Nghĩ hoạt động riêng cho phố cũ và các vùng ngoài (hái táo, câu cá ở hồ sen, hái oải hương). Hồ câu cá giờ cách nhà mèo khoảng 65 m,
   nên phố cũ cần thêm lý do để ghé.
5. Dùng khay kéo của quầy trà cho quầy hoa và quầy bánh, nếu kiểu bày này được ưng.
6. Chạy bước chuẩn bị nộp trong Falcon IDE, rồi bấm Submit.

**Chưa có trong game:** quảng cáo, cửa hàng nạp tiền, mạng chơi, thông báo nhắc người chơi quay lại. Các phần này chỉ làm khi có yêu cầu.

## Lưu ý

- "Ngày mới" tính theo đồng hồ trên máy người chơi, nên chỉnh đồng hồ tới trước sẽ nhận được quà sớm.
- Chơi lại một chương thì những ngôi nhà xây trong chương đó biến mất, và tiền trở về như lúc bắt đầu chương.
- Save cũ: nhà đã xây trên những lô được dời thì dời theo lô. Đồ trang trí từng bày ở phố cũ vẫn ở đó; món nào vướng cảnh mới thì được cất đi và trả lại tiền.
- Màn chào mừng, buổi sáng đầu tiên và nhiệm vụ khởi đầu chỉ mở với người chơi mới. Save cũ không thấy chúng; muốn xem lại thì mở game bằng một trình duyệt ẩn danh.
- Ảnh, bó hoa và bánh lưu trong save trên máy người chơi (ảnh khoảng 35 KB), không gửi đi đâu.
- Bản build nặng thêm khoảng 1,4 MB vì chứa cả hai dàn nhân vật. Khi chốt dùng dàn mới, có thể bỏ dàn cũ khỏi bản phát
  hành để giảm bớt, còn file gốc vẫn giữ.
- Preview trong Falcon IDE đôi khi giữ bản cũ của một file vừa sửa và báo lỗi không có thật. Lưu lại file đó một lần là hết.
- Bản lưu trên Google Drive (`LitllePawsTown`) là bản chép tay, không tự đồng bộ với thư mục dự án.

## Tìm ở đâu

| Cần gì | Ở đâu |
|---|---|
| Chạy thử | `npm run dev`; thêm `?level=N` để vào thẳng một chương (1 đến 12) |
| Bản build | `npm run build`, ra `dist/index.html` |
| Sửa một câu tiếng Việt | file `vi.ts` cạnh phần đó của game; cách tìm: mục "Ngôn ngữ" trong `ARCHITECTURE.md` |
| Cho robot chơi thử | `npm test`; thêm `-- --list` để xem các nhóm bài. Lần đầu trên một máy mới: `npm install --prefix tests` |
| Ảnh chụp lúc robot gặp lỗi | `tests/out/failed/` |
| Gọi một trợ lý AI | trong Claude Code, nói tự nhiên: "cho test-qa chơi thử quán trà"; các cách khác ở `ARCHITECTURE.md` |
| Kiểm tra tài liệu còn đúng không | `npm run check:docs` |
| Bản chơi thử trên web | https://lamdx22.github.io/LittlePawsTown/ (nhánh `gh-pages`, chỉ chứa bản build; có thể cũ hơn mã nguồn) |
| Thêm, sửa gameplay và số liệu | `ARCHITECTURE.md` chỉ rõ từng file |
| Giá nhà, tiền thuê, cấp thành phố | `src/modules/city/data.ts` |
| Cửa hàng, các quầy, bếp, chỗ hàng xóm đi dạo | `src/core/hub.ts` |
| Việc hằng ngày của hàng xóm và câu họ nói | `src/modules/routines/data.ts` |
| Đường phố, nhà, lô đất, ga tàu | `src/core/citymap.ts` |
| Khuôn viên trong phố: chỗ, cây, luống | `LOTS` trong `src/core/map.ts`; kiểu bày chung ở `src/core/yards.ts` |
| Đoàn tàu nhỏ | `src/modules/toytrain/index.ts` |
| Kịch bản, lời thoại, thư | `src/modules/story/data.ts` |
| Màn chào mừng | `src/modules/welcome/` |
| Nhiệm vụ khởi đầu của từng nghề, và phần thưởng | `src/modules/guide/missions.ts` |
| Mẹo hướng dẫn | `src/modules/guide/data.ts` |
| Quà và việc mỗi ngày | `src/modules/daily/data.ts`; lịch trong tuần ở `src/town/week.ts` |
| Trà, hoa, bánh: đơn hàng và lời khách | `data.ts` trong `src/modules/tea/`, `flowers/`, `cake/` |
| Căn phòng của mèo | `src/modules/home/plan.ts`, `tools/art/build_room.py`, `src/assets/room.glb` |
| Xe chạy ở đâu, bao nhiêu xe | `src/modules/traffic/data.ts`; luật đi đường ở `src/core/roads.ts` |
| Buổi sáng đầu tiên, chuyến tàu bốn giờ | `src/modules/trade/`, `src/modules/reunion/` |
| Đồ dùng trên quầy và trong các cảnh | `tools/art/build_shop.py`, `src/assets/shop.glb` |
| Nhân vật | `tools/art/build_folk.py`, `src/assets/folk.glb` |
| Thị trấn cũ và nhân vật cũ | `tools/art/build_town.py`, `src/assets/town.glb` |
| Thành phố và phương tiện | `tools/art/build_city.py`, `src/assets/city.glb` |
| Giải thích mã nguồn | `README.md` |
