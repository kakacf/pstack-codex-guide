# pstack × Codex 工具對照與實戰指南

🌐 **線上網頁直接瀏覽**：[https://kakacf.github.io/pstack-codex-guide/](https://kakacf.github.io/pstack-codex-guide/)

將 [michael-denyer/pstack-claude `v0.9.176`](https://github.com/michael-denyer/pstack-claude/blob/v0.9.176/plugins/pstack/skills/poteto-mode/references/codex-tools.md) 的 `codex-tools.md` 整理為繁體中文互動式靜態網頁，方便在使用 Codex 執行 `pstack` 時快速查閱：

- **情境速查**：依常見卡關情境快速定位對照規則與技能特例。
- **工具動作與內建技能對照**：16 項工具動作與 4 項驅動/內建技能對照表（支援即時搜尋與分類篩選）。
- **子代理生命週期與派發規則**：涵蓋 `close_agent` / `interrupt_agent`、`wait_agent`、worktree 隔離與 `codex-session-effort.mjs`。
- **21 個技能 Codex 特例探索器**：支援搜尋、分類、`#skill-<name>` 錨點自動展開與一鍵複製指令。
- **模型配置、Hook 與沙盒權限**：整理 `[permissions.pstack]` 設定、`AGENTS.md` 對應與隨附腳本。

## 線上閱讀

- 完整指南：[https://kakacf.github.io/pstack-codex-guide/](https://kakacf.github.io/pstack-codex-guide/)
- 技能特例直達範例（`why`）：[https://kakacf.github.io/pstack-codex-guide/#skill-why](https://kakacf.github.io/pstack-codex-guide/#skill-why)

## 本機預覽

```bash
python -m http.server 8765 --bind 127.0.0.1
```

接著在瀏覽器開啟 `http://localhost:8765`。
