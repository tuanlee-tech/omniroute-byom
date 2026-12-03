# OmniRoute + BYOM Team Setup (`omniroute-byom`)

Plugin giúp cả team cài đặt và quản lý luồng **Antigravity → agy-byom (24180) → OmniRoute (20128)** chỉ với vài click chọn trên mọi hệ điều hành (**Linux, macOS, Windows**), hỗ trợ từ máy trắng tinh 0đ đến mở rộng Free-tier API Key / OAuth / Local LLM.

---

## Cài đặt nhanh cho thành viên mới

### Linux / macOS
```bash
git clone https://github.com/tuanlee-tech/omniroute-byom.git ~/.gemini/config/plugins/omniroute-byom
```

### Windows (PowerShell)
```powershell
git clone https://github.com/tuanlee-tech/omniroute-byom.git "$env:USERPROFILE\.gemini\config\plugins\omniroute-byom"
```

Sau đó mở **Antigravity** và gõ **`/omni-setup`** — Agent sẽ tự kiểm tra OS, cài đặt thành phần thiếu và hướng dẫn bạn chọn theo dạng trắc nghiệm.

---

## Các lệnh Slash có sẵn

| Lệnh | Công dụng |
| :--- | :--- |
| **`/omni-setup`** | Cài đặt từ máy trắng tinh: kiểm tra Node.js, cài OmniRoute + `agy-byom`, xử lý xung đột cổng `20128`, bật nguồn model và đồng bộ vào Antigravity. |
| **`/omni-providers`** | Thêm, kiểm tra sức khỏe hoặc gỡ các provider (**No-Auth**, **API Key**, **OAuth**, **Local**). |
| **`/omni-combos`** | Chọn các Auto-Combo hiển thị trong Antigravity (`auto/best-free`, `auto/coding:free`, `auto/best-coding`, `auto/best-reasoning`, `auto/best-fast`, `auto/offline`). |
| **`/omni-status`** | Chẩn đoán lỗi cổng, service, API key, biến môi trường Windows và tự sửa lỗi 1-click. |

---

## Các nhóm Provider hỗ trợ trong OmniRoute

| Nhóm Provider | Mô tả | Lựa chọn tiêu biểu |
| :--- | :--- | :--- |
| **API Key Providers** *(Khuyên dùng)* | Free-tier ổn định cho chat dài, coding & viết tài liệu (nên gắn 2–3 nguồn để tự fallback) | `gemini` (Google AI Studio — 1M context), `openrouter` (`:free`), `nvidia` (NVIDIA NIM), `groq`, `cerebras`, `sambanova`, `mistral` |
| **OAuth Providers** | Đăng nhập bằng tài khoản/app sẵn có | `github` (GitHub Copilot), `kiro`, `amazon-q`, `qoder`, `cursor`, `zed` |
| **Local Providers** | Chạy model trực tiếp trên máy (0đ, không giới hạn) | `ollama-local`, `lm-studio`, `vllm`, `llama-cpp` (`auto/offline`) |
| **No-Auth Providers** *(Dùng thử)* | 0đ không cần đăng ký (giới hạn ~10 tin nhắn/chat, chỉ hợp test ngắn) | `uncloseai`, `duckduckgo-web`, `cloudflare-playground`, `aihorde` |

---

## Lưu ý khi sử dụng
- **Khởi động lại Antigravity** sau khi chạy `/omni-setup` hoặc `/omni-combos` để ứng dụng nạp danh sách model mới.
- **Trên Windows:** Mở Antigravity bằng icon mặc định sẽ không tự nạp biến môi trường `CLOUD_CODE_URL=http://127.0.0.1:24180`. Khi chạy `/omni-setup`, chọn 1 trong 2 phương án:
  1. **Máy cá nhân (Khuyên dùng):** Lưu cố định biến môi trường cấp User — từ lần sau mở icon bình thường là thấy `[OmniRoute]`.
  2. **Máy công ty (khóa quyền User Env):** Tạo shortcut Desktop `Antigravity (BYOM)` trỏ tới `%APPDATA%\agy-byom\launch-antigravity.cmd`.
