---
name: omni-providers
description: Interactive manager for OmniRoute providers (/omni-providers). Add, test, list, or remove No-Auth Providers, API Key Providers, OAuth Providers, and Local Providers using ask_question.
---

# `/omni-providers` — Quản lý Provider cho OmniRoute

Workflow tương tác giúp thành viên team thêm/kiểm tra/gỡ các nguồn model miễn phí hoặc API key cá nhân trong OmniRoute bằng trắc nghiệm (`ask_question`), không cần nhớ cú pháp CLI.

> **Helper script:**
> - Linux / macOS: `~/.gemini/config/plugins/omniroute-byom/skills/omni-setup/scripts/omni-helper.mjs`
> - Windows: `%USERPROFILE%\.gemini\config\plugins\omniroute-byom\skills\omni-setup\scripts\omni-helper.mjs`

---

## Bước 1: Kiểm tra trạng thái hiện tại
Chạy:
```bash
node <HELPER_PATH> detect
omniroute -q providers list --base-url http://127.0.0.1:<PORT>
```
*(Xác định `<PORT>` từ `detect` — mặc định `20128`, hoặc `20129` nếu đang chạy phụ).*

## Bước 2: Chọn thao tác (`ask_question`)
Hỏi user muốn làm gì:
- `(Recommended) Thêm API Key Providers — Free-tier ổn định cho chat dài (Google AI Studio, OpenRouter :free, NVIDIA NIM, Groq, Cerebras, SambaNova, Mistral, Cloudflare Workers AI)`
- `Kết nối OAuth Providers (GitHub Copilot, Kiro AI, Amazon Q, Qoder, Cursor, Zed)`
- `Kết nối Local Providers (Ollama, LM Studio, vLLM, llama.cpp)`
- `Thêm No-Auth Providers (0đ dùng thử, chỉ hợp chat ngắn <10 tin nhắn)`
- `Kiểm tra sức khỏe tất cả kết nối hiện có (test-all)`
- `Xóa bớt một provider đã kết nối (ví dụ gỡ No-Auth demo sau khi đã có API Key)`

## Bước 3: Thực thi theo lựa chọn

### A. Thêm `No-Auth Providers`
Cho chọn multi-select từ:
- `uncloseai`
- `duckduckgo-web`
- `cloudflare-playground`
- `aihorde`

Chạy:
```bash
node <HELPER_PATH> enable-noauth --port <PORT> --providers <comma_separated_ids>
```

### B. Thêm `API Key Providers`
1. Cho chọn multi-select các provider:
   - `gemini` — Google AI Studio (`https://aistudio.google.com/apikey`)
   - `openrouter` — OpenRouter `:free` (`https://openrouter.ai/keys`)
   - `nvidia` — NVIDIA NIM (`https://build.nvidia.com`)
   - `groq` — Groq (`https://console.groq.com/keys`)
   - `cerebras` — Cerebras (`https://cloud.cerebras.ai`)
   - `sambanova` — SambaNova (`https://cloud.sambanova.ai`)
   - `mistral` — Mistral (`https://console.mistral.ai`)
   - `cloudflare-ai` — Cloudflare Workers AI (`https://dash.cloudflare.com`)
2. Nhắc user dán key (hoặc nhập provider khác từ danh sách `omniroute providers available --search <tên>`).
3. Nạp key an toàn qua stdin và **mặc định bật `importFreeModelsOnly: true`** (trừ khi user yêu cầu dùng cả model trả phí) để chỉ nhập các model miễn phí:
   - Linux / macOS: `printf '%s' "<KEY>" | omniroute -q providers add <id> --base-url http://127.0.0.1:<PORT> --provider-specific-data '{"importFreeModelsOnly":true}' --credential-stdin --yes`
   - Windows PowerShell: `"<KEY>" | omniroute -q providers add <id> --base-url http://127.0.0.1:<PORT> --provider-specific-data '{"importFreeModelsOnly":true}' --credential-stdin --yes`
4. Chạy `omniroute -q providers test-all --base-url http://127.0.0.1:<PORT>` để kích hoạt kết nối ngay. *(Nếu là `openrouter` và user muốn kéo thêm các model `:free` mới phát hành từ `/models`, nhắc user bấm **Đồng bộ** trong Dashboard `http://localhost:<PORT>`).*

### C. Kết nối `OAuth Providers`
Cho chọn từ: `copilot` (GitHub Copilot), `kiro` (Kiro AI), `cursor` (Cursor IDE), `zed` (Zed IDE).
Chạy theo provider tương ứng:
- `copilot`: `omniroute -q oauth start --provider copilot --no-browser`
- `kiro`: `omniroute -q oauth start --provider kiro --social google --no-browser` (hoặc `--social github`)
- `cursor` / `zed`: `omniroute -q oauth start --provider <cursor|zed> --import-from-system`
Hướng dẫn user hoàn tất đăng nhập trên trình duyệt hoặc nhập device code, sau đó kiểm tra lại `omniroute -q oauth status`.

### D. Kết nối `Local Providers`
Cho chọn từ: `ollama-local`, `lm-studio`, `vllm`, `llama-cpp` (hoặc chạy `agy-byom detect-local`).
Chạy:
```bash
omniroute -q providers add <id> --base-url http://127.0.0.1:<PORT> --no-credential --yes
```

### E. Kiểm tra hoặc Xóa
- **Test all:** `omniroute -q providers test-all --base-url http://127.0.0.1:<PORT>`
- **Xóa:** Cho user chọn ID/Name từ `providers list`, xác nhận rồi chạy:
  `omniroute -q providers remove <idOrName> --base-url http://127.0.0.1:<PORT>`

## Bước 4: Kiểm tra lại
Sau khi thêm/xóa, chạy:
```bash
omniroute -q providers test-all --base-url http://127.0.0.1:<PORT>
agy-byom doctor
```
Tóm tắt kết quả rõ ràng cho user.
