// 情境速查資料（白話 + 舉例）
const SCENARIOS = {
  subagent: {
    title: "改用 spawn_agent 開小幫手，寫扣前先各自開獨立資料夾",
    body: "Codex 的 spawn_agent 本來就會同步並發，不用找背景參數。但 Codex 沒有自動開獨立 worktree 的功能，舉例：你要派 A 修登入、B 修結帳，請先用 git worktree add 幫他們各建一個資料夾，再把路徑寫進任務裡，才不會互相蓋掉檔案。",
    links: [
      { label: "看怎麼開小幫手 ↗", href: "#agents" },
      { label: "swarm 團隊分工舉例 ↗", href: "#skill-swarm" },
      { label: "工具名稱對照表 ↗", href: "#tools" }
    ]
  },
  principle: {
    title: "選單點不到時，直接叫 Codex 用 shell 打開檔案看",
    body: "pstack 裡的「工程原則（principle-*）」故意被設定成不在 Codex 技能選單顯示，避免選單太長。舉例：技能叫你看 principle-laziness，你只要用 shell 去讀 <poteto-mode資料夾>/../principle-laziness/SKILL.md 就好。",
    links: [
      { label: "看 Principle 讀取方式 ↗", href: "#tools" },
      { label: "figure-it-out 特例 ↗", href: "#skill-figure-it-out" },
      { label: "typescript-best-practices ↗", href: "#skill-typescript-best-practices" }
    ]
  },
  session: {
    title: "Codex 的對話紀錄不在 ~/.claude，要去 ~/.codex/sessions 找",
    body: "~/.claude/projects/ 是給 Claude Code 用的，Codex 讀不到那裡。Codex 的對話紀錄放在 ~/.codex/sessions/年/月/日/。舉例：如果你用過 thread/revert 退回過對話，資料夾裡會同時留著舊檔跟新檔，要靠 state 資料庫的 threads.rollout_path 才能認出最新那份。",
    links: [
      { label: "recall 翻舊紀錄特例 ↗", href: "#skill-recall" },
      { label: "show-me-your-work 審計 ↗", href: "#skill-show-me-your-work" },
      { label: "automate-me 提煉自動化 ↗", href: "#skill-automate-me" }
    ]
  },
  model: {
    title: "把 Claude 型號換成你的 Codex 型號，思考深度用腳本查",
    body: "技能裡寫的 sonnet/opus 在 Codex 不能用，請透過 /setup-pstack 換成你設定的 Codex 型號（例如 gpt-6.2-sol）。要開小幫手前，記得跑一次 codex-session-effort.mjs 取得當前的思考深度（reasoning_effort），不要用猜的。",
    links: [
      { label: "模型與設定檔說明 ↗", href: "#setup" },
      { label: "arena 多模型對戰 ↗", href: "#skill-arena" },
      { label: "interrogate 對抗詰問 ↗", href: "#skill-interrogate" }
    ]
  },
  sandbox: {
    title: "存檔被沙盒擋住（EPERM）時，按允許提權或寫白名單",
    body: "Codex 預設把 .git 鎖成唯讀，所以 resume.mjs begin/publish 想把進度存進 .git/pstack 時會失敗。互動模式請按允許提權；全自動模式則在 ~/.codex/config.toml 加一段 [permissions.pstack] 白名單放行那個資料夾。",
    links: [
      { label: "看沙盒白名單寫法 ↗", href: "#sandbox" },
      { label: "隨附腳本說明 ↗", href: "#sandbox" }
    ]
  },
  skill: {
    title: "檢查 21 個有額外規矩的技能（例如 why、reflect、arena）",
    body: "舉例：用 why 查 MCP 工具時，要看 Codex 目前實際連上的工具清單，而不是去讀 .mcp.json；用 reflect 更新技能時，不能直接改 plugins/cache 裡面的檔案，要複製到專案的 .agents/skills/ 才有效。",
    links: [
      { label: "why 追查理由 ↗", href: "#skill-why" },
      { label: "reflect 反思與存檔位置 ↗", href: "#skill-reflect" },
      { label: "看全部 21 個技能 ↓", href: "#skills" }
    ]
  }
};

// 16 項工具動作 + 4 項驅動與內建技能對照（白話 + 舉例）
const TOOLS = [
  { cat: "files", catLabel: "檔案與搜尋", action: "讀取檔案（Read）", codex: "shell（cat, head, tail）", detail: "舉例：要看 README 第 1 到 50 行，就是用終端機跑 head -n 50 README.md。" },
  { cat: "files", catLabel: "檔案與搜尋", action: "新增 / 修改 / 刪除檔案", codex: "apply_patch", detail: "在 Codex 裡改程式碼不是用 Edit/Write 工具，而是統一用 apply_patch 送出差異補丁。" },
  { cat: "files", catLabel: "檔案與搜尋", action: "執行終端機指令（Bash）", codex: "shell", detail: "跑測試、裝套件、下 git 指令，全部都是透過 shell 工具。" },
  { cat: "files", catLabel: "檔案與搜尋", action: "搜尋檔案內容或找檔名（Grep / Glob）", codex: "shell（rg, grep, find, ls）", detail: "舉例：想找專案裡哪裡用到 login()，就用 shell 跑 rg \"login\"。" },
  { cat: "files", catLabel: "檔案與搜尋", action: "抓網頁內容（WebFetch）", codex: "shell 搭配 curl / wget", detail: "直接用終端機的 curl 把網頁或 API 回應抓下來看。" },
  { cat: "files", catLabel: "檔案與搜尋", action: "上網搜尋（WebSearch）", codex: "web_search", detail: "名稱幾乎一樣，直接用 Codex 內建的 web_search。" },
  { cat: "drivers", catLabel: "技能與原理", action: "呼叫技能（Skill / /command）", codex: "原生載入技能", detail: "Codex 會直接把技能的說明載入進來，照著上面寫的步驟做就好。" },
  { cat: "drivers", catLabel: "技能與原理", action: "讀取工程原則（principle-<名稱>）", codex: "shell 直接開檔讀 SKILL.md", detail: "這些原則檔案在 Codex 選單裡被隱藏了。舉例：遇到 principle-laziness，就用 shell 讀 <poteto-mode目錄>/../principle-laziness/SKILL.md。" },
  { cat: "agents", catLabel: "小幫手與任務", action: "派一個小幫手（Agent / Task）", codex: "spawn_agent", detail: "開啟新子代理的統一指令。派發前先看一眼工具支不支援 model 或 reasoning_effort 欄位。" },
  { cat: "agents", catLabel: "小幫手與任務", action: "同時派 N 個小幫手平行做", codex: "同一輪呼叫 N 次 spawn_agent", detail: "舉例：想找 3 個角色一起審查，就在同一次回覆連續呼叫 3 次 spawn_agent，它們會自動同時開跑。" },
  { cat: "agents", catLabel: "小幫手與任務", action: "等小幫手做完回報", codex: "wait_agent", detail: "注意：如果有 close_agent，它會等到做完才回來；如果有 interrupt_agent，任何小幫手傳訊息都會先醒來。" },
  { cat: "agents", catLabel: "小幫手與任務", action: "叫小幫手停下來（TaskStop）", codex: "close_agent 或 interrupt_agent", detail: "close_agent 是叫他徹底下班（釋放名額）；interrupt_agent 只是喊暫停，人還在位子上。" },
  { cat: "agents", catLabel: "小幫手與任務", action: "列待辦清單（TodoWrite / TaskCreate）", codex: "update_plan", detail: "用來更新畫面上的步驟進度清單。" },
  { cat: "agents", catLabel: "小幫手與任務", action: "跳出選擇題問人類（AskUserQuestion）", codex: "request_user_input 或直接用文字問", detail: "只有在互動式 Plan 模式才用 request_user_input；平常問決策或請人類核准時，直接打字問，因為如果表單沒回傳答案，Codex 可能會自己亂決定繼續往下跑。" },
  { cat: "records", catLabel: "紀錄與存檔", action: "翻看這個專案以前的對話紀錄", codex: "${CODEX_HOME:-~/.codex}/sessions/YYYY/MM/DD/", detail: "不要去讀 ~/.claude/projects/。Codex 的舊對話可能會被壓縮成 .jsonl.zst（用 zstd -dc 解開），且只能看 payload.cwd 屬於目前專案或 worktree 的紀錄，不可偷看別的專案。" },
  { cat: "records", catLabel: "紀錄與存檔", action: "找 Autopilot 計畫存檔區", codex: ".git 共用目錄下的 pstack/orchestrate/<slug>/", detail: "跟 Resume storage 放在同一個 Git 共用目錄，這樣你開多個 worktree 也能看到同一份目標與決策紀錄。寫入時要注意沙盒權限。" },
  { cat: "drivers", catLabel: "流程與內建技能", action: "run（實際跑起來看有沒有壞）", codex: "用 shell 親自執行程式並看輸出", detail: "舉例：改完 CLI 工具後，自己跑一次指令確認印出來的東西是對的。" },
  { cat: "drivers", catLabel: "流程與內建技能", action: "Project UI driver（操作畫面測試）", codex: "用現有自動化工具，或請人類手動點看看", detail: "沒親眼看到畫面或結果前，不能說「已經完成了」。" },
  { cat: "drivers", catLabel: "流程與內建技能", action: "plugin-dev:skill-development（寫技能教學）", codex: "照 Codex 寫技能規範或 writing-skills", detail: "保持開頭有 name 與 description，詳細內容放後面（漸進式揭露）。" },
  { cat: "drivers", catLabel: "流程與內建技能", action: "loop（定時重複檢查，用於 babysit）", codex: "自己隔一段時間重跑，或用 Codex 排程", detail: "Codex 沒有內建 loop 技能，需要靠你自己手動重跑或設定排程任務。" }
];

// 21 個 Per-skill notes（白話 + 舉例）
const SKILLS = [
  {
    id: "why",
    cat: "understand",
    catLabel: "理解與推理",
    title: "追查理由（查歷史決策與 MCP）",
    summary: "查「目前有哪些 MCP 工具」時，看 Codex 實際連線的工具清單，不要去讀 .mcp.json。",
    note: "白話說：Claude 會把 MCP 設定寫在 .mcp.json，但 Codex 不一定用那個檔案。所以執行 why 時，要以當前對話裡 Codex 實際看得到的工具為準，再搭配 git log / PR 紀錄查明當初為什麼這樣設計。",
    prompt: "$pstack:why 為什麼付款改用非同步事件？請列出有紀錄的理由與未知的部分",
    raw: "List MCP servers from the tools Codex exposes to the session, not from `.mcp.json` or `claude mcp list`."
  },
  {
    id: "interrogate",
    cat: "review",
    catLabel: "審查與對戰",
    title: "對抗式詰問（找不同模型來挑毛病）",
    summary: "把原本的代理設定換成 spawn_agent，並盡量讓參與挑毛病的模型都不一樣。",
    note: "舉例：你可以同時派 gpt-6.2-astra、gpt-6.2-sol 跟 gpt-6.1-terra 來挑戰同一份設計，利用不同模型的盲點互補來抓出漏洞。",
    prompt: "$pstack:interrogate 請用多個不同模型來挑戰這份 API 設計的漏洞",
    raw: "The `subagent_type`/`model` dispatch fields map to `spawn_agent`; substitute your configured Codex models and keep the adversary panel model-diverse."
  },
  {
    id: "arena",
    cat: "review",
    catLabel: "審查與對戰",
    title: "多模型競技場（各寫一版再互評）",
    summary: "多個候選方案跟最後的交叉裁判都改用 spawn_agent；只有「裁判跟暫定第一名是不同模型家族」時才跑 Phase C。",
    note: "白話說：如果裁判跟第一名其實是同一家同一系列模型（或根本看不出家族），就別硬跑跨家族檢查（Phase C），直接回報「已跳過跨家族檢查」並進入 Phase D 計分。",
    prompt: "$pstack:arena 針對這個快取架構，開多個模型各自提案並交叉評分",
    raw: "The parallel candidates and the cross-judge map to `spawn_agent`; substitute your configured Codex models for the runners and the cross-judge pool (see Model names above). Run Phase C only when the effective judge and provisional winner are known to be different families. If the judge's family is unknown or repeats the winner's family, report the skipped cross-family check and continue with Phase D scoring."
  },
  {
    id: "architect",
    cat: "review",
    catLabel: "審查與對戰",
    title: "架構設計（遇大事轉進 arena）",
    summary: "碰到大型或有爭議的架構決策時，它會轉去呼叫 arena，所以一樣適用 spawn_agent 跟模型替換。",
    note: "舉例：決定「要不要拆微服務」這種大題目時，就會觸發多模型提案互評，規則跟 arena 完全一樣。",
    prompt: "$pstack:architect 規劃多租戶權限隔離的資料庫架構",
    raw: "A large or contested design goes through the **arena** skill, so its `spawn_agent` fan-out and model substitution apply here too."
  },
  {
    id: "no-comments",
    cat: "review",
    catLabel: "審查與對戰",
    title: "清除多餘註解",
    summary: "Codex 沒有內建 comment-sicko 這個角色，請改開 spawn_agent 並叫他先讀該角色的說明檔。",
    note: "派發小幫手時，第一句告訴他：「請先完整閱讀 poteto-mode/references/agents/comment-sicko.md，再幫我檢查這份 diff 有沒有廢話註解。」",
    prompt: "$pstack:no-comments 檢查這次修改有沒有多餘或過時的註解",
    raw: "There is no `comment-sicko` subagent type; see Subagent policy above."
  },
  {
    id: "thermos",
    cat: "review",
    catLabel: "審查與對戰",
    title: "雙重核彈級審查",
    summary: "沒有專用的兩個審查員角色；改成自己開兩個 spawn_agent，分別叫他們讀對應的審查技能。",
    note: "兩個小幫手各自閱讀 thermo-nuclear-review（抓邏輯錯誤）與 thermo-nuclear-code-quality-review（抓程式碼品質），且只看你貼給他的 diff，避免被對話歷史干擾。",
    prompt: "$pstack:thermos 對這次的 PR 變更做雙重嚴格審查",
    raw: "There are no thermo-nuclear subagent types; see Subagent policy above."
  },
  {
    id: "how",
    cat: "understand",
    catLabel: "理解與推理",
    title: "追蹤程式怎麼運作的",
    summary: "這個技能會派一個「只看不改」的小幫手去翻程式碼，在 Codex 一樣用 spawn_agent。",
    note: "提醒：Codex 的探索角色不會強制鎖住寫入權限，所以派發時一定要在任務說明寫清楚「只准看檔案，絕對不能改任何檔案」。",
    prompt: "$pstack:how 幫我追蹤這個 webhook 重試機制的完整程式路徑",
    raw: "The one read-only subagent maps to `spawn_agent`."
  },
  {
    id: "teach",
    cat: "understand",
    catLabel: "理解與推理",
    title: "技術教學拆解（同時查 how 與 why）",
    summary: "同時跑 how（怎麼寫的）跟 why（為什麼這樣寫）就是同時呼叫兩次 spawn_agent；若要生圖則用 Codex 的圖片工具。",
    note: "舉例：想快速搞懂公司一個陌生模組，teach 會同時派兩個小幫手，一個追程式碼、一個翻 git 歷史，最後合起來講給你聽。",
    prompt: "$pstack:teach 用白話搭配流程說明這個系統的訂單狀態機",
    raw: "Running `how` and `why` in parallel maps to `spawn_agent` fan-out; image generation uses the configured Codex equivalent."
  },
  {
    id: "figure-it-out",
    cat: "understand",
    catLabel: "理解與推理",
    title: "自己查明棘手問題",
    summary: "裡面點名到的每一個「工程原則（principle）」，都要用 shell 直接開檔案來讀，選單裡找不到。",
    note: "舉例：如果它提到某個除錯原則，不要去技能列表找，直接用 shell 讀對應的 ../principle-<名稱>/SKILL.md。",
    prompt: "$pstack:figure-it-out 查明為什麼這支測試在 CI 上偶爾會超時",
    raw: "Read each principle skill it names through the principle-leaf row in Tool actions, since Codex does not list principle leaves."
  },
  {
    id: "typescript-best-practices",
    cat: "understand",
    catLabel: "理解與推理",
    title: "TypeScript 最佳實踐",
    summary: "一樣要把裡面提到的每條「工程原則（principle）」，用 shell 直接開檔案來讀。",
    note: "只要把原則名稱轉成小寫加連字號（kebab-case），就能直接讀 <poteto-mode目錄>/../principle-<名稱>/SKILL.md。",
    prompt: "$pstack:typescript-best-practices 幫我檢查這組型別定義有沒有更好的寫法",
    raw: "Read each principle skill it names through the principle-leaf row in Tool actions, since Codex does not list principle leaves."
  },
  {
    id: "create-verification-skill",
    cat: "verify",
    catLabel: "驗證技能",
    title: "建立「自動驗證」技能",
    summary: "產生出來的驗證技能不要存到 .claude/skills/verify/，要存到 Codex 看得到的專案技能資料夾。",
    note: "白話說：測試用的腳本寫法完全一樣，只是「存檔資料夾」要換成 Codex 的專案技能目錄（例如 .agents/skills/），Codex 下次才讀得到。",
    prompt: "$pstack:create-verification-skill 幫結帳流程建立一個可重複執行的驗證技能",
    raw: "The generated skill lands under `.claude/skills/verify/` on Claude Code; write it to Codex's project-skill location instead. The app-driving harness is platform-neutral."
  },
  {
    id: "maintain-verification-skill",
    cat: "verify",
    catLabel: "驗證技能",
    title: "維護「自動驗證」技能",
    summary: "同時派人讀各功能程式碼改用多次 spawn_agent；要更新的技能檔案在 Codex 的技能目錄，不在 .claude/skills/。",
    note: "舉例：功能改版後要更新驗證步驟，記得去 .agents/skills/ 找原本寫好的驗證技能來改。",
    prompt: "$pstack:maintain-verification-skill 根據最新的結帳 API 更新驗證步驟",
    raw: "The parallel per-feature source readers map to `spawn_agent` fan-out; the project-local skill lives under Codex's skills location, not `.claude/skills/`."
  },
  {
    id: "create-formal-verification-skill",
    cat: "verify",
    catLabel: "驗證技能",
    title: "建立「形式驗證」技能",
    summary: "把產生的技能寫進 Codex 的專案技能資料夾，並以要驗證的區域命名。",
    note: "形式驗證器（例如 TLA+ 或狀態機檢查）跟執行指令都不分平台，只有存檔位置改到 Codex 目錄。",
    prompt: "$pstack:create-formal-verification-skill 為餘額扣款邏輯建立形式驗證技能",
    raw: "Write the generated skill to Codex's project-skill location, named for the area it verifies. The verifier and its run command are platform-neutral."
  },
  {
    id: "maintain-formal-verification-skill",
    cat: "verify",
    catLabel: "驗證技能",
    title: "維護「形式驗證」技能",
    summary: "所有專案自訂技能（包含形式驗證）都放在 Codex 的專案技能資料夾。",
    note: "通常就是專案底下的 .agents/skills/<技能名稱>/。",
    prompt: "$pstack:maintain-formal-verification-skill 同步更新狀態機形式驗證規格",
    raw: "Project skills, the formal verification skill among them, live under Codex's project-skill location."
  },
  {
    id: "reflect",
    cat: "memory",
    catLabel: "記憶與反思",
    title: "從這次經驗反思並更新技能",
    summary: "不能直接去改 plugins/cache 裡裝好的技能！經你同意後，要複製到 .agents/skills/<技能>/ 或 ~/.codex/skills/<技能>/ 再改。",
    note: "白話說：1. 它原本找 Claude 紀錄的程式不能用，直接根據當下這段對話來反思就好。2. 如果 ~/.agents/skills/<技能> 是軟連結（僅裝技能的模式），不能透過它複製或修改。3. 複製出來改完後，Codex 選單會同時出現原本的 pstack:<技能> 跟你的 <技能>，不會自動合併。",
    prompt: "$pstack:reflect 把我們剛才踩到的坑整理起來，寫進技能規則裡",
    raw: "The transcript finder reads Claude Code's layout under `${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects/`, so work from the conversation in your context, as the skill allows when the finder finds nothing. For a pstack skill, never edit the installed plugin under `${CODEX_HOME:-~/.codex}/plugins/cache/`. Codex does not discover `.claude/skills/` or Claude Code's personal skills folder, so before approval show the destination in Codex's skill folders, and after approval copy the skill folder there: the repository's `.agents/skills/<skill>/` for a project copy, or `${CODEX_HOME:-~/.codex}/skills/<skill>/` for a personal one. In a skills-only install `~/.agents/skills/<skill>` is a link into a pstack checkout, so do not copy to or edit through it. Edit a project or personal skill where it already lives. Codex lists the plugin's copy as `pstack:<skill>` and the edited copy as `<skill>`, both enabled, and does not merge them."
  },
  {
    id: "recall",
    cat: "memory",
    catLabel: "記憶與反思",
    title: "回想這個專案以前聊過什麼",
    summary: "去讀這個專案的 Codex rollout 紀錄（~/.codex/sessions）；聊天內容在 payload.type 為 message 的紀錄裡。",
    note: "絕對不要去翻 ~/.claude/projects/。讀 Codex 的 .jsonl 紀錄時，發話者在 payload.role（例如 user / assistant），記得跳過 developer 紀錄（那是系統塞進去的指令，不是你們的對話）。",
    prompt: "$pstack:recall 幫我找上週我們討論過快取失效策略的那段對話",
    raw: "Search this workspace's Codex rollouts (see Tool actions). Do not list or read `${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects/`. It holds Claude Code transcripts, not this session's history. In a rollout, chat messages are the `response_item` records whose `payload.type` is `message`, with the speaker in `payload.role`. Skip `developer` records, which are injected instructions."
  },
  {
    id: "show-me-your-work",
    cat: "memory",
    catLabel: "記憶與反思",
    title: "檢查 AI 有沒有偷懶沒跑測試",
    summary: "用 CODEX_THREAD_ID 跟狀態資料庫，精準對到「這一輪」的 Codex 紀錄來檢查；找不到或有重複就老實說無法檢查。",
    note: "白話說：如果你之前用過 revert 退回對話，資料夾裡會有好幾個檔名很像的紀錄檔，不能只看檔名就隨便挑一個。萬一對不到確切檔案，直接回報「無法稽核」，絕不亂猜。",
    prompt: "$pstack:show-me-your-work 稽核這回合 AI 說測試通過是真的有跑還是用猜的",
    raw: "Check the log against this run's current Codex rollout, using `CODEX_THREAD_ID` and the state index as described in Tool actions. A filename suffix alone cannot select the current file after revert. If the current path is unavailable or ambiguous, report that the audit could not run instead of guessing a rollout. Do not read Claude Code's projects directory."
  },
  {
    id: "automate-me",
    cat: "memory",
    catLabel: "記憶與反思",
    title: "從歷史對話找出重複工作做成自動化",
    summary: "一樣要用 Codex 的專案範圍規則去撈歷史對話，而且只能把符合這個專案的紀錄交給分析小幫手。",
    note: "最後產出新技能時，寫法比照 Codex 技能規範（保留 name/description 與漸進式結構）。",
    prompt: "$pstack:automate-me 從這個專案過去的對話裡，找出我常重複做的事並做成技能",
    raw: "Locate Codex history using the workspace-scoped transcript row above. Give mining delegates only the matched transcripts. `plugin-dev:skill-development` resolves through the skills table above."
  },
  {
    id: "setup-pstack",
    cat: "ops",
    catLabel: "設定與團隊",
    title: "初始化 pstack 模型與偏好設定",
    summary: "去 runtimes.md 看 Codex 設定表放哪裡，然後把裡面的模型名稱全換成你的 Codex 模型。",
    note: "角色分類跟 Claude 版一模一樣，你只要把模型代號換掉就好。",
    prompt: "$pstack:setup-pstack 幫我設定 Codex 要用的模型清單",
    raw: "The skill's [Other runtimes](../../setup-pstack/references/runtimes.md) table names the Codex sheet path and how it loads; the slugs are your Codex models (see Model names above). The role rows are identical."
  },
  {
    id: "swarm",
    cat: "ops",
    catLabel: "設定與團隊",
    title: "多代理大軍同時開工",
    summary: "每個隊員就是一次 spawn_agent 呼叫（本來就會同時跑）；凡是要改程式的隊員，都要給他獨立的 worktree 或專屬資料夾。",
    note: "舉例：派 3 個隊員同時重構 3 個模組，要開 3 個 worktree 資料夾，且在收尾合併前確認每位隊員都已經停手。",
    prompt: "$pstack:swarm 派三個小幫手各自在獨立 worktree 平行重構三個模組",
    raw: "Each worker is a `spawn_agent` call on your configured Codex model, and those calls already run concurrently; give each writing worker its own worktree or output directory (see Subagent policy above)."
  },
  {
    id: "babysit",
    cat: "ops",
    catLabel: "設定與團隊",
    title: "持續盯梢 PR 或進度",
    summary: "裡面用到的 loop（定時重跑）跟 AskUserQuestion（問人）直接照上方工具對照表處理。",
    note: "Codex 沒有 loop 技能，所以就是隔幾分鐘手動重執行一次，或設定 Codex 的排程任務。",
    prompt: "$pstack:babysit 幫我盯這筆 PR 的 CI 狀態直到可以合併",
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
