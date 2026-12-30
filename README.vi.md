<div align="center">

<img src="./docs/media/hero_banner.png" width="100%" alt="PATEEEZ — Trợ lý AI Chòm Sao Sống WebGL2 cho Windows" />

<br />

[**🇬🇧 English**](./README.md) · [**🇻🇳 Tiếng Việt**](./README.vi.md) · [**⬇️ Tải bộ cài `PATEEEZ-Setup-1.0.0.exe`**](https://github.com/despateee/pateeez/releases/latest) · [**🧩 Tự thêm Skills**](#-dạy-thêm-kỹ-năng-mới-trong-30-giây)

[![Platform](https://img.shields.io/badge/Windows-10%20%2F%2011%20(x64)-0078D6?style=flat-square&logo=windows)](https://github.com/despateee/pateeez/releases/latest)
[![Release](https://img.shields.io/badge/Phiên%20bản-v1.0.0-38bdf8?style=flat-square)](https://github.com/despateee/pateeez/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=flat-square)](./LICENSE)
[![Renderer](https://img.shields.io/badge/Đồ%20họa-WebGL2%20Astra%202.0%20(1.680%20Sao)-c084fc?style=flat-square)](#-webgl2-astra-20--1680-ngôi-sao-sống-không-phải-icon-tĩnh)
[![Multi-Brain](https://img.shields.io/badge/Bộ%20não-Gemini%20Web%200đ%20%7C%20Ollama%20%7C%20Cloud%20API-fbbf24?style=flat-square)](#-chọn-bộ-não-ai-theo-ý-bạn-từ-0đ-đến-offline-hoàn-toàn)

</div>

---

## 👋 Chuyện thật đằng sau PATEEEZ

Mình làm ra **PATEEEZ** vì thật sự quá ngán cảnh đang vẽ AutoCAD, dựng 3D, đọc PDF hay viết code mà cứ 5 phút lại phải `Alt+Tab` ra trình duyệt chỉ để hỏi AI một câu ngắn — hoặc dịch một dòng tiếng Anh mà phải copy–mở tab–dán–quay lại.

Mình muốn trên màn hình Windows có một thứ **thật sự sống**: một quả cầu chòm sao nhẹ tênh, lúc mình làm việc thì biết ý nép gọn vào mép màn hình cho đỡ vướng mắt; lúc rảnh đưa chuột lướt qua thì nó ngoái mắt dọc nhìn theo, vẩy chuột nhanh quá thì nó nhíu mày nổi gân giận càu nhàu; bôi đen chữ bấm `Alt+Q` là **0.3 giây** có ngay bản dịch; lúc mình vào trận Liên Minh thì tàng hình tuyệt đối không nhảy ra phá game, đợi đánh xong trận mới thò mặt ra chúc mừng chuỗi thắng hoặc cà khịa nhẹ pha 0/7 cho vui cửa vui nhà.

Không thu phí tháng, không gửi cookie qua bất kỳ server trung gian nào. Cài đúng 1 file `.exe`, tự đăng nhập tài khoản Google của chính bạn *(hoặc nối Ollama offline / API Key riêng)* là có ngay một người bạn đồng hành riêng trên máy.

---

## ✨ WebGL2 "Astra 2.0" — 1.680 Ngôi Sao Sống, Không Phải Icon Tĩnh

<p align="center">
  <img src="./docs/media/showcase_orb_skins.png" width="100%" alt="PATEEEZ WebGL2 Astra 2.0 — 5 Vật liệu ánh sáng & Chế độ Pha lê nền trắng" />
</p>

Không kéo theo thư viện 3D nặng nề, PATEEEZ chạy bằng **WebGL2 GLSL shader viết tay (`orb_gl.js`)** với hơn **1.680 hạt sao GPU** có nở sáng HDR Bloom, chiều sâu Bokeh, lõi Plasma sống và bụi sao Curl-Noise:

- **Tự thích ứng Nền Tối ↔ Nền Trắng:** Tự đo độ sáng ngay sau quả cầu. Trên nền AutoCAD/IDE tối, nó phát sáng ngân hà rực rỡ; lướt sang Chrome, Word hay Excel nền trắng tinh, nó tự chuyển mượt sang ánh **Pha lê Sapphire** sắc nét — sạch hoàn toàn vết mờ đục xám.
- **5 Vật liệu ánh sáng & 4 Hình thái nghỉ:** Đổi nhanh giữa **Astra Silver**, **Obsidian Prism** *(tán sắc cầu vồng Titanium)*, **JARVIS Arc**, **Nebula** và **Hextech Rift**, kèm 4 hình thái (*Chòm sao*, *Lõi JARVIS*, *Hố đen*, *Đom đóm*).
- **Tự nép mép màn hình (`Edge-Dock Crescent`):** Tập trung vẽ hoặc code liên tục 45 giây không đụng tới Bot, nó tự trượt sát mép phải và thu thành một dải ánh sao mảnh mai để không che bản vẽ. Chỉ cần rê chuột lại gần là bung tròn ra ngay.
- **Siêu nhẹ cho máy vẽ & chơi game:** Tự giảm nhịp Eco 24 FPS khi đứng yên, và dừng hoàn toàn vòng lặp vẽ (**`0.0%` CPU / GPU**) khi ẩn trong game toàn màn hình.

---

## 👀 Sinh Vật Sống Trên Desktop — 44 Biểu Cảm Gắn Kịch Bản Thật

<p align="center">
  <img src="./docs/media/showcase_living_faces.png" width="100%" alt="PATEEEZ 44 Biểu cảm sống, Ngó chuột 360 độ và Liên Minh Huyền Thoại" />
</p>

Cả **44 biểu cảm** đều gắn liền với 1 cỗ máy trạng thái sống (`life_engine.js`) có **năng lượng**, **độ thân thiết** và **độ cọc** — không chạy random vô nghĩa:

- **Ngó chuột 360° thật sự (`👀 Ngó chuột`):** Đôi mắt dọc tối giản (`||` + `—`) xoay 3D nhìn theo đúng vị trí con trỏ chuột trên toàn màn hình. Bạn di chuột chậm thì nó ngoan ngoãn nhìn theo; **vẩy chuột nhanh qua lại liên tục** thì nó vẫn cố ngoái nhìn nhưng bắt đầu khó chịu dần — mắt xếch vào trong (`\ /`), đổi màu Vàng cam → Đỏ rực, nổi gân giận **`💢`** và càu nhàu cho tới khi bạn chậm tay lại!
- **Tương tác chạm như thú cưng:** Vuốt ve nhẹ trên quả cầu nó sẽ tan chảy (`🥺 → 💖 → 🐱`); lắc mạnh thì chóng mặt (`😵 → 😅 → 🙈`); lắc liên tiếp 2 phát là dỗi thật (`😠`) bay sang góc khác né bạn.
- **Chu kỳ buồn ngủ 4 chặng khi AFK:** Nhìn quanh tìm bạn → ngáp ngủ (`😪`) → gật gù (`💤`) → hóa vầng trăng ngủ sâu (`🌙`). Đụng chuột đánh thức bất ngờ là nó giật mình tỉnh dậy (`😮 → 🥺`).
- **Tàng hình khi chơi Game & Bình luận sau trận:** Tự ẩn 100% lúc bạn vào trận (Liên Minh Huyền Thoại, VALORANT, CS2, Dota 2, PUBG... — an toàn tuyệt đối với Vanguard). Hết trận mới xuất hiện ăn mừng (`🌪️ Lốc Yasuo`, `💎 Thông Thạo 7`, `🔥 PENTAKILL`, `🏆`) hoặc an ủi/cà khịa (`❓ Ping ? → 😢 → 💖`) theo nhiều góc bình luận không lặp lại.

---

## 🪟 Kính Mờ Thật VisionOS — Xuyên Thấu 38% Vẫn Đọc Cực Rõ

<p align="center">
  <img src="./docs/media/showcase_frosted_hud.png" width="100%" alt="PATEEEZ Kính mờ thật VisionOS và Bong bóng dịch nhanh Alt+Q" />
</p>

Cửa sổ trong suốt thông thường trên Windows cứ kéo mờ là chữ bị dính nét vẽ hay chữ web đằng sau rất khó đọc. PATEEEZ dùng cầu Win32 riêng (`win_ctl.ps1`) chụp & làm mờ quang học đúng mảnh màn hình phía sau HUD và bong bóng chat trong ~6ms — tạo hiệu ứng **kính mờ thật kiểu Apple VisionOS**, kết hợp viền sáng khúc xạ chạy theo chuột và thanh kéo độ đậm (`15%–95%`) giúp đọc cực êm trên cả lưới AutoCAD lẫn trang tài liệu trắng.

---

## ⚡ Những "Vũ Khí" Dùng Hằng Ngày Sướng Tay Nhất

| Tính năng | Phím tắt / Cách dùng | Trải nghiệm thực tế |
| :--- | :---: | :--- |
| **Thanh hỏi nhanh Spotlight** | `Alt + Space` *(hoặc `Win + Y`)* | Gọi thanh kính mờ tinh gọn dưới đáy màn hình. Trả lời mặc định bằng bong bóng gọn ngay cạnh Bot, cần đọc dài thì bung Chat Hub đa hội thoại. |
| **Dịch thần tốc 0.3 giây** | `Alt + Q` | Bôi đen chữ ở *bất kỳ* app nào rồi bấm `Alt + Q`. Chớp mắt 0.3 giây ra bong bóng dịch kèm **Dán ngược vào App**, **Đọc giọng nói (`🔊`)** và nút **AI Sâu** để trau chuốt câu văn. |
| **Khoanh vùng kèm Kính lúp** | `Alt + S` | Đóng băng màn hình kèm đường gióng crosshair, 4 góc phát sáng, thước pixel (`W × H px`) và **kính lúp phóng đại 2.5×** để khoanh chi tiết bản vẽ/bảng số cực chuẩn. |
| **Hố đen thả tệp (`Drop-to-Orb`)** | Kéo thả file vào quả cầu | Kéo thẳng ảnh, PDF hoặc đoạn text thả vào chòm sao — quả cầu hóa hố đen hút tệp vào và hiện sẵn các nút xử lý 1 chạm. |
| **Nở bóng ảnh Hologram 3D** | Nhờ AI vẽ / tạo ảnh | Quả cầu nở bung thành khối ảnh viền mờ viền sao xoay quanh, đưa chuột qua nghiêng 3D Parallax có nút Lưu / Mở ảnh / Đủ khung. |
| **Nhắc nhở biến hóa tự nhiên** | Cài đặt → *Nhắc nhở* hoặc chat | Nhập ngắn gọn (*"uống thuốc"*, *"nộp bản vẽ"*) theo giờ hằng ngày / mỗi X phút — Bot tự biến tấu thành lời nhắc có duyên đúng nhân cách, không khô khan như báo thức. |
| **Chế độ Siêu Thông Minh** | Cài đặt → *Bộ não* hoặc `/smart` | Bật tùy chọn để Bot định kỳ liếc màn hình trên **tab phụ & model riêng biệt** (tự bỏ qua nếu màn hình không đổi), đổi biểu cảm và nói chuyện tự nhiên như người ngồi cạnh. |
| **Giọng nói rảnh tay** | `Alt + V` | Ghi âm trực tiếp kèm thanh đếm giờ, chòm sao nhún nhảy theo sóng âm giọng thật. |
| **Kéo chuột nhắc nghỉ 2h** | Tùy chỉnh `30–180 phút` | Nhắc nghỉ mắt & đứng dậy vận động, kèm bàn tay sao kéo nhẹ chuột đầy tinh nghịch khi bạn ngồi làm quá sức. |
| **Song ngữ Việt / Anh** | Nút `VN \| EN` góc trên | Đổi tức thì toàn bộ giao diện, nhân cách, cách xưng hô và giọng đọc TTS. |

---

## 🧠 Chọn Bộ Não AI Theo Ý Bạn (Từ 0đ Đến Offline Hoàn Toàn)

1. **Google Gemini Web (`0đ` · Mặc định):** Đăng nhập đúng 1 lần bằng tài khoản Google của bạn trên profile Chrome/Edge/Cốc Cốc/Brave cục bộ — cookie nằm **100% trên máy bạn**. Tự quét đúng các Model trong gói tài khoản và tạo ảnh nở ngay trong quả cầu.
2. **Local Ollama / LM Studio (`0đ` · Offline 100%):** Kết nối `http://127.0.0.1:11434`, chạy `Qwen`, `Llama`, `Gemma`, `DeepSeek` ngay trên máy không cần mạng.
3. **Cloud API (`SSE Streaming <0.4s`):** Nhập API Key riêng của **Gemini API**, **OpenAI**, **DeepSeek**, **OpenRouter** hoặc endpoint tương thích OpenAI để stream chữ siêu tốc.

---

## 🚀 Cài Đặt Trong 30 Giây

### Cách 1 — Tải file cài `.exe` 1-Click *(Khuyên dùng)*
1. Tải **`PATEEEZ-Setup-1.0.0.exe`** tại mục [**Releases mới nhất**](https://github.com/despateee/pateeez/releases/latest).
2. Chạy cài đặt → đặt tên cho Bot, chọn cách xưng hô + nhân cách (*Bựa duyên, JARVIS, Chill dịu, Cộc nhưng thương, Thẳng ruột ngựa, Tăng động*) rồi đăng nhập Google (hoặc chọn Ollama/API).
3. Bấm **`Alt + Space`** ở bất kỳ đâu để bắt đầu trò chuyện!

### Cách 2 — Chạy & Build Từ Mã Nguồn (Cho Dev)
**Yêu cầu:** Windows 10/11 (x64) và [Node.js 20+](https://nodejs.org/).

```powershell
git clone https://github.com/despateee/pateeez.git
cd pateeez
npm install

# Chạy trực tiếp bản phát triển
npm start

# Đóng gói file cài đặt Windows -> dist/PATEEEZ-Setup-1.0.0.exe
npm run dist:win
```

---

## 🧩 Dạy Thêm Kỹ Năng Mới Trong 30 Giây

Vào **Cài đặt → Chung → Kho Ký Ức & Kỹ Năng** → bấm **`🧩 Skills`** (mở `%APPDATA%\pateeez\Skills\`). Chỉ cần thả thêm 1 file `.md` bất kỳ vào đó:

```markdown
# Soát Bản Vẽ CAD
> Kiểm tra nhanh layer, nét in và kích thước mặt cắt kiến trúc.

Đóng vai Kiến trúc sư trưởng. Xem ảnh mặt cắt/mặt bằng đính kèm, chỉ rõ lỗi thiếu dim, sai cao độ thông thủy hoặc xung đột kết cấu theo gạch đầu dòng ngắn gọn.
```

Gõ **`/`** trong thanh hỏi — lệnh `/skill:soat_ban_ve_cad` sẽ xuất hiện ngay lập tức!

---

## 🤝 Đóng Góp & Bản Quyền

Rất hoan nghênh mọi PR thêm biểu cảm sao mới (`orb.js`), skin shader (`orb_gl.js`), file skill `.md` cộng đồng hay bản dịch mới (`i18n.js`). Xem thêm tại [CONTRIBUTING.md](./CONTRIBUTING.md).

Nếu thấy PATEEEZ giúp góc làm việc trên Windows của bạn vui hơn một chút, cho repo xin **1 ⭐ Star** để có động lực phát triển tiếp nhé!

Phát hành theo giấy phép [MIT License](./LICENSE) © 2026 [despateee](https://github.com/despateee).
