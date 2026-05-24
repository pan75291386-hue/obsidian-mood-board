# Obsidian Mood Board 🌿

A cozy, all-in-one personal workspace plugin for [Obsidian](https://obsidian.md). Todos, projects, books, mood + sketch, and diary — all in a single page, with eight carefully curated color themes.

一个温柔的 Obsidian 一页式个人工作台。待办、论文与项目、书籍、心情 + 涂鸦、小日记 — 全部在一个页面里，配 8 套精心设计的高级主题。

> **Live in your vault.** Every entry is mirrored to a real `.md` file so your data survives plugin reinstalls and is fully readable outside the plugin.
>
> **数据安心存在 vault 里。** 所有记录都同步写入对应的 `.md` 文件，即使插件被卸载重装也不丢，离开插件也能用 Obsidian 原生阅读。

---

## 🆕 What's New / 版本更新

最近几个版本主要解决的问题：

### 1. Mood entries no longer get edited by accident / 心情误触修改的问题

**EN:** Clicking a past mood entry now opens a **read-only detail view** first. Edit mode requires clicking the explicit "Edit" button — no more accidental changes from a stray click. The detail view shows the full sketch (not just a badge).

**中文：** 点击心情历史里的任何一条，先打开**只读详情弹窗**（大号 emoji + 备注 + 完整涂鸦图），要修改必须显式点底部的「编辑」按钮。再也不会因为误触改坏数据。

### 2. Themes reduced from 16 to 8 distinct, high-end palettes / 主题从 16 个精简到 8 个，每个性格鲜明

**EN:** Removed similar/redundant themes. The 8 remaining ones each use an intentional 主色 ↔ 撞色 (primary ↔ contrast) relationship inspired by high-end web design — desaturated, with "差し色 (sashi-iro)" accents applied sparingly only to critical UI (delete buttons, overdue chips, streak fires, rating stars).

**中文：** 主题从 16 个砍到 8 个，砍掉重复 / 不够特别的。8 个保留 / 新增的都按高端网页设计的「主色 ↔ 撞色」逻辑设计 — 整体低饱和，撞色（橘 / 红 / 金 / 蓝 等）只在最关键的位置出现（删除按钮、过期 chip、连续打卡火苗、评分星星），用得越克制越有冲击力。

### 3. No-flicker partial refresh / 添加内容不再全页闪烁

**EN:** Adding a todo / mood / book / project used to repaint the entire dashboard, causing a visible flicker. Now only the affected card re-renders, atomically (single DOM mutation). Other cards keep their scroll position, focus state, and filter state. The 0.4s fade-in animation only fires on first load.

**中文：** 之前添加待办 / 心情 / 书籍 / 项目时整页 DOM 拆掉重建，会闪一下。现在只重画对应的那张卡，单次原子替换 (`replaceChild`)，其他卡保留滚动位置、焦点、筛选状态。入场动画也只在首次打开时跑一次。

### 4. Drawing canvas moved into the mood modal / 涂鸦画板放进了心情弹窗

**EN:** The sketch canvas no longer takes up space on the dashboard. When you click a mood emoji, the modal opens with: multi-select emoji grid + drawing canvas (8 macaron colors × 3 brush sizes) + note input. Sketches are bound to that mood entry. The history list shows just a small pencil badge for entries with sketches — click to see the full image in the detail modal.

**中文：** 涂鸦画板从仪表盘上撤下来，放进了心情录入弹窗里。点击任意一个 emoji → 弹窗包含：多选 emoji 格子 + **8 色马卡龙画笔 × 3 档粗细** + 备注输入框。涂鸦自动绑定到那条心情记录。历史列表里只在有涂鸦的条目上显示**一个小铅笔角标**，点击进入详情弹窗看完整涂鸦。

### 5. Diary: archive-and-clear flow / 日记保存即清空

**EN:** Writing a new diary entry now follows an "archive" pattern: type → click save → the textarea clears, content gets appended (with a `[HH:mm]` timestamp) to the day's entry. Past entries open in a modal for viewing/editing — they never auto-load back into the input, so you can't accidentally overwrite. Diary files in vault are named `YYYYMMDD.md`.

**中文：** 日记改成「写完归档」模式：写 → 点保存 → 输入框自动清空，内容以 `[HH:mm]` 时间戳追加到当天的日记里。回看 / 编辑都在弹窗里完成，不会自动加载回输入框，所以也不会误改。Vault 里的日记文件用 `YYYYMMDD.md` 命名，一天一篇。

### 6. Vault-backed persistence with auto-recovery / Vault 双向持久化 + 启动恢复

**EN:** All data (todos / projects / books / moods / diaries) is mirrored to real `.md` files in vault folders. On startup, the plugin scans these folders and **automatically restores** any entries that exist in the vault but not in `data.json` — so if your plugin data ever gets wiped, the plugin recovers everything from vault on next launch.

**中文：** 所有数据（待办 / 项目 / 书籍 / 心情 / 日记）都同步写入 vault 里对应文件夹的 `.md` 文件。插件启动时会扫描这些文件夹，**自动把 vault 里有但 data.json 里没有的条目导回**。即使插件数据被清空 / 卸载重装，下次启动会自动找回所有数据。

### 7. 3:7 column layout, each column scrolls independently / 三七分版面，左右独立滚动

**EN:** Sidebar (30%): recent edits / habits / mood. Main (70%): todos / projects / books / diary. Each column scrolls on its own — cards stay at their natural height; nothing gets cut off at the bottom.

**中文：** 左栏 30%：最近编辑 / 习惯 / 心情。右栏 70%：待办 / 项目 / 书籍 / 日记。每列独立竖向滚动，卡片自然高度，底部不会被截。

---

## ✨ Features / 功能

### Modules in one workspace / 一页式工作区

| Module / 模块 | EN | 中文 |
|---|---|---|
| **📋 Today's Todos** 今日待办 | three-tier priority, due dates, tags, five filters | 三档优先级 + 截止日期 + 标签 + 5 种筛选 |
| **🎯 Projects & Papers** 论文与项目 | type / status / progress slider / deadline / notes | 类型 + 状态 + 进度滑块 + 截止 + 阶段笔记 |
| **🌱 Habits** 习惯小径 | 21-day heatmap, streak fire, in-card CRUD | 21 天热图 + 连续打卡火苗 + 卡内增删 |
| **🌸 Mood + Sketch** 心情笔记 | multi-select emojis, note, drawing canvas | 多选 emoji + 备注 + 内嵌画板 |
| **📚 Books** 书页时光 | status, click stars to rate, progress, reading notes | 状态 + 点击评分 + 进度条 + 读书笔记 |
| **🪶 Daily Diary** 今日小记 | timestamped append entries, archive flow | 时间戳追加 + 归档式 |
| **📑 Recent Edits** 最近编辑 | sidebar showing recent vault files | 侧栏展示最近编辑过的笔记 |

### Vault file structure / Vault 文件结构

```
<vault>/
├── 待办/             ← todos (.md per item) / 待办（每条一个 .md）
├── 项目/             ← projects & papers / 论文与项目
├── 书籍/             ← books with star ratings / 书籍（含星级评分）
├── 心情/             ← mood entries / 心情记录
├── 心情涂鸦/         ← sketch PNGs / 涂鸦图片
└── 日记/             ← daily diaries YYYYMMDD.md / 日记
```

Each file has proper YAML frontmatter (`fd-type: todo/project/book/mood/diary` + `id` + full fields) so they're machine-readable for the auto-recovery scan.

每个文件都有 YAML frontmatter（`fd-type` + `id` + 完整字段），插件启动扫描时能识别并自动恢复。

### 8 curated themes / 8 个精选主题

| Theme | Primary ↔ Contrast | Vibe |
|---|---|---|
| **森林晨雾** Dawn 🌿⭐ | Deep moss `#3D5A3F` ↔ burnt orange `#D4654A` | Warm forest, contrast restrained / 暖森林，撞色克制 |
| **京都茶室** Sabi 🍵 | Matcha `#5C6E58` + lacquer black `#1A1A1A` + vermillion `#C44536` | Wabi-sabi Japanese / 侘寂日式 |
| **暮色微醺** Dusk 🌸 | Smoke purple `#6B5E7F` + peach `#E8A87C` + mint `#85B79D` | Soft twilight / 柔暖暮色 |
| **海雾松烟** Coastal 🌊 | Deep pine `#2C4A52` + matte gold `#C9A961` | Museum / 博物馆质感 |
| **稻田秋分** Harvest 🌾 | Caramel `#7D6B47` + pine green `#3A6B4F` + mustard `#D9A441` | Earth tones / 大地系 |
| **宣纸墨色** Ink 🖋 | Rice paper `#F0E9DD` + sumi `#1F1A12` | Asian minimal / 极简东方 |
| **亚麻深蓝** Linen 🪶 | Linen `#EFE9D8` + indigo `#2C3E5C` + brass `#B69770` | Nordic cool / 北欧冷雅 |
| **碳金夜色** Carbon 🌑 | Charcoal `#1A1815` + warm copper `#B58965` | Dark luxe / 深色奢华 |

⭐ Default theme / 默认主题

---

## 📦 Installation / 安装

### Manual install / 手动安装
1. Download or clone this repo / 下载或 clone 本仓库，请注意只用复制main.js、manifest.json、styles.css、versions.json即可，直接替换插件文件夹里的对应文件
2. Copy the folder into `<your-vault>/.obsidian/plugins/obsidian-mood-board/` / 复制文件夹到 vault 内的插件目录，即你的obsidian所在的plugins目录
3. In Obsidian: **Settings → Community plugins → Enable Obsidian Mood Board** / Obsidian 设置 → 第三方插件 → 启用
4. Click the dashboard icon in the left ribbon, or run command **Open Obsidian Mood Board** / 点击左侧 ribbon 上的 dashboard 图标，或在命令面板里搜索

### From BRAT / 通过 BRAT
Add this repo URL to [BRAT](https://github.com/TfTHacker/obsidian42-brat) for automatic updates.

通过 [BRAT](https://github.com/TfTHacker/obsidian42-brat) 插件添加本仓库地址，可自动更新。

---

## ⚙️ Settings / 设置

In Obsidian Settings → Obsidian Mood Board:

- **Theme / 主题** — 8 presets / 8 套预设
- **Display modules / 显示模块** — toggle each card / 各模块单独开关
- **Folder paths / 文件夹路径** — for diary / todo / project / book / mood / 各类条目存放位置
- **Recent edits count / 最近编辑数量** — 3 to 20 / 3 到 20 篇
- **Manual recover / 立即从 vault 恢复数据** — re-scan vault folders / 手动触发扫描

---

## 🛠️ Development / 开发

The plugin is a single `main.js` file (no build step required) plus `styles.css` and `manifest.json`. Edit and reload Obsidian (`Ctrl+P → Reload app without saving`).

本插件是单文件 `main.js`（无需构建步骤）+ `styles.css` + `manifest.json`。修改后在 Obsidian 里 `Ctrl+P` → `Reload app without saving` 重载即可。

```
.
├── main.js          # plugin code / 插件代码
├── styles.css       # theme + layout / 主题与布局
├── manifest.json    # plugin metadata / 插件元数据
├── versions.json    # community store version map / 社区商店版本映射
├── LICENSE          # MIT
└── README.md
```

---

## 📜 License / 许可证

MIT — see [LICENSE](LICENSE).

MIT 许可证 — 详见 [LICENSE](LICENSE)。

---

## 🙏 Credits / 致谢

Built for personal use, opened to the community. Inspired by various Obsidian dashboard plugins and a love for soft, paper-like UIs.

为个人使用而建，开放给社区使用。灵感来自各种 Obsidian 仪表盘插件，以及对柔和纸质感界面的偏爱。

If you find a bug or want a feature, open an issue. PRs welcome.

发现 bug 或想要新功能 → 提 issue。欢迎 PR 贡献代码。
