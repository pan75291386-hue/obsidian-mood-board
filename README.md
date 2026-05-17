# Obsidian Mood Board 🌿

A cozy, all-in-one personal workspace plugin for [Obsidian](https://obsidian.md). Todos, projects, books, mood + sketch, and diary — all in a single page, with five hand-tuned macaron color themes.

> Live in your vault. Every entry is mirrored to a real `.md` file so your data survives plugin reinstalls and is fully readable outside the plugin.

## ✨ Features

### Six modules in one workspace
- **📋 Today's Todos** — three-tier priority, due dates, tags, five filters
- **🎯 Projects & Papers** — type / status / progress slider / deadlines / per-project notes
- **🌱 Habits** — 21-day heatmap with click-to-backfill, streak counter, in-card CRUD
- **🌸 Mood + Sketch** — multi-select moods, written note, **built-in drawing canvas** (8 colors × 3 brush sizes)
- **📚 Books** — status (reading/finished/plan), click-to-rate stars, progress bar, reading notes
- **🪶 Daily Diary** — append-style timestamped entries, archive after writing, full history viewable in modal
- Plus a **Recent Edits** sidebar showing your most-recently-touched markdown files

### Vault-backed persistence (data survives plugin reinstall)
Every saved item is written to a real markdown file in your vault with proper YAML frontmatter:

```
<vault>/
├── 待办/              ← todos (one .md per item)
├── 项目/              ← papers & projects
├── 书籍/              ← books with star ratings in the body
├── 心情/              ← mood entries with linked sketches
├── 心情涂鸦/          ← sketches as PNGs
└── 日记/              ← daily diaries named YYYYMMDD.md
```

On startup, the plugin scans these folders and **automatically restores** any entries that exist in the vault but not in `data.json` — so if your plugin data ever gets wiped, your work is safe.

### Five macaron themes
- **抹茶森系** Pistachio green on cream
- **大地暖意** Dusty caramel & terracotta
- **春日少女** Soft dusty rose
- **北欧简约** Fog blue & ivory
- **极光夜空** Muted slate purple (dark)

Switch in plugin settings. Each theme has a paired dark variant where applicable.

### One-page layout, no scrolling
- **3 : 7 column split** — sidebar (recent / todos / habits / mood) + main (projects / books / diary)
- Each column scrolls independently, cards stay at natural height
- Click the chevron in any card header to collapse what you don't need

## 📦 Installation

### Manual install (for now)
1. Download / clone this repo
2. Copy the folder into `<your-vault>/.obsidian/plugins/obsidian-mood-board/`
3. In Obsidian: **Settings → Community plugins → Enable Obsidian Mood Board**
4. Click the home / dashboard icon in the left ribbon (or run command `Open Obsidian Mood Board`)

### From the BRAT plugin
Add this repo URL to [BRAT](https://github.com/TfTHacker/obsidian42-brat) for automatic updates.

## 🎨 Customization

All theme colors and accent colors live in `styles.css` as CSS custom properties (`--fd-*`). Easy to override in your snippets folder if you want to tweak.

In plugin settings you can configure:
- Active theme (5 presets)
- Which modules to show
- Folder paths for each data type (待办, 项目, 书籍, 心情, 日记)
- Recent-edits count (3 – 20)
- Accent color (5 forest tones)
- Per-card collapse state

## 🛠️ Development

The plugin is a single `main.js` file (no build step required) plus `styles.css` and `manifest.json`. Edit and reload Obsidian (`Ctrl+P → Reload app without saving`).

```
.
├── main.js          # plugin code
├── styles.css       # theme + layout
├── manifest.json    # plugin metadata
├── LICENSE          # MIT
└── README.md
```

## 📜 License

MIT — see [LICENSE](LICENSE).

## 🙏 Credits

Built for personal use, opened to the community. Inspired by various Obsidian dashboard plugins and a love for soft, paper-like UIs.

If you find a bug or want a feature, open an issue. PRs welcome.
