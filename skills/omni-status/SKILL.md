---
name: omni-status
description: Diagnostics and self-healing for OmniRoute + agy-byom + Antigravity (/omni-status). Inspects ports, provider health, local API key, Windows desktop env hooks, and offers 1-click repair.
---

# `/omni-status` — Kiểm tra sức khỏe & Tự sửa lỗi OmniRoute + BYOM

Chẩn đoán toàn bộ chuỗi **Antigravity → agy-byom (24180) → OmniRoute (20128/20129)** và đề xuất sửa tự động nếu có trục trặc.

> **Helper script:**
> - Linux / macOS: `~/.gemini/config/plugins/omniroute-byom/skills/omni-setup/scripts/omni-helper.mjs`
> - Windows: `%USERPROFILE%\.gemini\config\plugins\omniroute-byom\skills\omni-setup\scripts\omni-helper.mjs`

---

## Bước 1: Thu thập thông tin chẩn đoán
Chạy lần lượt:
```bash
node <HELPER_PATH> detect
agy-byom doctor
omniroute -q providers status --base-url http://127.0.0.1:<PORT>
```
*(Nếu OmniRoute đang tắt thì bỏ qua `providers status` và ghi nhận OmniRoute offline).*

## Bước 2: Phân tích vấn đề (nếu có)
Kiểm tra 5 điểm sau:
1. **OmniRoute đang tắt?** (`ports["20128"].isOmniRoute` và `ports["20129"].isOmniRoute` đều false)
2. **`agy-byom` đang tắt?** (`ports["24180"].isAgyByom` false)
3. **Thiếu/sai OmniRoute API key hoặc chưa có provider nào?** (`agyByomConfig.omniKeyMasked` trống, hoặc `/v1/models` trả `401`, hoặc `providers list` trống)
4. **Antigravity chưa đồng bộ (`inSync=false`)?**
5. **Riêng Windows:** `windowsEnv.hasCloudCodeUrl === false` và `windowsEnv.desktopShortcutExists === false` (mở Antigravity bằng icon thường sẽ chưa thấy `[OmniRoute]`).

## Bước 3: Tự sửa lỗi (nếu phát hiện lỗi)
Nếu mọi thứ đều xanh (`Running`, `inSync=true`, `Probe ... OK`), báo cáo trạng thái sạch đẹp và dừng.

Nếu có vấn đề, dùng `ask_question` hỏi user có muốn tự sửa ngay không:
- `(Recommended) Tự động sửa tất cả vấn đề phát hiện ở trên`
- `Chỉ xem báo cáo, không thay đổi cấu hình`

Khi user chọn tự động sửa:
- Bật lại OmniRoute nếu tắt: `omniroute serve --port <PORT> --no-open --daemon`
- Bật No-Auth Providers mặc định nếu chưa có provider nào: `node <HELPER_PATH> enable-noauth --port <PORT>`
- Cấp/sửa Local API Key & cấu hình lại `agy-byom`: `node <HELPER_PATH> configure-byom --port <PORT>`
- Trên Windows nếu thiếu env/shortcut: hỏi qua `ask_question` chọn `user-env` hay `shortcut` rồi chạy `node <HELPER_PATH> windows-env --mode <user-env|shortcut>`
- Restart `agy-byom` + chạy `agy-byom sync-antigravity` + chạy lại `agy-byom doctor` để xác nhận hết lỗi.
