---
name: omni-combos
description: Interactive Auto-Combo selector and Antigravity sync for OmniRoute (/omni-combos). Lets users pick free or smart Auto-Combos, create custom combos, and sync into agy-byom + Antigravity.
---

# `/omni-combos` — Chọn & Đồng bộ Auto-Combo vào Antigravity

Cho phép chọn các **Auto-Combo** của OmniRoute (`auto/best-free`, `auto/coding:free`, `auto/best-coding`, `auto/best-reasoning`, `auto/best-fast`, `auto/offline` hoặc combo tự tạo) để hiển thị trong bộ chọn model của Antigravity.

> **Helper script:**
> - Linux / macOS: `~/.gemini/config/plugins/omniroute-byom/skills/omni-setup/scripts/omni-helper.mjs`
> - Windows: `%USERPROFILE%\.gemini\config\plugins\omniroute-byom\skills\omni-setup\scripts\omni-helper.mjs`

---

## Bước 1: Kiểm tra trạng thái & combo hiện có
Chạy:
```bash
node <HELPER_PATH> detect
omniroute -q combo list --base-url http://127.0.0.1:<PORT>
```

## Bước 2: Hỏi user muốn đồng bộ các Auto-Combo nào (`ask_question`)
Dùng `ask_question` (`is_multi_select: true`) cho user tick chọn (hoặc gõ tên combo tùy chỉnh):
- `(Recommended) auto/best-free — Tự chọn model miễn phí tốt nhất tổng thể`
- `(Recommended) auto/coding:free — Chuyên lập trình miễn phí, tự fallback khi hết quota`
- `auto/best-coding — Model mạnh nhất cho code (ưu tiên API Key / OAuth đã gắn)`
- `auto/best-reasoning — Model suy luận sâu / lập kế hoạch`
- `auto/best-fast — Phản hồi nhanh cho tác vụ nhẹ`
- `auto/offline — Chỉ dùng model Local (Ollama / LM Studio)`

*(Nếu user muốn tạo combo riêng, hỗ trợ chạy `omniroute combo suggest` hoặc `omniroute combo create <name>` trước).*

## Bước 3: Cập nhật `agy-byom` & Đồng bộ Antigravity
1. Chạy `configure-byom` với danh sách combo đã chọn:
   ```bash
   node <HELPER_PATH> configure-byom --port <PORT> --combos <comma_separated_combos>
   ```
2. Khởi động lại service `agy-byom`:
   - **Linux:** `systemctl --user restart agy-byom.service`
   - **macOS:** `launchctl kickstart -k "gui/$(id -u)/io.agy.byom" || agy-byom install`
   - **Windows:** `agy-byom.exe install`
3. Đồng bộ sang Antigravity và kiểm tra:
   ```bash
   agy-byom sync-antigravity
   agy-byom doctor
   ```

## Bước 4: Báo cáo
Liệt kê các label `[OmniRoute] ...` đã có sẵn trong model picker của Antigravity và kết quả probe từ `agy-byom doctor`.
