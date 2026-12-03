---
name: omni-setup
description: Interactive zero-config setup for OmniRoute + agy-byom + Antigravity on Linux, macOS, and Windows (/omni-setup). Detects OS, installs missing dependencies, resolves port conflicts, configures No-Auth / API Key / OAuth / Local Providers, and syncs Auto-Combos to Antigravity.
---

# `/omni-setup` — Cài đặt tự động OmniRoute + agy-byom

Luồng tương tác kiểu `/grill-me` giúp cài đặt từ máy trắng tinh trên **Linux / macOS / Windows**. Luôn dùng **`ask_question`** cho các bước lựa chọn, ưu tiên đường mặc định 0đ nhanh nhất nhưng cho phép mở rộng hoặc nhập câu trả lời tùy chỉnh (`Other`).

> **Đường dẫn script helper:**
> - Linux / macOS: `~/.gemini/config/plugins/omniroute-byom/skills/omni-setup/scripts/omni-helper.mjs`
> - Windows: `%USERPROFILE%\.gemini\config\plugins\omniroute-byom\skills\omni-setup\scripts\omni-helper.mjs`

---

## Bước 1: Kiểm tra OS & Node.js (>= 18)
1. Kiểm tra `node -v`.
2. Nếu chưa có Node.js (>= 18), cài theo OS (hỏi xác nhận qua `ask_question` nếu cần cài tự động):
   - **Windows (`win32`):** `winget install -e --id OpenJS.NodeJS.LTS`
   - **macOS (`darwin`):** `brew install node` (hoặc hướng dẫn cài từ `https://nodejs.org/` nếu chưa có Homebrew)
   - **Linux (`linux`):** `curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash` + `nvm install --lts`, hoặc `sudo apt-get install -y nodejs npm` / `sudo dnf install -y nodejs npm`.

## Bước 2: Quét môi trường & cổng bằng `omni-helper.mjs`
Chạy:
```bash
node ~/.gemini/config/plugins/omniroute-byom/skills/omni-setup/scripts/omni-helper.mjs detect
```
*(Trên Windows dùng `%USERPROFILE%\.gemini\config\plugins\omniroute-byom\skills\omni-setup\scripts\omni-helper.mjs`).*

Đọc kết quả JSON (`os`, `binaries`, `ports`, `agyByomConfig`, `windowsEnv`) để biết máy đang thiếu gì.

## Bước 3: Cài đặt `omniroute` và `agy-byom` nếu thiếu
- Nếu `binaries.omniroute` là `null`:
  ```bash
  npm install -g omniroute
  ```
- Nếu `binaries.agyByom` là `null`:
  - **Linux / macOS:**
    ```bash
    curl -fsSL https://raw.githubusercontent.com/minhdevtry/agy-byom/main/get.sh | bash
    ```
  - **Windows (PowerShell):**
    ```powershell
    irm https://raw.githubusercontent.com/minhdevtry/agy-byom/main/get.ps1 | iex
    ```
- Đảm bảo service nền & plugin `agy-byom` đã được cài:
  ```bash
  agy-byom install
  agy-byom install-plugin
  ```

## Bước 4: Xử lý xung đột cổng (`20128`) & khởi động OmniRoute
- Nếu `ports["20128"].listening === true` và `ports["20128"].isOmniRoute === false` (ví dụ bị `9router` hoặc app khác chiếm):
  Dùng `ask_question` hỏi user:
  - `(Recommended) Dừng ứng dụng đang chiếm cổng 20128 và chạy OmniRoute ở cổng mặc định 20128`
  - `Giữ nguyên ứng dụng cũ và chạy OmniRoute ở cổng 20129`
- Chọn `PORT` (`20128` hoặc `20129`). Nếu OmniRoute chưa chạy trên `PORT`, khởi động:
  ```bash
  omniroute serve --port <PORT> --no-open --daemon
  ```
- Bật tự khởi động cùng hệ thống (nếu OS hỗ trợ, ví dụ Linux systemd):
  ```bash
  omniroute -q autostart enable
  ```

## Bước 5: Chọn nguồn Provider (Hỏi đáp kiểu `/grill-me`)
Dùng `ask_question` (`is_multi_select: true`) hỏi user muốn bật nhóm provider nào của OmniRoute:
- `(Recommended) API Key Providers — Free-tier ổn định cho coding & tài liệu dài (gắn 2–3 nguồn để tự fallback: Google AI Studio, OpenRouter :free, NVIDIA NIM, Groq)`
- `OAuth Providers — Đăng nhập bằng tài khoản sẵn có (GitHub Copilot, Kiro AI, Amazon Q, Qoder, Cursor, Zed)`
- `No-Auth Providers — 0đ dùng thử ngay không cần đăng ký (chỉ hợp chat ngắn <10 tin nhắn, không ổn định cho chat dài)`
- `Local Providers — Chạy model local trên máy (Ollama, LM Studio, vLLM, llama.cpp)`

Thực thi theo lựa chọn của user:

### 5A. Nếu chọn `No-Auth Providers`
*(Lưu ý cho user: No-Auth demo như `cloudflare-playground` giới hạn 10 tin nhắn/chat & 128k context, nên gỡ bỏ sau khi đã gắn API Key Providers).*
Chạy:
```bash
node <HELPER_PATH> enable-noauth --port <PORT>
```

### 5B. Nếu chọn `API Key Providers`
1. Dùng `ask_question` (`is_multi_select: true`) cho user chọn (khuyên chọn ít nhất 2 provider để tránh `429`):
   - `(Recommended) gemini — Google AI Studio, context 1M tokens (https://aistudio.google.com/apikey)`
   - `(Recommended) openrouter — OpenRouter :free models (https://openrouter.ai/keys)`
   - `(Recommended) nvidia — NVIDIA NIM free tier (https://build.nvidia.com)`
   - `groq — Groq tốc độ siêu nhanh (https://console.groq.com/keys)`
   - `cerebras — Cerebras free tier (https://cloud.cerebras.ai)`
   - `sambanova — SambaNova free tier (https://cloud.sambanova.ai)`
   - `mistral — Mistral free tier (https://console.mistral.ai)`
   - `cloudflare-ai — Cloudflare Workers AI (https://dash.cloudflare.com)`
2. Nhắc user dán API key theo từng provider đã chọn (hoặc chọn bỏ qua). **Không lưu secret vào shell history** — truyền qua stdin và **mặc định bật `importFreeModelsOnly: true`** (trừ khi user yêu cầu dùng model trả phí) để chỉ nhập các model miễn phí:
   - Linux / macOS:
     ```bash
     printf '%s' "<API_KEY>" | omniroute -q providers add <provider_id> --base-url http://127.0.0.1:<PORT> --provider-specific-data '{"importFreeModelsOnly":true}' --credential-stdin --yes
     ```
   - Windows (PowerShell):
     ```powershell
     "<API_KEY>" | omniroute -q providers add <provider_id> --base-url http://127.0.0.1:<PORT> --provider-specific-data '{"importFreeModelsOnly":true}' --credential-stdin --yes
     ```
3. Kích hoạt & kiểm tra ngay tất cả provider vừa thêm:
   ```bash
   omniroute -q providers test-all --base-url http://127.0.0.1:<PORT>
   ```
   *(Với các aggregator như `openrouter`, sau `test-all` là đã chạy được ngay; nếu muốn kéo thêm các model `:free` mới phát hành từ `/models` của upstream, nhắc user bấm thêm nút **Đồng bộ** 1 lần trong Dashboard `http://localhost:<PORT>`).*

### 5C. Nếu chọn `OAuth Providers`
1. Dùng `ask_question` (`is_multi_select: true`) cho user chọn:
   - `copilot — GitHub Copilot (device code flow)`
   - `kiro — Kiro AI (free tier, chọn social google|github)`
   - `cursor — Cursor IDE (import session trên máy)`
   - `zed — Zed IDE (import session trên máy)`
2. Chạy cho từng provider được chọn và hướng dẫn user xác nhận trên trình duyệt / mã thiết bị:
   - `copilot`: `omniroute -q oauth start --provider copilot --no-browser`
   - `kiro`: `omniroute -q oauth start --provider kiro --social google --no-browser` (hoặc `--social github`)
   - `cursor` / `zed`: `omniroute -q oauth start --provider <cursor|zed> --import-from-system`

### 5D. Nếu chọn `Local Providers`
1. Dùng `ask_question` chọn runtime local (`ollama-local`, `lm-studio`, `vllm`, `llama-cpp`) hoặc chạy `agy-byom detect-local`.
2. Thêm vào OmniRoute:
   ```bash
   omniroute -q providers add <local_id> --base-url http://127.0.0.1:<PORT> --no-credential --yes
   ```

## Bước 6: Xử lý riêng trên Windows (`os === "win32"`)
**Chỉ chạy bước này khi `detect` báo `os === "win32"`**. Dùng `ask_question` hỏi user:
- `(Recommended) Máy cá nhân: Lưu cố định biến môi trường cấp User (CLOUD_CODE_URL=http://127.0.0.1:24180) để mở icon Antigravity bình thường là nhận`
- `Máy công ty: Không sửa biến môi trường hệ thống, tạo shortcut Desktop qua launch-antigravity.cmd`

Thực thi tương ứng:
- Máy cá nhân:
  ```bash
  node <HELPER_PATH> windows-env --mode user-env
  ```
- Máy công ty: chạy `agy-byom sync-antigravity` trước rồi tạo shortcut:
  ```bash
  node <HELPER_PATH> windows-env --mode shortcut
  ```

## Bước 7: Tự tạo Local API Key, cấu hình `agy-byom`, Sync & Doctor
1. Chọn danh sách Auto-Combo (mặc định: `auto/best-coding,auto/best-reasoning,auto/best-fast`; chỉ thêm `auto/best-free,auto/coding:free` nếu user dùng No-Auth, hoặc `,auto/offline` nếu bật Local Providers).
2. Chạy `configure-byom` (tự tạo Local API Key trong OmniRoute, ghi `~/.config/agy-byom/config.json` mode `0600`, verify HTTP `200`):
   ```bash
   node <HELPER_PATH> configure-byom --port <PORT> --combos auto/best-coding,auto/best-reasoning,auto/best-fast
   ```
3. Khởi động lại service `agy-byom`:
   - **Linux:** `systemctl --user restart agy-byom.service`
   - **macOS:** `launchctl kickstart -k "gui/$(id -u)/io.agy.byom" || agy-byom install`
   - **Windows:** `agy-byom.exe install`
4. Đồng bộ và kiểm tra sức khỏe toàn hệ thống:
   ```bash
   agy-byom sync-antigravity
   agy-byom doctor
   ```
5. Báo cáo ngắn gọn kết quả cho user (cổng OmniRoute, các provider đã bật, danh sách model `[OmniRoute] ...` trong Antigravity) và **nhắc user khởi động lại Antigravity** để bộ chọn model tải lại danh sách mới.
