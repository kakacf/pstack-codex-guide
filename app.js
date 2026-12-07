// 情境速查資料
const SCENARIOS = {
  subagent: {
    title: "改用 spawn_agent 派發子代理，並手動建立獨立 Worktree",
    body: "Codex 的 spawn_agent 本身就會與當前回合並行，不需要 run_in_background；沒有 poteto-agent 類型，請在 prompt 指示子代理先完整閱讀 poteto-mode 技能。若子代理需要改檔，務必先用 git worktree add -b 建立獨立工作樹。",
    links: [
      { label: "查看代理生命週期 ↗", href: "#agents" },
      { label: "swarm 特例 ↗", href: "#skill-swarm" },
      { label: "工具動作對照 ↗", href: "#tools" }
    ]
  },
  principle: {
    title: "用 shell 直接讀取被隱藏的 Principle 檔案",
    body: "principle-* 葉節點因 agents/openai.yaml 設定不會出現在 Codex 的技能清單中。請用 shell 直接讀取 <poteto-mode-dir>/../principle-<title>/SKILL.md；若技能參照了 loop 或 run 等 Claude 內建技能，請見工具對照表的「驅動與內建技能」分類。",
    links: [
      { label: "查看 Principle 讀取對照 ↗", href: "#tools" },
      { label: "figure-it-out 特例 ↗", href: "#skill-figure-it-out" },
      { label: "typescript-best-practices ↗", href: "#skill-typescript-best-practices" }
    ]
  },
  session: {
    title: "改讀 $CODEX_HOME/sessions 與 SQLite 狀態索引",
    body: "不可讀取 ~/.claude/projects/（那是 Claude Code 的紀錄）。Codex 的對話紀錄位於 ${CODEX_HOME:-~/.codex}/sessions/YYYY/MM/DD/（與 archived_sessions/），且 revert 後需透過 state 資料庫的 threads.rollout_path 依 thread ID 對應，不能只靠檔名順序或修改時間。",
    links: [
      { label: "recall 紀錄搜尋特例 ↗", href: "#skill-recall" },
      { label: "show-me-your-work 審計 ↗", href: "#skill-show-me-your-work" },
      { label: "automate-me 挖礦範圍 ↗", href: "#skill-automate-me" }
    ]
  },
  model: {
    title: "檢查 Schema 後代入 Codex 模型與 codex-session-effort.mjs",
    body: "先確認 spawn_agent 是否暴露 model 與 reasoning_effort 欄位。需要繼承當前 session 的 effort 時，每回合都要執行 node <poteto-mode-dir>/scripts/codex-session-effort.mjs，不可猜測或沿用上一回合的值；多模型面板請使用不同系列的 Codex 模型。",
    links: [
      { label: "模型與 Effort 配置 ↗", href: "#setup" },
      { label: "arena 跨模型裁判 ↗", href: "#skill-arena" },
      { label: "interrogate 對抗面板 ↗", href: "#skill-interrogate" }
    ]
  },
  sandbox: {
    title: "依 Approval Policy 申請提權或設定 [permissions.pstack]",
    body: "workspace-write 沙盒會將 .git 設為唯讀，導致 resume.mjs begin/publish 寫入共用目錄時回傳 EPERM。若為 on-request 請用 require_escalated 申請授權；若為 never 請在 ~/.codex/config.toml 設定 [permissions.pstack] 並搭配 codex exec -c 'default_permissions=\"pstack\"'。",
    links: [
      { label: "沙盒權限設定範例 ↗", href: "#sandbox" },
      { label: "隨附腳本說明 ↗", href: "#sandbox" }
    ]
  },
  skill: {
    title: "檢查 21 個有 Codex 額外規則的技能卡片",
    body: "例如 why 需從 Codex 暴露的工具清單列舉 MCP 伺服器（不看 .mcp.json）；reflect 不可編輯 plugins/cache 內的安裝檔，而應複製到 .agents/skills/ 或 ~/.codex/skills/。點擊下方探索器或直接跳轉對應技能卡片。",
    links: [
      { label: "why 追查理由 ↗", href: "#skill-why" },
      { label: "reflect 反思與儲存位置 ↗", href: "#skill-reflect" },
      { label: "探索全部 21 個技能 ↓", href: "#skills" }
    ]
  }
};

// 16 項工具動作 + 4 項驅動與內建技能對照
const TOOLS = [
  { cat: "files", catLabel: "檔案與搜尋", action: "讀取檔案", codex: "shell（cat, head, tail）", detail: "直接以 shell 指令讀取檔案內容與指定行數。" },
  { cat: "files", catLabel: "檔案與搜尋", action: "建立 / 編輯 / 刪除檔案", codex: "apply_patch", detail: "統一透過 apply_patch 進行檔案變更。" },
  { cat: "files", catLabel: "檔案與搜尋", action: "執行 Shell 指令", codex: "shell", detail: "直接呼叫 shell 工具。" },
  { cat: "files", catLabel: "檔案與搜尋", action: "搜尋檔案內容 / 尋找檔案", codex: "shell（rg, grep, find, ls）", detail: "使用終端機搜尋工具替代 Claude 的 Grep/Glob。" },
  { cat: "files", catLabel: "檔案與搜尋", action: "抓取網頁 URL", codex: "shell 搭配 curl / wget", detail: "在終端機中抓取遠端內容。" },
  { cat: "files", catLabel: "檔案與搜尋", action: "網路搜尋", codex: "web_search", detail: "直接對應 Codex 的 web_search 工具。" },
  { cat: "drivers", catLabel: "技能與原理", action: "呼叫技能（Skill / /command）", codex: "原生載入技能", detail: "Codex 會原生載入技能，直接依呈現的指示執行即可。" },
  { cat: "drivers", catLabel: "技能與原理", action: "讀取 Principle 葉節點（principle-<title>）", codex: "shell 讀取 SKILL.md", detail: "因 agents/openai.yaml 會隱藏葉節點，請用 shell 讀取 <poteto-mode-dir>/../principle-<title>/SKILL.md（kebab-case）。" },
  { cat: "agents", catLabel: "子代理與任務", action: "派發子代理（Agent / Task）", codex: "spawn_agent", detail: "預設即與當前回合並行，需檢查暴露的 Schema 欄位。" },
  { cat: "agents", catLabel: "子代理與任務", action: "同回合平行派發 N 個子代理", codex: "同一回應呼叫 N 次 spawn_agent", detail: "不需額外背景旗標，一次發出多個 spawn_agent 即可。" },
  { cat: "agents", catLabel: "子代理與任務", action: "等待子代理結果", codex: "wait_agent", detail: "行為依 Session 暴露 close_agent 或 interrupt_agent 而不同，詳見「代理生命週期」。" },
  { cat: "agents", catLabel: "子代理與任務", action: "停止子代理（TaskStop）", codex: "close_agent 或 interrupt_agent", detail: "依當前 Session 暴露的工具擇一使用；interrupt 只停當前回合，不會釋放執行緒額度。" },
  { cat: "agents", catLabel: "子代理與任務", action: "追蹤任務（TaskCreate / TodoWrite）", codex: "update_plan", detail: "使用 Codex 的 update_plan 維護步驟清單。" },
  { cat: "agents", catLabel: "子代理與任務", action: "向人類詢問單選題（AskUserQuestion）", codex: "request_user_input 或純文字", detail: "僅在支援結構化問題的模式（如互動式 Plan mode）使用 request_user_input；其餘情況（尤其必要決策或核准）請用純文字提問，避免 Codex 在無回應時自行決定。" },
  { cat: "records", catLabel: "紀錄與儲存", action: "讀取工作區 Session 紀錄", codex: "${CODEX_HOME:-~/.codex}/sessions/YYYY/MM/DD/", detail: "不可用 claude-project-dir.mjs。需透過 state DB 的 threads.rollout_path 依 thread ID 對應（舊檔可能為 .jsonl.zst，用 zstd -dc 讀取），且僅限 payload.cwd 屬於當前工作區或 worktree 的紀錄（Eval 除外）。" },
  { cat: "records", catLabel: "紀錄與儲存", action: "定位 Autopilot 程式儲存區", codex: "Git 共用目錄下的 pstack/orchestrate/<slug>/", detail: "與 Resume storage 共用同一個 Git common directory，讓 linked worktree 共享目標與決策軌跡；寫入需注意沙盒權限。" },
  { cat: "drivers", catLabel: "驅動與內建技能", action: "run（驅動 CLI/TUI 驗證修改）", codex: "shell 親自執行並觀察輸出", detail: "透過 shell 實際執行應用程式並確認真實輸出。" },
  { cat: "drivers", catLabel: "驅動與內建技能", action: "Project UI driver", codex: "現有自動化工具或交由使用者手動檢查", detail: "未實際觀察到產物前不可宣稱完成。" },
  { cat: "drivers", catLabel: "驅動與內建技能", action: "plugin-dev:skill-development", codex: "平台規範 / writing-skills", detail: "保留 name + description frontmatter 與漸進式揭露結構。" },
  { cat: "drivers", catLabel: "驅動與內建技能", action: "loop（定期重試，用於 babysit）", codex: "自行依節奏重跑或用排程任務", detail: "Codex 沒有內建 loop 技能，需手動依節奏重執行或使用 Codex scheduled task。" }
];

// 21 個 Per-skill notes
const SKILLS = [
  {
    id: "why",
    cat: "understand",
    catLabel: "理解與推理",
    title: "追查理由（MCP 與決策）",
    summary: "從 Codex 暴露給當前 Session 的工具清單列舉 MCP 伺服器，不讀取 .mcp.json 或執行 claude mcp list。",
    note: "在 Codex 執行 why 時，凡涉及檢查可用 MCP 伺服器，必須以當前工作階段實際暴露給 Codex 的工具清單為準，而不是去讀 Claude 的設定檔。",
    prompt: "$pstack:why 為什麼付款採非同步事件？從提交紀錄與當前可用工具查明原因",
    raw: "List MCP servers from the tools Codex exposes to the session, not from `.mcp.json` or `claude mcp list`."
  },
  {
    id: "interrogate",
    cat: "review",
    catLabel: "審查與對戰",
    title: "對抗式詰問",
    summary: "將 subagent_type 與 model 對應到 spawn_agent，並確保對抗面板維持跨模型多樣性。",
    note: "替換為你設定的 Codex 模型；若當前環境僅有單一模型家族或無 model 欄位，需透過 reasoning_effort 拉開差異並於結論註記。",
    prompt: "$pstack:interrogate 針對這份 API 設計進行對抗式審查，維持模型多樣性",
    raw: "The `subagent_type`/`model` dispatch fields map to `spawn_agent`; substitute your configured Codex models and keep the adversary panel model-diverse."
  },
  {
    id: "arena",
    cat: "review",
    catLabel: "審查與對戰",
    title: "多模型競技場",
    summary: "平行候選與交叉裁判皆改用 spawn_agent；僅在確認裁判與暫定勝出者屬不同模型家族時執行 Phase C。",
    note: "若裁判的模型家族未知，或與暫定勝出者屬於同一家族，應回報已跳過跨家族檢查（Phase C），並直接繼續 Phase D 計分。",
    prompt: "$pstack:arena 針對架構方案啟動多模型候選與交叉審查",
    raw: "The parallel candidates and the cross-judge map to `spawn_agent`; substitute your configured Codex models for the runners and the cross-judge pool (see Model names above). Run Phase C only when the effective judge and provisional winner are known to be different families. If the judge's family is unknown or repeats the winner's family, report the skipped cross-family check and continue with Phase D scoring."
  },
  {
    id: "architect",
    cat: "review",
    catLabel: "審查與對戰",
    title: "架構設計",
    summary: "大型或具爭議的設計會進入 arena 流程，因此同樣適用 spawn_agent 扇出與 Codex 模型替換。",
    note: "當 architect 觸發 arena 時，請依 arena 的模型面板與 Phase C 規則執行。",
    prompt: "$pstack:architect 規劃多租戶權限隔離架構",
    raw: "A large or contested design goes through the **arena** skill, so its `spawn_agent` fan-out and model substitution apply here too."
  },
  {
    id: "no-comments",
    cat: "review",
    catLabel: "審查與對戰",
    title: "清除多餘註解",
    summary: "沒有 comment-sicko 子代理類型；改派 spawn_agent 先完整閱讀 comment-sicko.md。",
    note: "在 spawn_agent 指令中要求子代理先閱讀 poteto-mode/references/agents/comment-sicko.md 全文。",
    prompt: "$pstack:no-comments 檢查這次 diff 是否有多餘註解",
    raw: "There is no `comment-sicko` subagent type; see Subagent policy above."
  },
  {
    id: "thermos",
    cat: "review",
    catLabel: "審查與對戰",
    title: "雙重核彈級審查",
    summary: "沒有 thermo-nuclear 專用子代理類型；改派兩個 spawn_agent 分別閱讀對應審查技能。",
    note: "兩個 spawn_agent 須各自完整閱讀 thermo-nuclear-review 或 thermo-nuclear-code-quality-review，且僅審查 prompt 中提供的 diff 與檔案內容。",
    prompt: "$pstack:thermos 對目前變更執行雙重獨立審查",
    raw: "There are no thermo-nuclear subagent types; see Subagent policy above."
  },
  {
    id: "how",
    cat: "understand",
    catLabel: "理解與推理",
    title: "追蹤實作機制",
    summary: "單一唯讀探索子代理對應為 spawn_agent，並於指令中禁止修改檔案。",
    note: "探索角色本身不強制唯讀，務必在 prompt 明確指示保持檔案未變更。",
    prompt: "$pstack:how 追蹤這個 webhook 重試機制的完整執行路徑",
    raw: "The one read-only subagent maps to `spawn_agent`."
  },
  {
    id: "teach",
    cat: "understand",
    catLabel: "理解與推理",
    title: "技術教學拆解",
    summary: "平行執行 how 與 why 對應為 spawn_agent 扇出；圖片生成改用設定的 Codex 對應工具。",
    note: "將 how 與 why 的調查任務透過同回合多次 spawn_agent 平行派發。",
    prompt: "$pstack:teach 解說這個系統的事件驅動流程並附上架構整理",
    raw: "Running `how` and `why` in parallel maps to `spawn_agent` fan-out; image generation uses the configured Codex equivalent."
  },
  {
    id: "figure-it-out",
    cat: "understand",
    catLabel: "理解與推理",
    title: "自主查明問題",
    summary: "技能中提到的每一個 Principle 技能，都必須透過 shell 直接讀取對應的葉節點 SKILL.md。",
    note: "因為 Codex 不會列出 principle 葉節點，不能依賴技能列表搜尋。",
    prompt: "$pstack:figure-it-out 查明為什麼測試在 CI 偶發逾時",
    raw: "Read each principle skill it names through the principle-leaf row in Tool actions, since Codex does not list principle leaves."
  },
  {
    id: "typescript-best-practices",
    cat: "understand",
    catLabel: "理解與推理",
    title: "TypeScript 最佳實踐",
    summary: "同樣需透過 Principle 葉節點路徑直接以 shell 讀取相關原則文件。",
    note: "依 kebab-case 名稱讀取 <poteto-mode-dir>/../principle-<title>/SKILL.md。",
    prompt: "$pstack:typescript-best-practices 檢視這組型別定義與錯誤處理",
    raw: "Read each principle skill it names through the principle-leaf row in Tool actions, since Codex does not list principle leaves."
  },
  {
    id: "create-verification-skill",
    cat: "verify",
    catLabel: "驗證技能",
    title: "建立驗證技能",
    summary: "產生的驗證技能不要放在 .claude/skills/verify/，應寫入 Codex 的專案技能目錄。",
    note: "應用程式驅動測試架構（app-driving harness）本身與平台無關，只需調整輸出路徑。",
    prompt: "$pstack:create-verification-skill 為結帳流程建立端到端驗證技能",
    raw: "The generated skill lands under `.claude/skills/verify/` on Claude Code; write it to Codex's project-skill location instead. The app-driving harness is platform-neutral."
  },
  {
    id: "maintain-verification-skill",
    cat: "verify",
    catLabel: "驗證技能",
    title: "維護驗證技能",
    summary: "平行讀取各功能原始碼對應為 spawn_agent 扇出；專案本地技能位於 Codex 技能目錄。",
    note: "避免去檢查或寫入 .claude/skills/。",
    prompt: "$pstack:maintain-verification-skill 依最新變更更新驗證步驟",
    raw: "The parallel per-feature source readers map to `spawn_agent` fan-out; the project-local skill lives under Codex's skills location, not `.claude/skills/`."
  },
  {
    id: "create-formal-verification-skill",
    cat: "verify",
    catLabel: "驗證技能",
    title: "建立形式驗證技能",
    summary: "將產生的技能寫入 Codex 專案技能目錄，並以驗證領域命名。",
    note: "形式驗證器與其執行指令皆為跨平台。",
    prompt: "$pstack:create-formal-verification-skill 建立狀態機不變量驗證技能",
    raw: "Write the generated skill to Codex's project-skill location, named for the area it verifies. The verifier and its run command are platform-neutral."
  },
  {
    id: "maintain-formal-verification-skill",
    cat: "verify",
    catLabel: "驗證技能",
    title: "維護形式驗證技能",
    summary: "包含形式驗證在內的所有專案技能，皆存放於 Codex 的專案技能位置。",
    note: "通常位於專案的 .agents/skills/<skill>/。",
    prompt: "$pstack:maintain-formal-verification-skill 同步更新形式驗證規格",
    raw: "Project skills, the formal verification skill among them, live under Codex's project-skill location."
  },
  {
    id: "reflect",
    cat: "memory",
    catLabel: "記憶與反思",
    title: "反思與更新技能",
    summary: "不可編輯 plugins/cache 中的安裝檔；經核准後複製到 .agents/skills/<skill>/ 或 ~/.codex/skills/<skill>/。",
    note: "Claude 的紀錄搜尋器不適用，請直接從當前對話上下文工作。注意僅安裝技能時 ~/.agents/skills/<skill> 可能是指向 checkout 的連結，不可透過它複製或編輯；Codex 會同時列出 pstack:<skill> 與自訂的 <skill> 且不會合併。",
    prompt: "$pstack:reflect 整理這次除錯學到的規則並更新技能",
    raw: "The transcript finder reads Claude Code's layout under `${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects/`, so work from the conversation in your context, as the skill allows when the finder finds nothing. For a pstack skill, never edit the installed plugin under `${CODEX_HOME:-~/.codex}/plugins/cache/`. Codex does not discover `.claude/skills/` or Claude Code's personal skills folder, so before approval show the destination in Codex's skill folders, and after approval copy the skill folder there: the repository's `.agents/skills/<skill>/` for a project copy, or `${CODEX_HOME:-~/.codex}/skills/<skill>/` for a personal one. In a skills-only install `~/.agents/skills/<skill>` is a link into a pstack checkout, so do not copy to or edit through it. Edit a project or personal skill where it already lives. Codex lists the plugin's copy as `pstack:<skill>` and the edited copy as `<skill>`, both enabled, and does not merge them."
  },
  {
    id: "recall",
    cat: "memory",
    catLabel: "記憶與反思",
    title: "回溯工作區記憶",
    summary: "搜尋當前工作區的 Codex rollout；對話訊息位於 payload.type 為 message 的 response_item 中。",
    note: "不可讀取 ~/.claude/projects/。在 rollout 中，發話者位於 payload.role，請跳過屬於注入指令的 developer 紀錄。",
    prompt: "$pstack:recall 查找上週我們對快取失效策略的討論",
    raw: "Search this workspace's Codex rollouts (see Tool actions). Do not list or read `${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects/`. It holds Claude Code transcripts, not this session's history. In a rollout, chat messages are the `response_item` records whose `payload.type` is `message`, with the speaker in `payload.role`. Skip `developer` records, which are injected instructions."
  },
  {
    id: "show-me-your-work",
    cat: "memory",
    catLabel: "記憶與反思",
    title: "工作過程審計",
    summary: "使用 CODEX_THREAD_ID 與狀態索引比對當前回合的 Codex rollout；無法確定時回報無法審計。",
    note: "revert 之後單靠檔名後綴無法選出當前檔案。若當前路徑不可用或有歧義，必須直接回報無法執行審計，不可猜測 rollout。",
    prompt: "$pstack:show-me-your-work 稽核本回合是否確實執行過測試",
    raw: "Check the log against this run's current Codex rollout, using `CODEX_THREAD_ID` and the state index as described in Tool actions. A filename suffix alone cannot select the current file after revert. If the current path is unavailable or ambiguous, report that the audit could not run instead of guessing a rollout. Do not read Claude Code's projects directory."
  },
  {
    id: "automate-me",
    cat: "memory",
    catLabel: "記憶與反思",
    title: "從歷史提煉自動化",
    summary: "使用限縮於工作區的 Codex 紀錄規則定位歷史，且只將符合條件的紀錄交給探勘代理。",
    note: "技能撰寫規範依工具表對應為平台指引或 writing-skills。",
    prompt: "$pstack:automate-me 從近期工作區對話找出可重複自動化的流程",
    raw: "Locate Codex history using the workspace-scoped transcript row above. Give mining delegates only the matched transcripts. `plugin-dev:skill-development` resolves through the skills table above."
  },
  {
    id: "setup-pstack",
    cat: "ops",
    catLabel: "設定與團隊",
    title: "初始化 pstack 設定",
    summary: "依 runtimes.md 的 Codex 設定表路徑載入，將模型 slug 設為你的 Codex 模型。",
    note: "角色欄位與 Claude 版完全相同，只需替換模型名稱。",
    prompt: "$pstack:setup-pstack 設定我的 Codex 模型與偏好",
    raw: "The skill's [Other runtimes](../../setup-pstack/references/runtimes.md) table names the Codex sheet path and how it loads; the slugs are your Codex models (see Model names above). The role rows are identical."
  },
  {
    id: "swarm",
    cat: "ops",
    catLabel: "設定與團隊",
    title: "多代理平行協作",
    summary: "每位工作者都是指定 Codex 模型的 spawn_agent 呼叫，且每位寫入者都必須有獨立 worktree 或專屬輸出目錄。",
    note: "spawn_agent 預設即並行執行；回收前務必確認代理回合已終止。",
    prompt: "$pstack:swarm 將三個模組的重構任務平行分派給獨立 worktree",
    raw: "Each worker is a `spawn_agent` call on your configured Codex model, and those calls already run concurrently; give each writing worker its own worktree or output directory (see Subagent policy above)."
  },
  {
    id: "babysit",
    cat: "ops",
    catLabel: "設定與團隊",
    title: "持續盯梢與輪詢",
    summary: "loop 與 AskUserQuestion 皆透過上方工具動作表解析。",
    note: "Codex 無 loop 技能時改以手動節奏重跑或排程任務；提問則視模式使用 request_user_input 或純文字。",
    prompt: "$pstack:babysit 持續追蹤這筆 PR 的 CI 狀態直到合併就緒",
    raw: "`loop` and `AskUserQuestion` resolve through the tables above."
  }
];

// 完整英文原文（v0.9.176 codex-tools.md）
const RAW_CODEX_TOOLS = `# Codex tool mapping for pstack

pstack skills are written in Claude Code tool language (the \`Skill\` tool, the \`Agent\` tool, \`AskUserQuestion\`, Claude model names). On Codex the skills are the same files; only the tool names resolve differently. Read this when a pstack skill names a Claude tool, a driver or bundled skill, or a Claude model. This file is Codex-specific. Gemini CLI, opencode, Prime Agent, and other runtimes must use their own concrete tools, model names, and configuration paths.

## Tool actions

| pstack / Claude action | Codex equivalent |
|------------------------|------------------|
| Read a file | \`shell\` (\`cat\`, \`head\`, \`tail\`) |
| Create / edit / delete a file | \`apply_patch\` |
| Run a shell command | \`shell\` |
| Search file contents / find files | \`shell\` (\`rg\`, \`grep\`, \`find\`, \`ls\`) |
| Fetch a URL | \`shell\` with \`curl\` / \`wget\` |
| Search the web | \`web_search\` |
| Invoke a skill (the \`Skill\` tool, \`/command\`) | Skills load natively. Follow the instructions presented. |
| Read a principle leaf (the **principle-<title>** skill, or the **<title>** principle skill, a pstack skill names) | Principle leaves are left out of Codex's skill list by their \`agents/openai.yaml\`. Read the leaf with \`shell\` at \`<poteto-mode-dir>/../principle-<title>/SKILL.md\`, with \`<poteto-mode-dir>\` resolved to the \`poteto-mode\` skill's directory and \`<title>\` in kebab case, or the explicit name a Principles entry gives. |
| Dispatch a subagent (the \`Agent\`/\`Task\` tool) | \`spawn_agent\` |
| Dispatch N parallel subagents in one turn | N \`spawn_agent\` calls in one response |
| Wait for a subagent result | Use \`wait_agent\` as described under [Agent lifecycle](#agent-lifecycle). |
| Stop a subagent (\`TaskStop\`) | \`close_agent\` or \`interrupt_agent\`, whichever the session exposes. See [Agent lifecycle](#agent-lifecycle). |
| Track tasks (the todolist; \`TaskCreate\` / \`TaskUpdate\`, or \`TodoWrite\` on Claude Code) | \`update_plan\` |
| Ask the human a fixed-choice question (\`AskUserQuestion\`) | Use \`request_user_input\` when the current mode and client support delivering structured questions, such as an interactive Plan mode session. If support is unclear or the tool is unavailable, ask in plain text. Outside Plan mode, ask a required decision or approval in plain text, because Codex continues on its own judgment when \`request_user_input\` returns no answer. |
| Read this workspace's session transcripts (Claude Code's \`\${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects/<encoded-cwd>/\`) | \`claude-project-dir.mjs\` and the Claude projects directory are Claude Code only. For Codex, use \`\${CODEX_HOME:-~/.codex}/sessions/YYYY/MM/DD/\`. Ordinary names end in \`-<thread-id>.jsonl\`; replacements after \`thread/revert\` end in \`-<thread-id>_<rollout-id>.jsonl\`. Revert keeps the old files. Resolve the current path from the state database's \`threads.rollout_path\`, matched by thread ID, rather than filename order or modification time. Archived sessions are in \`\${CODEX_HOME:-~/.codex}/archived_sessions/\`. Older rollouts in both directories can end in \`.jsonl.zst\`; read those with \`zstd -dc\`. The first line of each rollout is a \`session_meta\` record. Keep only rollouts whose \`payload.cwd\` is the workspace or one of its worktrees. Never read other projects' sessions. Eval is the one exception. It selects each candidate's rollout by the thread ID recorded at dispatch, matched against \`session_meta.payload.id\`, the thread ID in the filename, or \`threads.id\`. Never match it against \`payload.session_id\`, which names the root thread, so every spawned candidate carries the parent's. A spawned candidate records the parent's working directory as its \`payload.cwd\`, so check the candidate's assigned work directory from its commands and artifacts. On a multi-agent V2 host, \`spawn_agent\` returns a task name and no thread ID. Treat missing or ambiguous history as unavailable. |
| Locate the Autopilot program store (\`~/.claude/orchestrate/<slug>/\`) | Use \`pstack/orchestrate/<slug>/\` under the Git common directory that [Resume storage](resume-storage.md) uses, for both the objective and the decision trail, so linked worktrees share the same store. Writes there need escalation under \`workspace-write\`, as [Sandbox writes under the Git common directory](#sandbox-writes-under-the-git-common-directory) describes. |

Subagents are enabled by default in current Codex, and \`agents.enabled\` controls them. Inspect the current tool surface. If dispatch is unavailable, the fan-out skills (\`interrogate\`, \`why\`, \`how\`, \`arena\`, \`reflect\`) degrade to a labeled sequential pass. A required independent review does not degrade. It stays blocked, as poteto-mode's [Subagents](../SKILL.md#subagents) section says.

## Agent lifecycle

Codex has two sets of agent tools, and \`wait_agent\` behaves differently in each. Choose by the tools the current session lists.

- With \`close_agent\`, \`wait_agent\` waits until the requested agents reach a final status. Use the final result or the completion notification. Close an agent with \`close_agent\` when you no longer need it. Its response is the status before shutdown was requested, not a confirmation that the agent stopped.
- With \`interrupt_agent\`, \`wait_agent\` returns on mailbox activity from any agent and does not carry the content. Read the delivered message or final-status notification from the delegate you are waiting on. Another agent's message, a timeout, or steering from the user leaves the delegate's result pending. \`interrupt_agent\` stops the delegate's current turn and returns its previous status; the agent stays available for follow-up tasks. \`list_agents\` reports each live agent's last known status.
- With neither tool, or without \`wait_agent\`, use the notification or status tools the session does expose.

Before you replace a writer or reuse its worktree, confirm through a later status (a final status, a completion notification, or \`list_agents\`) that its turn has ended. A close or interrupt response alone does not confirm it. If you cannot confirm it, leave the worktree with its writer.

A thread-limit error from \`spawn_agent\` is a capacity error, so changing the model does not fix it. After the first rejection, stop spawning. Close a finished agent with \`close_agent\` before you try again; a completed agent counts toward the limit until it is closed. Where the session has no \`close_agent\`, do not assume a finished agent's slot is free. Interrupting a turn does not close the agent.

## Subagent policy

poteto-mode's Subagents section sets Claude-specific defaults (\`subagent_type: "pstack:poteto-agent"\`, \`run_in_background: true\`). On Codex:

- There is no \`poteto-agent\` subagent type. Route an ad-hoc subagent through poteto-mode's style by dispatching a \`spawn_agent\` whose instructions tell it to read the \`poteto-mode\` skill in full first.
- When the exposed spawn schema accepts a role, map Claude's \`general-purpose\` to \`agent_type: "default"\`, or use \`explorer\` for exploration when available. Omit the role field when the schema has none, and on a full-history fork (\`fork_context: true\`), which inherits the parent's role and rejects a new one. Instruct exploration agents to leave files unchanged on either interface. A read-oriented role does not enforce read-only permissions. If the job requires enforced read-only access, use a Codex session with a read-only sandbox or report that the current host cannot provide that guarantee.
- For blind candidates or reviewers who should see only the brief, use \`fork_context: false\` on the older spawn interface or \`fork_turns: "none"\` where available. Check the exposed tool schema before dispatching.
- \`spawn_agent\` calls already run concurrently with your turn, so \`run_in_background: true\` has no separate flag. Issue the dispatch and continue.
- \`spawn_agent\` may expose \`model\` and \`reasoning_effort\` independently, or neither, so check the exposed schema before resolving either, and pass each only when the schema has it. Without \`reasoning_effort\`, skip the effort steps below and say that the dispatch set no level; the child runs at whatever effort the host gives it. Without \`model\`, the Model names substitutions below cannot reach that spawn, so say so instead of claiming a distinct model.
- For \`session\`, run \`node <poteto-mode-dir>/scripts/codex-session-effort.mjs\` before dispatching, with \`<poteto-mode-dir>\` resolved to this skill's directory. The [helper](../scripts/codex-session-effort.mjs) reads the active turn's effort from the exact runtime log identified by \`CODEX_THREAD_ID\`, under \`$CODEX_HOME/sessions\` (default \`~/.codex/sessions\`). It prints only the effort. Run it again on each turn; a UI effort change must not reuse the previous turn's value.
- The helper finds the current log through \`threads.rollout_path\` in \`$CODEX_HOME/state_*.sqlite\`, or a single \`-<thread-id>.jsonl\` log when no indexed path is available and no replacement exists; anything else makes effort unavailable.
- Apply poteto-mode's task adjustment to that starting level, or to the explicit role/default effort, then pass the final level as \`reasoning_effort\` on \`spawn_agent\`, including when a model is selected explicitly. An omitted effort can use a configured subagent effort or, when a model is selected, that model's default instead of the parent's level.
- Do not guess the session's effort from the model, a config default, or a previous turn. If the helper cannot identify the active turn's effort, ask for an explicit role or \`default effort\` level before dispatching. Do not substitute an omitted \`reasoning_effort\` for the missing starting level. Automatic \`session\` resolution depends on the host exposing the current thread's runtime log; it is not available on every Codex host.
- There is no \`comment-sicko\` subagent type either. The **no-comments** skill spawns it on Claude Code; on Codex dispatch a \`spawn_agent\` whose instructions tell it to read \`poteto-mode/references/agents/comment-sicko.md\` in full first.
- There are no \`thermo-nuclear-review-subagent\` or \`thermo-nuclear-code-quality-review-subagent\` types. The **thermos** skill spawns both on Claude Code; on Codex dispatch two \`spawn_agent\` calls whose instructions tell each to read the \`thermo-nuclear-review\` or \`thermo-nuclear-code-quality-review\` skill in full first and review only the diff and file contents in its prompt.
- Codex \`spawn_agent\` has no Claude \`isolation: "worktree"\` argument. For each writer, create a separate worktree from the intended base (use \`git worktree add -b <delegate-branch> <path> <base-sha>\`), verify the worktree's HEAD, and include its absolute path in the brief. Direct the delegate to use that directory for its edits and commands. Separate branches in one checkout still share the files and index.
- Keep the rest of the policy unchanged. Pass file pointers not inlined context, give each writing worker its own worktree or exclusive output directory, review every subagent's diff yourself.

## Model names

Skills name Claude defaults (a single-role default for code/prose/judgment, a worker model for feature and refactoring code, plus a diverse-model panel for diverse-model panels; each model-consuming skill lists its own in a Models section). These slugs do not resolve on Codex. Substitute your configured Codex models:

- Single-model roles: your primary Codex model (for example \`gpt-6.2-sol\`).
- Roles that default to the Claude worker model (\`feature, refactoring\`): your fast Codex code model (for example \`gpt-6.2-sol\`).
- Roles that default to the strongest Claude model (\`strongest judgment\`): your strongest Codex model (for example \`gpt-6.2-astra\`).
- Diverse-model panels (\`arena\`, \`interrogate\`): the adversarial signal comes from model diversity, so use the distinct Codex models available to you. A good default panel on ChatGPT is \`gpt-6.2-astra\`, \`gpt-6.2-sol\`, \`gpt-6.1-terra\`, \`gpt-6-luna\`. If only one model family is reachable, or \`spawn_agent\` exposes no \`model\` field, vary reasoning effort where the schema has \`reasoning_effort\`, and note in the verdict that diversity was reduced.

\`/setup-pstack\` writes the configured model list. On Codex, set it to your Codex model slugs.

## Session routing hook

The native pstack plugin bundles the same \`SessionStart\` routing instruction as the Claude Code plugin, through \`session-start.sh\` on macOS and Linux and \`session-start.ps1\` on Windows. Codex runs the hook on startup, resume, clear, compact, and fork after the user trusts the hook through \`/hooks\`. The hook reads \`session hook\` from the Codex sheet, at the path in [setup-pstack's runtime table](../../setup-pstack/references/runtimes.md); \`session hook: off\` disables injection.

A skills-only installation does not include plugin hooks. Request \`poteto-mode\` explicitly or add a standing instruction to \`AGENTS.md\` in that case.

## Driver and bundled skills pstack references

The [driver policy](../SKILL.md#non-negotiables) selects the app driver. For skills and drivers named by these workflows, use these Codex equivalents:

| Skill or driver named in pstack | On Codex |
|---------------------------------|----------|
| \`run\` (drive a CLI/TUI to see a change work) | Run the app yourself via \`shell\` and observe the real output. |
| Project UI driver | Drive the UI with whatever automation you have, or hand the user a concrete manual check. Do not claim done without observing the artifact. |
| \`plugin-dev:skill-development\` (Claude's SKILL.md authoring guidance) | Follow your platform's skill-authoring guidance; the \`writing-skills\` skill if present. Keep \`name\` + \`description\` frontmatter and progressive disclosure. |
| \`loop\` (recurring/self-paced re-invocation, used by \`babysit\`) | Codex has no \`loop\` skill. Re-run the step yourself on a cadence, or use a Codex scheduled task if available. |

## Per-skill notes

Affected skill entry points point here. Most skills need only the tables above. These need one more mapping:

| Skill | On Codex |
|-------|----------|
| \`interrogate\` | The \`subagent_type\`/\`model\` dispatch fields map to \`spawn_agent\`; substitute your configured Codex models and keep the adversary panel model-diverse. |
| \`setup-pstack\` | The skill's [Other runtimes](../../setup-pstack/references/runtimes.md) table names the Codex sheet path and how it loads; the slugs are your Codex models (see Model names above). The role rows are identical. |
| \`no-comments\` | There is no \`comment-sicko\` subagent type; see Subagent policy above. |
| \`thermos\` | There are no thermo-nuclear subagent types; see Subagent policy above. |
| \`teach\` | Running \`how\` and \`why\` in parallel maps to \`spawn_agent\` fan-out; image generation uses the configured Codex equivalent. |
| \`create-verification-skill\` | The generated skill lands under \`.claude/skills/verify/\` on Claude Code; write it to Codex's project-skill location instead. The app-driving harness is platform-neutral. |
| \`maintain-verification-skill\` | The parallel per-feature source readers map to \`spawn_agent\` fan-out; the project-local skill lives under Codex's skills location, not \`.claude/skills/\`. |
| \`create-formal-verification-skill\` | Write the generated skill to Codex's project-skill location, named for the area it verifies. The verifier and its run command are platform-neutral. |
| \`maintain-formal-verification-skill\` | Project skills, the formal verification skill among them, live under Codex's project-skill location. |
| \`babysit\` | \`loop\` and \`AskUserQuestion\` resolve through the tables above. |
| \`automate-me\` | Locate Codex history using the workspace-scoped transcript row above. Give mining delegates only the matched transcripts. \`plugin-dev:skill-development\` resolves through the skills table above. |
| \`architect\` | A large or contested design goes through the **arena** skill, so its \`spawn_agent\` fan-out and model substitution apply here too. |
| \`arena\` | The parallel candidates and the cross-judge map to \`spawn_agent\`; substitute your configured Codex models for the runners and the cross-judge pool (see Model names above). Run Phase C only when the effective judge and provisional winner are known to be different families. If the judge's family is unknown or repeats the winner's family, report the skipped cross-family check and continue with Phase D scoring. |
| \`how\` | The one read-only subagent maps to \`spawn_agent\`. |
| \`reflect\` | The transcript finder reads Claude Code's layout under \`\${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects/\`, so work from the conversation in your context, as the skill allows when the finder finds nothing. For a pstack skill, never edit the installed plugin under \`\${CODEX_HOME:-~/.codex}/plugins/cache/\`. Codex does not discover \`.claude/skills/\` or Claude Code's personal skills folder, so before approval show the destination in Codex's skill folders, and after approval copy the skill folder there: the repository's \`.agents/skills/<skill>/\` for a project copy, or \`\${CODEX_HOME:-~/.codex}/skills/<skill>/\` for a personal one. In a skills-only install \`~/.agents/skills/<skill>\` is a link into a pstack checkout, so do not copy to or edit through it. Edit a project or personal skill where it already lives. Codex lists the plugin's copy as \`pstack:<skill>\` and the edited copy as \`<skill>\`, both enabled, and does not merge them. |
| \`recall\` | Search this workspace's Codex rollouts (see Tool actions). Do not list or read \`\${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects/\`. It holds Claude Code transcripts, not this session's history. In a rollout, chat messages are the \`response_item\` records whose \`payload.type\` is \`message\`, with the speaker in \`payload.role\`. Skip \`developer\` records, which are injected instructions. |
| \`show-me-your-work\` | Check the log against this run's current Codex rollout, using \`CODEX_THREAD_ID\` and the state index as described in Tool actions. A filename suffix alone cannot select the current file after revert. If the current path is unavailable or ambiguous, report that the audit could not run instead of guessing a rollout. Do not read Claude Code's projects directory. |
| \`swarm\` | Each worker is a \`spawn_agent\` call on your configured Codex model, and those calls already run concurrently; give each writing worker its own worktree or output directory (see Subagent policy above). |
| \`why\` | List MCP servers from the tools Codex exposes to the session, not from \`.mcp.json\` or \`claude mcp list\`. |
| \`figure-it-out\` | Read each principle skill it names through the principle-leaf row in Tool actions, since Codex does not list principle leaves. |
| \`typescript-best-practices\` | Read each principle skill it names through the principle-leaf row in Tool actions, since Codex does not list principle leaves. |

## Vendored scripts

\`skills/poteto-mode/scripts/\` ships the \`watch-pr\` PR watcher and \`worktree-audit.mjs\`. The \`watch-pr/ship-pr\` command owns pending-merge inspection and cancellation; \`resume.mjs\` owns the shared checkpoint locator described in [Resume storage](resume-storage.md). These scripts use bun and Node.js and run the same on Codex; invoke them through \`shell\`. They need \`bun\` and \`gh\`, or \`origin\` when the forge is Origin. Run \`worktree-audit.mjs\` with \`node\`, as its shebang does. The audit follows each link in a worktree's ancestor directories with \`stat\` and matches it by the directory it lands on, under bun and node alike. A worktree whose own path bun cannot resolve loses its last chat and lands in \`review\`. A dangling or looping link is ignored. Any other link that \`stat\` cannot follow puts every worktree under the link's directory in \`review\`, with a warning that names the link. \`worktree-audit.mjs\` scans Codex sessions under \`$CODEX_HOME/sessions\` and \`$CODEX_HOME/archived_sessions\` (default \`~/.codex\`), along with any Claude Code or Pi transcript directory that exists. It imports the transcript walker from \`skills/reflect/scripts/find-transcript.mjs\`, so keep the \`reflect\` skill installed beside \`poteto-mode\`.

## Sandbox writes under the Git common directory

The \`workspace-write\` sandbox makes \`.git\` read-only inside each writable root. A linked worktree's Git common directory is outside its writable roots. [Resume storage](resume-storage.md) keeps checkpoints under the common directory, so \`resume.mjs begin\`, the note and artifact writes into the checkpoint directory, and \`resume.mjs publish\` fail there with \`EPERM\`. \`resume.mjs read\` only reads, so it works in the sandbox. Treat any other pstack write under the Git common directory the same way.

- With approval policy \`on-request\`, run each of those writes as a \`shell\` command with \`sandbox_permissions: "require_escalated"\` and a \`justification\` that asks the user to allow saving the pstack checkpoint.
- With approval policy \`never\`, Codex rejects escalated commands. To save checkpoints in unattended runs, the user defines a permissions profile in \`~/.codex/config.toml\` that grants the store, one line per repository. The path is the \`pstack\` folder inside the directory that \`git rev-parse --path-format=absolute --git-common-dir\` prints.

  \`\`\`toml
  [permissions.pstack]
  extends = ":workspace"

  [permissions.pstack.filesystem]
  "/absolute/path/to/repo/.git/pstack" = "write"
  \`\`\`

  Select the profile for each run with \`codex exec -c 'default_permissions="pstack"'\`, and leave out \`-s\`/\`--sandbox\`, which overrides the profile and drops the grant. A profile ignores the \`[sandbox_workspace_write]\` table, such as its \`writable_roots\` and \`network_access\`, so put any setting the run needs into the profile. A relative \`.git/pstack\` entry under \`":project_roots"\` works only in a primary checkout. In a linked worktree \`.git\` is a file, and Codex cannot start the sandbox for any command.
- If neither route is available, tell the user the checkpoint was not saved. A failed \`begin\` or \`publish\` is not a ready checkpoint.

## Instructions file

Where a pstack skill says "your instructions file", on Codex that is \`AGENTS.md\` (project root, plus \`~/.codex/AGENTS.md\` global). On Claude Code it is \`CLAUDE.md\`.`;

// 輔助函式：HTML 跳脫
function esc(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Toast 通知
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1800);
}

// 複製文字
function copyText(text) {
  navigator.clipboard.writeText(text).then(() => {
    showToast("已複製到剪貼簿");
  }).catch(() => {
    showToast("複製失敗，請手動選取");
  });
}

// 渲染情境建議
function renderScenario(key) {
  const data = SCENARIOS[key];
  if (!data) return;
  const box = document.getElementById("recommendation");
  box.innerHTML = `
    <div class="rec-title">${esc(data.title)}</div>
    <p>${esc(data.body)}</p>
    <div class="rec-pills">
      ${data.links.map((l) => `<a class="pill" href="${l.href}">${esc(l.label)}</a>`).join("")}
    </div>
  `;
}

// 渲染工具對照表
let activeToolCat = "all";
let toolQuery = "";

function renderTools() {
  const q = toolQuery.trim().toLowerCase();
  const filtered = TOOLS.filter((t) => {
    const matchCat = activeToolCat === "all" || t.cat === activeToolCat;
    const matchQ = !q || `${t.action} ${t.codex} ${t.detail} ${t.catLabel}`.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  document.getElementById("tool-count").textContent = `顯示 ${filtered.length} / ${TOOLS.length} 項對照`;
  const container = document.getElementById("tool-rows");
  if (filtered.length === 0) {
    container.innerHTML = `<div class="row"><div>找不到符合「${esc(toolQuery)}」的對照項目。</div></div>`;
    return;
  }
  container.innerHTML = filtered.map((t) => `
    <div class="row">
      <div>
        <span class="row-cat">${esc(t.catLabel)}</span>
        <div class="row-action">${esc(t.action)}</div>
      </div>
      <div class="row-codex"><code>${esc(t.codex)}</code></div>
      <div class="row-detail">${esc(t.detail)}</div>
    </div>
  `).join("");
}

// 渲染各技能特例卡片
let activeSkillCat = "all";
let skillQuery = "";

function renderSkills() {
  const q = skillQuery.trim().toLowerCase();
  const filtered = SKILLS.filter((s) => {
    const matchCat = activeSkillCat === "all" || s.cat === activeSkillCat;
    const matchQ = !q || `${s.id} ${s.title} ${s.summary} ${s.note} ${s.catLabel}`.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  document.getElementById("skill-count").textContent = `顯示 ${filtered.length} / ${SKILLS.length} 個技能`;
  const grid = document.getElementById("skill-grid");
  if (filtered.length === 0) {
    grid.innerHTML = `<p class="section-desc">找不到符合「${esc(skillQuery)}」的技能特例。</p>`;
    return;
  }

  grid.innerHTML = filtered.map((s) => `
    <details class="skill" id="skill-${esc(s.id)}">
      <summary>
        <span class="tag">${esc(s.catLabel)}</span>
        <h3>${esc(s.title)}</h3>
        <div class="name">${esc(s.id)}</div>
        <p>${esc(s.summary)}</p>
      </summary>
      <div class="skill-body">
        <p class="skill-note">${esc(s.note)}</p>
        <div class="prompt">
          <code>${esc(s.prompt)}</code>
          <button type="button" class="copy" data-copy="${esc(s.prompt)}">複製指令</button>
        </div>
        <div class="skill-links">
          <a href="https://github.com/michael-denyer/pstack-claude/blob/v0.9.176/plugins/pstack/skills/${encodeURIComponent(s.id)}/SKILL.md" target="_blank" rel="noopener noreferrer">官方技能來源 ↗</a>
          <a href="https://github.com/michael-denyer/pstack-claude/blob/v0.9.176/plugins/pstack/skills/poteto-mode/references/codex-tools.md#per-skill-notes" target="_blank" rel="noopener noreferrer">codex-tools.md 原文段落 ↗</a>
        </div>
        <details class="original">
          <summary>閱讀此技能 Codex 原文附註（英文）</summary>
          <pre>${esc(s.raw)}</pre>
        </details>
      </div>
    </details>
  `).join("");
}

// 處理網址雜湊自動展開技能卡片
function openHashTarget() {
  const hash = window.location.hash;
  if (!hash) return;
  const target = document.querySelector(hash);
  if (target && target.tagName === "DETAILS") {
    target.open = true;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

// 初始化事件綁定
document.addEventListener("DOMContentLoaded", () => {
  // 情境切換
  renderScenario("subagent");
  document.getElementById("scenario-grid").addEventListener("click", (e) => {
    const btn = e.target.closest(".scenario");
    if (!btn) return;
    document.querySelectorAll(".scenario").forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    renderScenario(btn.dataset.scenario);
  });

  // 工具搜尋與分類
  renderTools();
  document.getElementById("tool-search").addEventListener("input", (e) => {
    toolQuery = e.target.value;
    renderTools();
  });
  document.getElementById("tool-filters").addEventListener("click", (e) => {
    const pill = e.target.closest(".filter-pill");
    if (!pill) return;
    document.querySelectorAll("#tool-filters .filter-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    activeToolCat = pill.dataset.cat;
    renderTools();
  });

  // 技能搜尋與分類
  renderSkills();
  document.getElementById("skill-search").addEventListener("input", (e) => {
    skillQuery = e.target.value;
    renderSkills();
  });
  document.getElementById("skill-filters").addEventListener("click", (e) => {
    const pill = e.target.closest(".filter-pill");
    if (!pill) return;
    document.querySelectorAll("#skill-filters .filter-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    activeSkillCat = pill.dataset.cat;
    renderSkills();
  });

  // 完整原文填充與複製
  document.getElementById("raw-markdown").textContent = RAW_CODEX_TOOLS;
  document.getElementById("copy-raw-btn").addEventListener("click", () => {
    copyText(RAW_CODEX_TOOLS);
  });

  // 委派複製按鈕事件
  document.body.addEventListener("click", (e) => {
    const btn = e.target.closest(".copy[data-copy]");
    if (!btn) return;
    copyText(btn.dataset.copy);
  });

  // 深色模式切換
  const themeBtn = document.getElementById("theme");
  themeBtn.addEventListener("click", () => {
    const isDark = document.body.classList.toggle("dark");
    themeBtn.textContent = isDark ? "切換淺色閱讀" : "切換深色閱讀";
  });

  // 導覽列捲動高亮
  const navLinks = Array.from(document.querySelectorAll("aside nav a"));
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${entry.target.id}`));
      }
    });
  }, { rootMargin: "-20% 0px -65% 0px" });
  sections.forEach((s) => observer.observe(s));

  openHashTarget();
  window.addEventListener("hashchange", openHashTarget);
});
