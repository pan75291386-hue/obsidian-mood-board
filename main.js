"use strict";

/* ========================================
   Obsidian Mood Board
   个人工作台插件 v3.0 - 温暖森系精致版
   ======================================== */

const {
    Plugin, ItemView, moment, setIcon, Notice,
    Modal, Setting, PluginSettingTab
} = require("obsidian");

const VIEW_TYPE = "obsidian-mood-board";

// ===== 默认设置 =====
const DEFAULT_SETTINGS = {
    modules: {
        todo: true,
        projects: true,
        books: true,
        mood: true,
        diary: true,
        habits: true,
        recent: true
    },
    collapsed: {},
    theme: "dawn",
    recentDocCount: 8,
    diaryFolder: "日记",
    todoFolder: "待办",
    projectFolder: "项目",
    bookFolder: "书籍",
    moodFolder: "心情",
    accentColor: "moss",
    habits: [
        { id: 1, name: "喝水 8 杯", icon: "droplet" },
        { id: 2, name: "冥想 10 分钟", icon: "brain" }
    ],
    quotes: [
        "今天也要慢慢来呀 🌿",
        "保持热爱，奔赴山海",
        "把日子过成一首小诗",
        "做一件喜欢的小事就够了",
        "山有顶峰，海有彼岸 ✨",
        "愿你温柔，也有锋芒",
        "微风正好，去散散步吧"
    ]
};

// 森系强调色
const ACCENT_COLORS = {
    moss:       { primary: "#87a96b", bg: "rgba(135, 169, 107, 0.12)", label: "抹茶绿" },
    sage:       { primary: "#9caf88", bg: "rgba(156, 175, 136, 0.12)", label: "鼠尾草" },
    terracotta: { primary: "#c87856", bg: "rgba(200, 120, 86, 0.12)", label: "赤陶橙" },
    cream:      { primary: "#b08968", bg: "rgba(176, 137, 104, 0.12)", label: "奶咖棕" },
    dusk:       { primary: "#b8869a", bg: "rgba(184, 134, 154, 0.12)", label: "暮粉" },
    rose:       { primary: "#c4828a", bg: "rgba(196, 130, 138, 0.12)", label: "玫粉" },
    blue:       { primary: "#7b9eb5", bg: "rgba(123, 158, 181, 0.12)", label: "湖蓝" },
    green:      { primary: "#87a96b", bg: "rgba(135, 169, 107, 0.12)", label: "抹茶" },
    amber:      { primary: "#c9a87c", bg: "rgba(201, 168, 124, 0.12)", label: "暖琥珀" },
    violet:     { primary: "#a695c4", bg: "rgba(166, 149, 196, 0.12)", label: "薰衣草" }
};

// 主题预设
// 八个精选主题，各有鲜明性格
const THEMES = {
    dawn:    { label: "森林晨雾",   desc: "深苔绿 ↔ 焦橘陶土 · 暖森林撞色" },
    sabi:    { label: "京都茶室",   desc: "抹茶 + 漆黑 + 朱漆红 · 侘寂雅致" },
    dusk:    { label: "暮色微醺",   desc: "烟紫 + 蜜桃橙 + 薄荷 · 柔暖暮色" },
    coastal: { label: "海雾松烟",   desc: "深海松 + 哑光陈金 · 博物馆质感" },
    harvest: { label: "稻田秋分",   desc: "焦糖棕 + 深松绿 + 芥末 · 大地节奏" },
    ink:     { label: "宣纸墨色",   desc: "米黄宣纸 + 浓墨 + 朱印 · 极简东方" },
    linen:   { label: "亚麻深蓝",   desc: "亚麻米 + 深靛蓝 + 黄铜 · 北欧冷雅" },
    carbon:  { label: "碳金夜色",   desc: "炭灰 + 暖铜 + 象牙 · 深色奢华" }
};

const MOOD_OPTIONS = [
    { emoji: "🌞", label: "开心" },
    { emoji: "🌿", label: "平静" },
    { emoji: "🌸", label: "幸福" },
    { emoji: "☕", label: "惬意" },
    { emoji: "🌧️", label: "低落" },
    { emoji: "🍃", label: "思念" },
    { emoji: "🔥", label: "干劲" },
    { emoji: "😴", label: "疲惫" },
    { emoji: "🌙", label: "孤独" },
    { emoji: "🌊", label: "焦虑" },
    { emoji: "🍂", label: "感伤" },
    { emoji: "✨", label: "灵感" }
];

const MOOD_SUGGESTIONS = [
    "今天阳光真好",
    "和朋友见了面",
    "读了喜欢的书",
    "工作有点累",
    "吃到好吃的",
    "想念某个人",
    "完成了一件事",
    "心情有点复杂"
];

// ===== 确认弹窗 =====
class ConfirmDeleteModal extends Modal {
    constructor(app, text, onConfirm) {
        super(app);
        this.text = text;
        this.onConfirm = onConfirm;
    }
    onOpen() {
        this.contentEl.addClass("fd-modal");
        this.contentEl.createDiv({ text: "确认删除", cls: "modal-title" });
        this.contentEl.createDiv({ text: this.text, cls: "modal-desc" });
        const btnRow = this.contentEl.createDiv({ cls: "modal-btns" });
        btnRow.createEl("button", { text: "再想想", cls: "modal-btn cancel" })
            .addEventListener("click", () => this.close());
        btnRow.createEl("button", { text: "删除", cls: "modal-btn danger" })
            .addEventListener("click", () => { this.onConfirm(); this.close(); });
    }
}

// ===== 心情记录弹窗 =====
class MoodNoteModal extends Modal {
    constructor(app, options = {}) {
        super(app);
        this.initialEmojis = options.initialEmojis || [];
        this.initialNote = options.initialNote || "";
        this.sketchDataUrl = options.sketchDataUrl || null;
        this.existingSketchPath = options.existingSketchPath || null;
        this.isEdit = !!options.isEdit;
        this.onSave = options.onSave;
    }

    onOpen() {
        const selectedEmojis = new Set(this.initialEmojis);
        // 是否附加 / 保留涂鸦
        let attachSketch = !!(this.sketchDataUrl || this.existingSketchPath);

        this.contentEl.addClass("fd-modal");
        this.contentEl.createDiv({
            text: this.isEdit ? "修改这条心情" : "记录此刻的心情",
            cls: "modal-title"
        });

        // 当前选择预览
        const preview = this.contentEl.createDiv({ cls: "mood-preview-multi" });
        const renderPreview = () => {
            preview.empty();
            if (selectedEmojis.size === 0) {
                preview.createDiv({ text: "请选一个或多个心情 ", cls: "mood-preview-empty" });
            } else {
                Array.from(selectedEmojis).forEach(e => {
                    preview.createSpan({ text: e, cls: "mood-preview-emoji" });
                });
            }
        };
        renderPreview();

        // 心情多选格子
        this.contentEl.createDiv({ text: "心情（可多选）", cls: "field-label" });
        const grid = this.contentEl.createDiv({ cls: "mood-select-grid" });
        MOOD_OPTIONS.forEach(m => {
            const chip = grid.createEl("button", {
                cls: "mood-select-chip" + (selectedEmojis.has(m.emoji) ? " selected" : ""),
                attr: { type: "button", title: m.label }
            });
            chip.createSpan({ text: m.emoji, cls: "mood-select-emoji" });
            chip.createSpan({ text: m.label, cls: "mood-select-label" });
            chip.addEventListener("click", () => {
                if (selectedEmojis.has(m.emoji)) {
                    selectedEmojis.delete(m.emoji);
                    chip.classList.remove("selected");
                } else {
                    selectedEmojis.add(m.emoji);
                    chip.classList.add("selected");
                }
                renderPreview();
            });
        });

        // ===== 心情涂鸦画板（嵌入弹窗内）=====
        this.contentEl.createDiv({ text: "随手涂鸦（可选）", cls: "field-label" });

        const sketchToolbar = this.contentEl.createDiv({ cls: "modal-sketch-toolbar" });
        const colors = [
            { color: "#d49d9d", label: "红" },
            { color: "#d4a87a", label: "橙" },
            { color: "#d8c97a", label: "黄" },
            { color: "#9eb487", label: "绿" },
            { color: "#8aa5bc", label: "蓝" },
            { color: "#9d8ac2", label: "紫" },
            { color: "#a8957a", label: "棕" },
            { color: "#52443a", label: "墨" }
        ];
        let currentColor = colors[0].color;
        let currentSize = 4;

        const colorRow = sketchToolbar.createDiv({ cls: "sketch-colors" });
        colors.forEach(c => {
            const btn = colorRow.createEl("button", {
                cls: "sketch-color" + (c.color === currentColor ? " active" : ""),
                attr: { style: `background:${c.color}`, title: c.label, type: "button" }
            });
            btn.addEventListener("click", () => {
                currentColor = c.color;
                colorRow.findAll(".sketch-color").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
            });
        });

        const sizeRow = sketchToolbar.createDiv({ cls: "sketch-sizes" });
        [
            { size: 2, label: "细" },
            { size: 5, label: "中" },
            { size: 10, label: "粗" }
        ].forEach(s => {
            const btn = sizeRow.createEl("button", {
                cls: "sketch-size" + (s.size === currentSize ? " active" : ""),
                attr: { type: "button", title: s.label }
            });
            btn.createEl("span", {
                cls: "sketch-size-dot",
                attr: { style: `width:${s.size + 2}px;height:${s.size + 2}px;` }
            });
            btn.addEventListener("click", () => {
                currentSize = s.size;
                sizeRow.findAll(".sketch-size").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
            });
        });

        const clearBtn = sketchToolbar.createEl("button", {
            text: "清空",
            cls: "mini-btn",
            attr: { type: "button", style: "margin-left:auto;" }
        });

        const canvasWrap = this.contentEl.createDiv({ cls: "modal-sketch-canvas-wrap" });
        const canvas = canvasWrap.createEl("canvas", { cls: "modal-sketch-canvas" });
        const ctx = canvas.getContext("2d");
        let canvasDirty = false;

        requestAnimationFrame(() => {
            const rect = canvasWrap.getBoundingClientRect();
            const w = Math.floor(rect.width) || 400;
            canvas.width = w;
            canvas.height = 180;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";

            // 编辑时载入已有涂鸦
            if (this.existingSketchPath) {
                const img = new Image();
                img.onload = () => {
                    try { ctx.drawImage(img, 0, 0, canvas.width, canvas.height); }
                    catch (_) {}
                };
                try {
                    img.src = this.app.vault.adapter.getResourcePath(this.existingSketchPath);
                } catch (_) {}
            }
        });

        let drawing = false, lastX = 0, lastY = 0;
        const getPos = (e) => {
            const rect = canvas.getBoundingClientRect();
            const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
            const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
            return { x, y };
        };
        const startDraw = (e) => {
            drawing = true;
            canvasDirty = true;
            const p = getPos(e);
            lastX = p.x; lastY = p.y;
            ctx.fillStyle = currentColor;
            ctx.beginPath();
            ctx.arc(lastX, lastY, currentSize / 2, 0, Math.PI * 2);
            ctx.fill();
        };
        const moveDraw = (e) => {
            if (!drawing) return;
            const p = getPos(e);
            ctx.strokeStyle = currentColor;
            ctx.lineWidth = currentSize;
            ctx.beginPath();
            ctx.moveTo(lastX, lastY);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            lastX = p.x; lastY = p.y;
        };
        const endDraw = () => { drawing = false; };
        canvas.addEventListener("mousedown", startDraw);
        canvas.addEventListener("mousemove", moveDraw);
        canvas.addEventListener("mouseup", endDraw);
        canvas.addEventListener("mouseleave", endDraw);
        canvas.addEventListener("touchstart", (e) => { e.preventDefault(); startDraw(e); }, { passive: false });
        canvas.addEventListener("touchmove", (e) => { e.preventDefault(); moveDraw(e); }, { passive: false });
        canvas.addEventListener("touchend", endDraw);

        clearBtn.addEventListener("click", () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            canvasDirty = true;
        });

        const isCanvasEmpty = () => {
            try {
                const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
                for (let i = 3; i < data.length; i += 4) {
                    if (data[i] !== 0) return false;
                }
                return true;
            } catch (_) { return true; }
        };

        // 备注
        this.contentEl.createDiv({ text: "感受", cls: "field-label" });
        const suggestionRow = this.contentEl.createDiv({ cls: "mood-suggestion-row" });
        const noteInput = document.createElement("textarea");
        noteInput.className = "mood-note-input";
        noteInput.placeholder = "写下此刻的感受（可选）…";
        noteInput.rows = 3;
        if (this.initialNote) noteInput.value = this.initialNote;

        MOOD_SUGGESTIONS.forEach(s => {
            const chip = suggestionRow.createEl("button", { text: s, cls: "mood-suggestion", attr: { type: "button" } });
            chip.addEventListener("click", () => {
                const current = noteInput.value.trim();
                noteInput.value = current ? `${current}，${s}` : s;
                noteInput.focus();
            });
        });

        this.contentEl.appendChild(noteInput);
        setTimeout(() => noteInput.focus(), 30);

        this.contentEl.createDiv({
            text: "可同时选多个心情 · Ctrl+Enter 保存",
            attr: { style: "font-size: 11.5px; color: var(--text-muted); font-style: italic; margin-top: 6px; text-align: center; letter-spacing: 0.5px;" }
        });

        const btnRow = this.contentEl.createDiv({ cls: "modal-btns" });
        btnRow.createEl("button", { text: "取消", cls: "modal-btn cancel" })
            .addEventListener("click", () => this.close());
        const saveBtn = btnRow.createEl("button", { text: "保存", cls: "modal-btn primary" });

        const submit = () => {
            if (selectedEmojis.size === 0) {
                new Notice("请至少选择一个心情");
                return;
            }
            let sketchDataUrl = null;
            let sketchCleared = false;
            if (canvasDirty) {
                if (isCanvasEmpty()) {
                    sketchCleared = true;
                } else {
                    sketchDataUrl = canvas.toDataURL("image/png");
                }
            }
            this.onSave({
                emojis: Array.from(selectedEmojis),
                note: noteInput.value.trim(),
                sketchDataUrl,
                sketchCleared
            });
            this.close();
        };
        saveBtn.addEventListener("click", submit);
        noteInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit();
        });
    }
}

// ===== 待办详情弹窗（编辑文字 / 截止日 / 标签）=====
class TodoEditModal extends Modal {
    constructor(app, todo, onSave) {
        super(app);
        this.todo = todo;
        this.onSave = onSave;
    }
    onOpen() {
        this.contentEl.addClass("fd-modal");
        this.contentEl.createDiv({ text: "编辑待办", cls: "modal-title" });

        // 文字
        const labelText = this.contentEl.createEl("div", { text: "内容", cls: "field-label" });
        const textInput = document.createElement("textarea");
        textInput.className = "mood-note-input";
        textInput.rows = 2;
        textInput.value = this.todo.text || "";
        this.contentEl.appendChild(textInput);

        // 优先级
        this.contentEl.createEl("div", { text: "优先级", cls: "field-label" });
        const priorityRow = this.contentEl.createDiv({ cls: "priority-row" });
        const priorities = [
            { value: "高", color: "#c87856" },
            { value: "中", color: "#c9a87c" },
            { value: "低", color: "#87a96b" }
        ];
        let selectedPriority = this.todo.priority || "中";
        const priorityBtns = priorities.map(p => {
            const b = priorityRow.createEl("button", {
                cls: "priority-chip" + (p.value === selectedPriority ? " active" : ""),
                attr: { type: "button", "data-value": p.value }
            });
            b.createEl("span", { cls: "priority-dot", attr: { style: `background:${p.color}` } });
            b.createEl("span", { text: p.value });
            b.addEventListener("click", () => {
                selectedPriority = p.value;
                priorityBtns.forEach(x => x.classList.remove("active"));
                b.classList.add("active");
            });
            return b;
        });

        // 截止日期
        this.contentEl.createEl("div", { text: "截止日期", cls: "field-label" });
        const dueRow = this.contentEl.createDiv({ cls: "due-row" });
        const dueInput = dueRow.createEl("input", { type: "date", cls: "due-input" });
        if (this.todo.due) dueInput.value = moment(this.todo.due).format("YYYY-MM-DD");
        const clearDueBtn = dueRow.createEl("button", { text: "清除", cls: "mini-btn", attr: { type: "button" } });
        clearDueBtn.addEventListener("click", () => { dueInput.value = ""; });
        // 快捷
        const quickRow = dueRow.createDiv({ cls: "quick-due" });
        [
            { label: "今天", days: 0 },
            { label: "明天", days: 1 },
            { label: "本周末", days: (6 - moment().day()) || 7 },
            { label: "下周", days: 7 }
        ].forEach(q => {
            const b = quickRow.createEl("button", { text: q.label, cls: "mini-btn", attr: { type: "button" } });
            b.addEventListener("click", () => {
                dueInput.value = moment().add(q.days, "day").format("YYYY-MM-DD");
            });
        });

        // 标签
        this.contentEl.createEl("div", { text: "标签（用空格或逗号分隔）", cls: "field-label" });
        const tagsInput = this.contentEl.createEl("input", {
            type: "text",
            cls: "tag-input",
            attr: { placeholder: "如：工作 学习 健身" }
        });
        if (this.todo.tags && this.todo.tags.length) tagsInput.value = this.todo.tags.join(" ");

        const btnRow = this.contentEl.createDiv({ cls: "modal-btns" });
        btnRow.createEl("button", { text: "取消", cls: "modal-btn cancel" })
            .addEventListener("click", () => this.close());
        btnRow.createEl("button", { text: "保存", cls: "modal-btn primary" })
            .addEventListener("click", () => {
                const text = textInput.value.trim();
                if (!text) {
                    new Notice("内容不能为空");
                    return;
                }
                const tags = tagsInput.value.split(/[\s,，]+/).map(t => t.trim()).filter(Boolean);
                this.onSave({
                    text,
                    priority: selectedPriority,
                    due: dueInput.value || null,
                    tags
                });
                this.close();
            });

        setTimeout(() => textInput.focus(), 30);
    }
}

// ===== 书籍详情弹窗（评分 / 进度 / 笔记 / 编辑）=====
class BookEditModal extends Modal {
    constructor(app, book, onSave) {
        super(app);
        this.book = book;
        this.onSave = onSave;
    }
    onOpen() {
        this.contentEl.addClass("fd-modal");
        this.contentEl.createDiv({ text: "书籍详情", cls: "modal-title" });

        this.contentEl.createEl("div", { text: "书名", cls: "field-label" });
        const titleInput = this.contentEl.createEl("input", {
            type: "text", cls: "tag-input", attr: { placeholder: "书名" }
        });
        titleInput.value = this.book.title || "";

        this.contentEl.createEl("div", { text: "作者", cls: "field-label" });
        const authorInput = this.contentEl.createEl("input", {
            type: "text", cls: "tag-input", attr: { placeholder: "作者" }
        });
        authorInput.value = this.book.author || "";

        // 评分（点击 1-5 星）
        this.contentEl.createEl("div", { text: "评分", cls: "field-label" });
        let rating = this.book.rating || 0;
        const ratingRow = this.contentEl.createDiv({ cls: "rating-row" });
        const renderStars = () => {
            ratingRow.empty();
            for (let i = 1; i <= 5; i++) {
                const s = ratingRow.createEl("button", {
                    text: i <= rating ? "★" : "☆",
                    cls: "rating-star" + (i <= rating ? " filled" : ""),
                    attr: { type: "button", "data-value": i }
                });
                s.addEventListener("click", () => {
                    rating = (rating === i) ? 0 : i;
                    renderStars();
                });
            }
            const clearBtn = ratingRow.createEl("button", { text: "清除", cls: "mini-btn", attr: { type: "button" } });
            clearBtn.addEventListener("click", () => { rating = 0; renderStars(); });
        };
        renderStars();

        // 进度（滑块 + 输入）
        this.contentEl.createEl("div", { text: "阅读进度", cls: "field-label" });
        const progressRow = this.contentEl.createDiv({ cls: "progress-row" });
        const slider = progressRow.createEl("input", {
            type: "range",
            cls: "progress-slider",
            attr: { min: "0", max: "100", step: "1" }
        });
        slider.value = String(this.book.progress || 0);
        const progressValue = progressRow.createEl("span", { text: `${slider.value}%`, cls: "progress-value" });
        slider.addEventListener("input", () => { progressValue.textContent = `${slider.value}%`; });

        // 笔记
        this.contentEl.createEl("div", { text: "读书笔记", cls: "field-label" });
        const noteInput = document.createElement("textarea");
        noteInput.className = "mood-note-input";
        noteInput.rows = 3;
        noteInput.placeholder = "记下打动你的句子，或者读后感…";
        noteInput.value = this.book.note || "";
        this.contentEl.appendChild(noteInput);

        const btnRow = this.contentEl.createDiv({ cls: "modal-btns" });
        btnRow.createEl("button", { text: "取消", cls: "modal-btn cancel" })
            .addEventListener("click", () => this.close());
        btnRow.createEl("button", { text: "保存", cls: "modal-btn primary" })
            .addEventListener("click", () => {
                const t = titleInput.value.trim();
                if (!t) { new Notice("书名不能为空"); return; }
                this.onSave({
                    title: t,
                    author: authorInput.value.trim(),
                    rating,
                    progress: parseInt(slider.value, 10) || 0,
                    note: noteInput.value.trim()
                });
                this.close();
            });
    }
}

// ===== 日记回看弹窗 =====
class DiaryViewModal extends Modal {
    constructor(app, diary, options = {}) {
        super(app);
        this.diary = diary;
        this.onDelete = options.onDelete;
        this.onOpenInVault = options.onOpenInVault;
        this.onSave = options.onSave;     // (newContent) => Promise
        this.mode = "view";               // "view" | "edit"
    }
    onOpen() {
        this.contentEl.addClass("fd-modal");
        this.contentEl.addClass("diary-view");
        this.renderBody();
    }
    renderBody() {
        this.contentEl.empty();

        const date = moment(this.diary.date);
        const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
        this.contentEl.createDiv({
            text: `${date.format("YYYY 年 MM 月 DD 日")} 周${weekdays[date.day()]}` +
                  (this.mode === "edit" ? " · 编辑" : ""),
            cls: "modal-title"
        });

        const content = (this.diary.content || "").trim();

        if (this.mode === "view") {
            this.renderViewMode(content, date);
        } else {
            this.renderEditMode(content, date);
        }
    }

    renderViewMode(content, date) {
        const display = this.contentEl.createDiv({ cls: "diary-view-content" });

        // 按 [HH:mm] 时间戳分段
        const parts = content.split(/\n\n(?=\[\d{2}:\d{2}\])/);
        let hasAny = false;
        parts.forEach(part => {
            const trimmedPart = part.trim();
            if (!trimmedPart) return;
            hasAny = true;
            const match = trimmedPart.match(/^\[(\d{2}:\d{2})\]\s*([\s\S]*)$/);
            const block = display.createDiv({ cls: "diary-view-chunk" });
            if (match) {
                block.createEl("div", { text: `🕐 ${match[1]}`, cls: "diary-view-time" });
                block.createEl("div", { text: match[2], cls: "diary-view-text" });
            } else {
                block.createEl("div", { text: trimmedPart, cls: "diary-view-text" });
            }
        });
        if (!hasAny) {
            display.createDiv({ text: "（这一天没有内容）", cls: "diary-view-empty" });
        }

        const stats = this.contentEl.createDiv({ cls: "diary-view-stats" });
        stats.createEl("span", { text: `共 ${content.length} 字`, cls: "stat" });
        if (this.diary.updated) {
            stats.createEl("span", {
                text: `最后更新：${moment(this.diary.updated).format("HH:mm")}`,
                cls: "stat"
            });
        }

        const btnRow = this.contentEl.createDiv({ cls: "modal-btns" });
        btnRow.createEl("button", { text: "关闭", cls: "modal-btn cancel" })
            .addEventListener("click", () => this.close());
        if (this.onSave) {
            btnRow.createEl("button", { text: "编辑", cls: "modal-btn" })
                .addEventListener("click", () => {
                    this.mode = "edit";
                    this.renderBody();
                });
        }
        if (this.onOpenInVault) {
            btnRow.createEl("button", { text: "在 Obsidian 中打开", cls: "modal-btn primary" })
                .addEventListener("click", () => {
                    this.onOpenInVault();
                    this.close();
                });
        }
        if (this.onDelete) {
            btnRow.createEl("button", { text: "删除", cls: "modal-btn danger" })
                .addEventListener("click", () => {
                    new ConfirmDeleteModal(this.app, `确定删除 ${date.format("YYYY-MM-DD")} 的日记？`, () => {
                        this.onDelete();
                        this.close();
                    }).open();
                });
        }
    }

    renderEditMode(content, date) {
        this.contentEl.createDiv({
            text: "可以直接编辑全文（保留 [HH:mm] 时间戳能继续按时间段展示）",
            cls: "diary-edit-hint"
        });

        const textarea = document.createElement("textarea");
        textarea.className = "diary-edit-textarea";
        textarea.value = content;
        textarea.rows = 14;
        this.contentEl.appendChild(textarea);
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(textarea.value.length, textarea.value.length);
        }, 30);

        const stats = this.contentEl.createDiv({ cls: "diary-view-stats" });
        const charStat = stats.createEl("span", { text: `共 ${content.length} 字`, cls: "stat" });
        textarea.addEventListener("input", () => {
            charStat.textContent = `共 ${textarea.value.length} 字`;
        });

        const btnRow = this.contentEl.createDiv({ cls: "modal-btns" });
        btnRow.createEl("button", { text: "取消", cls: "modal-btn cancel" })
            .addEventListener("click", () => {
                this.mode = "view";
                this.renderBody();
            });
        btnRow.createEl("button", { text: "保存修改", cls: "modal-btn primary" })
            .addEventListener("click", async () => {
                const newContent = textarea.value.trim();
                await this.onSave(newContent);
                // 用更新后的数据回到查看模式
                this.diary.content = newContent;
                this.diary.updated = moment().toISOString();
                this.mode = "view";
                this.renderBody();
            });
    }
}

// ===== 心情详情回看弹窗（只读，点编辑才进入修改）=====
class MoodViewModal extends Modal {
    constructor(app, mood, options = {}) {
        super(app);
        this.mood = mood;
        this.onEdit = options.onEdit;
        this.onDelete = options.onDelete;
    }
    onOpen() {
        this.contentEl.addClass("fd-modal");
        this.contentEl.addClass("mood-view");

        const m = this.mood;
        const emojis = (m.emojis && m.emojis.length > 0) ? m.emojis : (m.emoji ? [m.emoji] : []);
        const date = moment(m.date);

        this.contentEl.createDiv({
            text: date.format("YYYY 年 MM 月 DD 日 HH:mm"),
            cls: "modal-title"
        });

        // 大 emoji 展示
        const emojiRow = this.contentEl.createDiv({ cls: "mood-view-emojis" });
        emojis.forEach(e => emojiRow.createSpan({ text: e }));

        // emoji 中文标签
        const labels = emojis
            .map(e => (MOOD_OPTIONS.find(o => o.emoji === e) || {}).label)
            .filter(Boolean);
        if (labels.length > 0) {
            this.contentEl.createDiv({ text: labels.join(" · "), cls: "mood-view-labels" });
        }

        // 备注
        if (m.note && m.note.trim()) {
            this.contentEl.createDiv({ text: "感受", cls: "field-label" });
            this.contentEl.createDiv({ text: m.note, cls: "mood-view-note-text" });
        }

        // 涂鸦完整呈现
        if (m.sketchPath) {
            this.contentEl.createDiv({ text: "涂鸦", cls: "field-label" });
            const img = this.contentEl.createEl("img", {
                cls: "mood-view-sketch",
                attr: { title: "点击在 Obsidian 中打开原图" }
            });
            try {
                img.src = this.app.vault.adapter.getResourcePath(m.sketchPath);
            } catch (_) {
                img.style.display = "none";
            }
            img.addEventListener("click", () => {
                const file = this.app.vault.getFileByPath(m.sketchPath);
                if (file) {
                    this.app.workspace.getLeaf(false).openFile(file);
                    this.close();
                }
            });
        }

        const btnRow = this.contentEl.createDiv({ cls: "modal-btns" });
        btnRow.createEl("button", { text: "关闭", cls: "modal-btn cancel" })
            .addEventListener("click", () => this.close());
        if (this.onEdit) {
            btnRow.createEl("button", { text: "编辑", cls: "modal-btn primary" })
                .addEventListener("click", () => {
                    this.onEdit();
                    this.close();
                });
        }
        if (this.onDelete) {
            btnRow.createEl("button", { text: "删除", cls: "modal-btn danger" })
                .addEventListener("click", () => {
                    new ConfirmDeleteModal(this.app, "确定删除这条心情？", () => {
                        this.onDelete();
                        this.close();
                    }).open();
                });
        }
    }
}

// ===== 涂鸦 + 心情 大图弹窗 =====
class SketchLightboxModal extends Modal {
    constructor(app, mood, options = {}) {
        super(app);
        this.mood = mood;
        this.onOpenFile = options.onOpenFile;
    }
    onOpen() {
        this.contentEl.addClass("fd-modal");
        this.contentEl.addClass("sketch-lightbox");
        const m = this.mood;
        const emojis = (m.emojis && m.emojis.length > 0) ? m.emojis : (m.emoji ? [m.emoji] : []);
        const date = moment(m.date);

        this.contentEl.createDiv({
            text: `${date.format("YYYY-MM-DD HH:mm")}`,
            cls: "modal-title"
        });

        const img = this.contentEl.createEl("img", { cls: "lightbox-img" });
        try {
            img.src = this.app.vault.adapter.getResourcePath(m.sketchPath);
        } catch (_) {
            img.style.display = "none";
        }

        const meta = this.contentEl.createDiv({ cls: "lightbox-meta" });
        if (emojis.length > 0) {
            meta.createSpan({ text: emojis.join(" "), cls: "lightbox-emojis" });
        }
        if (m.note) {
            meta.createSpan({ text: m.note });
        }

        const btnRow = this.contentEl.createDiv({ cls: "modal-btns" });
        btnRow.createEl("button", { text: "关闭", cls: "modal-btn cancel" })
            .addEventListener("click", () => this.close());
        if (this.onOpenFile) {
            btnRow.createEl("button", { text: "在 Obsidian 中打开", cls: "modal-btn primary" })
                .addEventListener("click", () => {
                    this.onOpenFile();
                    this.close();
                });
        }
    }
}

// ===== 项目/论文详情弹窗 =====
class ProjectEditModal extends Modal {
    constructor(app, project, onSave) {
        super(app);
        this.project = project;
        this.onSave = onSave;
    }
    onOpen() {
        this.contentEl.addClass("fd-modal");
        this.contentEl.createDiv({ text: this.project.id ? "编辑进度" : "新建项目 / 论文", cls: "modal-title" });

        this.contentEl.createEl("div", { text: "名称", cls: "field-label" });
        const titleInput = this.contentEl.createEl("input", {
            type: "text", cls: "tag-input", attr: { placeholder: "项目或论文名称" }
        });
        titleInput.value = this.project.title || "";

        // 类型
        this.contentEl.createEl("div", { text: "类型", cls: "field-label" });
        const typeRow = this.contentEl.createDiv({ cls: "priority-row" });
        let selectedType = this.project.type || "project";
        const typeOpts = [
            { value: "project", label: "🎯 项目" },
            { value: "paper", label: "📄 论文" }
        ];
        const typeBtns = typeOpts.map(t => {
            const b = typeRow.createEl("button", {
                cls: "priority-chip" + (t.value === selectedType ? " active" : ""),
                attr: { type: "button" }
            });
            b.createEl("span", { text: t.label });
            b.addEventListener("click", () => {
                selectedType = t.value;
                typeBtns.forEach(x => x.classList.remove("active"));
                b.classList.add("active");
            });
            return b;
        });

        // 状态
        this.contentEl.createEl("div", { text: "状态", cls: "field-label" });
        const statusRow = this.contentEl.createDiv({ cls: "priority-row" });
        let selectedStatus = this.project.status || "进行中";
        const statusOpts = [
            { value: "未开始", color: "#b3a692" },
            { value: "进行中", color: "#87a96b" },
            { value: "暂停", color: "#c9a87c" },
            { value: "已完成", color: "#6b8e4e" }
        ];
        const statusBtns = statusOpts.map(s => {
            const b = statusRow.createEl("button", {
                cls: "priority-chip" + (s.value === selectedStatus ? " active" : ""),
                attr: { type: "button" }
            });
            b.createEl("span", { cls: "priority-dot", attr: { style: `background:${s.color}` } });
            b.createEl("span", { text: s.value });
            b.addEventListener("click", () => {
                selectedStatus = s.value;
                statusBtns.forEach(x => x.classList.remove("active"));
                b.classList.add("active");
            });
            return b;
        });

        // 进度
        this.contentEl.createEl("div", { text: "进度", cls: "field-label" });
        const progressRow = this.contentEl.createDiv({ cls: "progress-row" });
        const slider = progressRow.createEl("input", {
            type: "range", cls: "progress-slider",
            attr: { min: "0", max: "100", step: "5" }
        });
        slider.value = String(this.project.progress || 0);
        const progressValue = progressRow.createEl("span", { text: `${slider.value}%`, cls: "progress-value" });
        slider.addEventListener("input", () => { progressValue.textContent = `${slider.value}%`; });

        // 截止日期
        this.contentEl.createEl("div", { text: "截止日期", cls: "field-label" });
        const dueRow = this.contentEl.createDiv({ cls: "due-row" });
        const dueInput = dueRow.createEl("input", { type: "date", cls: "due-input" });
        if (this.project.deadline) dueInput.value = moment(this.project.deadline).format("YYYY-MM-DD");
        const clearBtn = dueRow.createEl("button", { text: "清除", cls: "mini-btn", attr: { type: "button" } });
        clearBtn.addEventListener("click", () => { dueInput.value = ""; });
        const quickRow = dueRow.createDiv({ cls: "quick-due" });
        [
            { label: "一周", days: 7 },
            { label: "两周", days: 14 },
            { label: "一月", days: 30 },
            { label: "三月", days: 90 }
        ].forEach(q => {
            const b = quickRow.createEl("button", { text: q.label, cls: "mini-btn", attr: { type: "button" } });
            b.addEventListener("click", () => {
                dueInput.value = moment().add(q.days, "day").format("YYYY-MM-DD");
            });
        });

        // 进度笔记
        this.contentEl.createEl("div", { text: "进度笔记 / 阶段记录", cls: "field-label" });
        const noteInput = document.createElement("textarea");
        noteInput.className = "mood-note-input";
        noteInput.rows = 4;
        noteInput.placeholder = "记录关键节点、当前卡点、下一步计划…\n例如：\n2026-05-15 完成文献综述初稿\n卡点：方法论部分需要老师确认";
        noteInput.value = this.project.note || "";
        this.contentEl.appendChild(noteInput);

        const btnRow = this.contentEl.createDiv({ cls: "modal-btns" });
        btnRow.createEl("button", { text: "取消", cls: "modal-btn cancel" })
            .addEventListener("click", () => this.close());
        btnRow.createEl("button", { text: "保存", cls: "modal-btn primary" })
            .addEventListener("click", () => {
                const t = titleInput.value.trim();
                if (!t) { new Notice("名称不能为空"); return; }
                this.onSave({
                    title: t,
                    type: selectedType,
                    status: selectedStatus,
                    progress: parseInt(slider.value, 10) || 0,
                    deadline: dueInput.value || null,
                    note: noteInput.value.trim()
                });
                this.close();
            });

        setTimeout(() => titleInput.focus(), 30);
    }
}

// ===== 设置面板 =====
class MoodBoardSettingsTab extends PluginSettingTab {
    constructor(app, plugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display() {
        const { containerEl } = this;
        containerEl.empty();
        containerEl.createEl("h2", { text: "Obsidian Mood Board · 设置" });

        // 主题预设
        new Setting(containerEl).setName("外观主题").setHeading();
        new Setting(containerEl)
            .setName("主题")
            .setDesc("整体配色风格")
            .addDropdown(dd => {
                Object.entries(THEMES).forEach(([key, t]) => {
                    dd.addOption(key, `${t.label} · ${t.desc}`);
                });
                dd.setValue(this.plugin.settings.theme || "moss");
                dd.onChange(value => {
                    this.plugin.settings.theme = value;
                    this.plugin.saveSettings();
                    this.plugin.refreshView();
                });
            });

        const moduleLabels = {
            todo: "待办事项",
            projects: "论文与项目",
            books: "书籍追踪",
            mood: "心情记录",
            diary: "小日记",
            habits: "习惯追踪",
            recent: "最近编辑"
        };
        new Setting(containerEl).setName("显示模块").setHeading();
        for (const key of Object.keys(moduleLabels)) {
            new Setting(containerEl)
                .setName(moduleLabels[key])
                .addToggle(toggle => toggle
                    .setValue(this.plugin.settings.modules[key] !== false)
                    .onChange(value => {
                        this.plugin.settings.modules[key] = value;
                        this.plugin.saveSettings();
                        this.plugin.refreshView();
                    }));
        }

        // Vault 持久化文件夹
        new Setting(containerEl).setName("Vault 持久化").setHeading();
        containerEl.createEl("div", {
            text: "待办、项目、书籍、日记会同步写入 vault 对应文件夹（每条一个 .md 文件，带 frontmatter）。即使插件数据丢失，下次启动也会从 vault 自动恢复 🌿",
            attr: { style: "font-size: 12px; color: var(--text-muted); margin: -8px 0 12px; line-height: 1.6;" }
        });
        new Setting(containerEl)
            .setName("待办文件夹")
            .addText(text => text
                .setPlaceholder("待办")
                .setValue(this.plugin.settings.todoFolder || "待办")
                .onChange(value => {
                    this.plugin.settings.todoFolder = value.trim() || "待办";
                    this.plugin.saveSettings();
                }));
        new Setting(containerEl)
            .setName("项目文件夹")
            .addText(text => text
                .setPlaceholder("项目")
                .setValue(this.plugin.settings.projectFolder || "项目")
                .onChange(value => {
                    this.plugin.settings.projectFolder = value.trim() || "项目";
                    this.plugin.saveSettings();
                }));
        new Setting(containerEl)
            .setName("书籍文件夹")
            .addText(text => text
                .setPlaceholder("书籍")
                .setValue(this.plugin.settings.bookFolder || "书籍")
                .onChange(value => {
                    this.plugin.settings.bookFolder = value.trim() || "书籍";
                    this.plugin.saveSettings();
                }));
        new Setting(containerEl)
            .setName("心情文件夹")
            .setDesc("每条心情写入一个 .md，包含 emoji、备注、关联涂鸦")
            .addText(text => text
                .setPlaceholder("心情")
                .setValue(this.plugin.settings.moodFolder || "心情")
                .onChange(value => {
                    this.plugin.settings.moodFolder = value.trim() || "心情";
                    this.plugin.saveSettings();
                }));
        new Setting(containerEl)
            .setName("日记文件夹")
            .setDesc("写在「今日小记」里的内容会自动同步到此文件夹")
            .addText(text => text
                .setPlaceholder("日记")
                .setValue(this.plugin.settings.diaryFolder || "日记")
                .onChange(value => {
                    this.plugin.settings.diaryFolder = value.trim() || "日记";
                    this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName("立即从 vault 恢复数据")
            .setDesc("扫描以上文件夹，把任何不在插件数据中的条目导回")
            .addButton(btn => btn
                .setButtonText("立即扫描")
                .onClick(async () => {
                    await this.plugin.importMissingFromVault();
                    new Notice("扫描完成");
                }));

        // 最近编辑数量
        new Setting(containerEl)
            .setName("最近编辑显示数量")
            .setDesc("左栏「最近编辑」展示多少篇文档")
            .addSlider(s => s
                .setLimits(3, 20, 1)
                .setValue(this.plugin.settings.recentDocCount || 8)
                .setDynamicTooltip()
                .onChange(value => {
                    this.plugin.settings.recentDocCount = value;
                    this.plugin.saveSettings();
                    this.plugin.refreshView();
                }));

        new Setting(containerEl).setName("强调色").setHeading();
        const colorRow = containerEl.createDiv({ cls: "color-picker-row" });
        const visibleColors = ["moss", "sage", "terracotta", "cream", "dusk"];
        visibleColors.forEach(name => {
            const colors = ACCENT_COLORS[name];
            const btn = colorRow.createEl("button", {
                cls: "color-btn" + (this.plugin.settings.accentColor === name ? " active" : ""),
                attr: { style: `background: ${colors.primary}`, title: colors.label }
            });
            btn.addEventListener("click", () => {
                this.plugin.settings.accentColor = name;
                this.plugin.saveSettings();
                this.plugin.refreshView();
                this.display();
            });
        });

        new Setting(containerEl).setName("习惯列表").setHeading();
        this.plugin.settings.habits.forEach((habit, idx) => {
            new Setting(containerEl)
                .setName(habit.name)
                .addButton(btn => btn
                    .setIcon("trash")
                    .setTooltip("删除")
                    .onClick(() => {
                        this.plugin.settings.habits.splice(idx, 1);
                        this.plugin.saveSettings();
                        this.display();
                    }));
        });
        new Setting(containerEl)
            .setName("添加新习惯")
            .addText(text => text
                .setPlaceholder("习惯名称…")
                .inputEl.addEventListener("keydown", (e) => {
                    if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
                        e.preventDefault();
                        const name = e.target.value.trim();
                        if (name) {
                            this.plugin.settings.habits.push({
                                id: Date.now(), name, icon: "check-circle"
                            });
                            this.plugin.saveSettings();
                            this.display();
                        }
                    }
                }));

        new Setting(containerEl).setName("激励语录").setHeading();
        this.plugin.settings.quotes.forEach((quote, idx) => {
            new Setting(containerEl)
                .setName(quote)
                .addButton(btn => btn.setIcon("trash").setTooltip("删除")
                    .onClick(() => {
                        this.plugin.settings.quotes.splice(idx, 1);
                        this.plugin.saveSettings();
                        this.display();
                    }));
        });
        new Setting(containerEl)
            .setName("添加新语录")
            .addText(text => text.setPlaceholder("输入语录…")
                .inputEl.addEventListener("keydown", (e) => {
                    if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
                        e.preventDefault();
                        const quote = e.target.value.trim();
                        if (quote) {
                            this.plugin.settings.quotes.push(quote);
                            this.plugin.saveSettings();
                            this.display();
                        }
                    }
                }));

        new Setting(containerEl).setName("数据管理").setHeading();
        new Setting(containerEl)
            .setName("导出数据").setDesc("下载 JSON 格式的备份")
            .addButton(btn => btn.setIcon("download").setTooltip("导出")
                .onClick(() => this.plugin.exportData()));
        new Setting(containerEl)
            .setName("导入数据").setDesc("从 JSON 备份恢复")
            .addButton(btn => btn.setIcon("upload").setTooltip("导入")
                .onClick(() => {
                    const input = document.createElement("input");
                    input.type = "file";
                    input.accept = ".json";
                    input.onchange = (e) => {
                        const file = e.target.files[0];
                        if (file) {
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                                try {
                                    const data = JSON.parse(ev.target.result);
                                    this.plugin.importData(data);
                                    new Notice("数据导入成功");
                                } catch {
                                    new Notice("导入失败，文件格式错误");
                                }
                            };
                            reader.readAsText(file);
                        }
                    };
                    input.click();
                }));
    }
}

// ===== 主视图 =====
class MoodBoardView extends ItemView {
    constructor(leaf, plugin) {
        super(leaf);
        this.plugin = plugin;
        this.saveTimer = null;
    }

    getViewType() { return VIEW_TYPE; }
    getDisplayText() { return "Obsidian Mood Board"; }
    getIcon() { return "layout-dashboard"; }

    async onOpen() {
        this.contentEl.empty();
        this.render();
    }

    refresh() {
        this.render();
    }

    // ========== 局部刷新：只重画指定卡片 + 概览条，避免整页闪烁 ==========
    // 关键点：1) 用 replaceChild 做原子替换，浏览器只 paint 一次
    //         2) render 不带 .first-load 类，所以新卡片不会再走入场动画
    refreshCard(cardClassName, renderMethodName) {
        const oldCard = this.contentEl.querySelector(`.dashboard-card.${cardClassName}`);
        if (!oldCard || typeof this[renderMethodName] !== "function") {
            this.render();
            return;
        }
        // 保留筛选按钮的激活状态（用文本匹配最稳）
        const activeFilterText = oldCard.querySelector(".filter-btn.active")?.textContent;

        // 先在离屏 div 里渲染好新卡片
        const temp = document.createElement("div");
        this[renderMethodName](temp);
        const newCard = temp.firstElementChild;
        if (!newCard) return;

        // 原子替换：父节点只会 commit 一次，不会出现"旧卡消失→新卡插入"的中间帧
        oldCard.parentNode.replaceChild(newCard, oldCard);

        // 恢复筛选激活态
        if (activeFilterText && activeFilterText !== "全部") {
            const newBtn = Array.from(newCard.querySelectorAll(".filter-btn"))
                .find(b => b.textContent === activeFilterText);
            if (newBtn) newBtn.click();
        }

        // 概览条里的统计数字也要同步更新
        this.refreshOverviewBar();
    }

    refreshOverviewBar() {
        const oldBar = this.contentEl.querySelector(".overview-bar");
        if (!oldBar) return;
        const temp = document.createElement("div");
        this.renderOverviewBar(temp);
        const newBar = temp.firstElementChild;
        if (newBar) {
            oldBar.parentNode.replaceChild(newBar, oldBar);
        }
    }

    // 各类操作的精确刷新入口
    refreshTodo()     { this.refreshCard("todo-card",     "renderTodoSection"); }
    refreshProjects() { this.refreshCard("projects-card", "renderProjectsSection"); }
    refreshBooks()    { this.refreshCard("books-card",    "renderBooksSection"); }
    refreshMood()     { this.refreshCard("mood-card",     "renderMoodSection"); }
    refreshDiary()    { this.refreshCard("diary-card",    "renderDiarySection"); }
    refreshHabits()   { this.refreshCard("habits-card",   "renderHabitsSection"); }
    refreshRecent()   { this.refreshCard("recent-card",   "renderRecentSection"); }

    render() {
        this.contentEl.empty();
        this.contentEl.classList.add("obsidian-mood-board");
        // 应用主题
        this.contentEl.setAttribute("data-theme", this.plugin.settings.theme || "moss");

        // 整页 render 时打入场动画；refreshCard 时不走这里，所以不会闪
        this.contentEl.classList.add("first-load");
        clearTimeout(this._firstLoadTimer);
        this._firstLoadTimer = setTimeout(() => {
            this.contentEl.classList.remove("first-load");
        }, 700);

        // 顶部问候
        this.renderGreeting();

        // 概览条
        this.renderOverviewBar();

        // 主体 3:7 布局
        const main = this.contentEl.createDiv({ cls: "dashboard-main" });
        const leftCol = main.createDiv({ cls: "dashboard-col left" });
        const rightCol = main.createDiv({ cls: "dashboard-col right" });

        // 左侧（窄列，30%）：最近编辑 + 习惯小径 + 心情笔记
        if (this.plugin.settings.modules.recent !== false) this.renderRecentSection(leftCol);
        if (this.plugin.settings.modules.habits) this.renderHabitsSection(leftCol);
        if (this.plugin.settings.modules.mood) this.renderMoodSection(leftCol);

        // 右侧（宽列，70%）：今日待办 + 论文与项目 + 书页时光 + 今日小记
        if (this.plugin.settings.modules.todo) this.renderTodoSection(rightCol);
        if (this.plugin.settings.modules.projects) this.renderProjectsSection(rightCol);
        if (this.plugin.settings.modules.books) this.renderBooksSection(rightCol);
        if (this.plugin.settings.modules.diary) this.renderDiarySection(rightCol);
    }

    // ===== 最近编辑 =====
    renderRecentSection(container) {
        const section = container.createDiv({ cls: "dashboard-card recent-card" });

        const titleRow = section.createDiv({ cls: "card-header" });
        const title = titleRow.createDiv({ cls: "card-title" });
        setIcon(title.createEl("span", { cls: "card-icon" }), "history");
        title.createEl("span", { text: "最近编辑" });

        const limit = this.plugin.settings.recentDocCount || 8;
        const files = this.app.vault.getMarkdownFiles()
            .filter(f => !f.path.startsWith("."))
            .sort((a, b) => b.stat.mtime - a.stat.mtime)
            .slice(0, limit);

        titleRow.createEl("span", { text: `${files.length} 篇文档`, cls: "card-subtitle" });

        if (files.length === 0) {
            this.wrapCardBody(section);
            this.addCollapseToggle(section, "recent");
            return;
        }

        const list = section.createDiv({ cls: "recent-list" });
        files.forEach(f => {
            const item = list.createDiv({ cls: "recent-item", attr: { title: f.path } });
            item.createEl("span", { text: f.basename, cls: "recent-name" });
            item.createEl("span", { text: this.formatRelativeTime(f.stat.mtime), cls: "recent-time" });
            item.addEventListener("click", async () => {
                await this.app.workspace.getLeaf(false).openFile(f);
            });
        });

        this.wrapCardBody(section);
        this.addCollapseToggle(section, "recent");
    }

    formatRelativeTime(timestamp) {
        const diff = Date.now() - timestamp;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        if (days > 30) return moment(timestamp).format("MM/DD");
        if (days > 0) return `${days} 天前`;
        if (hours > 0) return `${hours} 小时前`;
        if (minutes > 0) return `${minutes} 分钟前`;
        return "刚刚";
    }

    getAccentColor() {
        return ACCENT_COLORS[this.plugin.settings.accentColor]?.primary || "#87a96b";
    }

    // 把 .card-header 之后的所有兄弟节点收进 .card-body，便于让卡片体内独立滚动
    wrapCardBody(section) {
        const header = section.querySelector(":scope > .card-header");
        if (!header) return;
        if (section.querySelector(":scope > .card-body")) return;
        const body = document.createElement("div");
        body.className = "card-body";
        let next = header.nextSibling;
        while (next) {
            const after = next.nextSibling;
            body.appendChild(next);
            next = after;
        }
        section.appendChild(body);
    }

    // 折叠/展开切换：在卡片右上角添加 chevron 按钮
    addCollapseToggle(section, cardKey) {
        const titleRow = section.find(".card-header");
        if (!titleRow) return;

        if (!this.plugin.settings.collapsed) this.plugin.settings.collapsed = {};
        const isCollapsed = !!this.plugin.settings.collapsed[cardKey];
        if (isCollapsed) section.classList.add("is-collapsed");

        const chevron = titleRow.createEl("button", {
            cls: "icon-btn collapse-toggle",
            attr: { title: "折叠 / 展开", type: "button" }
        });
        setIcon(chevron, "chevron-up");

        const apply = () => {
            section.classList.toggle("is-collapsed");
            const nowCollapsed = section.classList.contains("is-collapsed");
            this.plugin.settings.collapsed[cardKey] = nowCollapsed;
            this.plugin.saveSettings();
        };
        chevron.addEventListener("click", (e) => {
            e.stopPropagation();
            apply();
        });
    }

    // ===== 顶部问候 =====
    renderGreeting() {
        const header = this.contentEl.createDiv({ cls: "dashboard-header" });

        const left = header.createDiv({ cls: "header-left" });
        const today = moment();
        const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
        const dateText = `${today.format("YYYY 年 MM 月 DD 日")} · ${weekdays[today.day()]}`;
        left.createEl("span", { text: dateText, cls: "header-date" });

        const hour = today.hour();
        let greeting = "夜深了，早些休息";
        if (hour >= 5 && hour < 9) greeting = "清晨好，新的一天";
        else if (hour >= 9 && hour < 12) greeting = "上午好呀";
        else if (hour >= 12 && hour < 14) greeting = "午安，吃饭了吗";
        else if (hour >= 14 && hour < 18) greeting = "下午好，慢慢来";
        else if (hour >= 18 && hour < 22) greeting = "晚上好，辛苦啦";
        else if (hour >= 22) greeting = "夜深了，早些休息";
        else greeting = "凌晨好，注意身体";
        left.createEl("span", { text: greeting, cls: "header-greeting" });

        const right = header.createDiv({ cls: "header-right" });
        const quotes = this.plugin.settings.quotes;
        if (quotes.length > 0) {
            const quote = quotes[Math.floor(Math.random() * quotes.length)];
            right.createDiv({ text: quote, cls: "header-quote" });
        }

        const settingsBtn = right.createEl("button", { cls: "icon-btn header-setting", attr: { title: "设置" } });
        setIcon(settingsBtn, "settings");
        settingsBtn.addEventListener("click", () => {
            this.app.setting.open();
            this.app.setting.openTabById("obsidian-mood-board");
        });
    }

    // ===== 概览条 =====
    renderOverviewBar(container) {
        const target = container || this.contentEl;
        const bar = target.createDiv({ cls: "overview-bar" });

        const todos = this.plugin.todos || [];
        const todayTotal = todos.filter(t => !t.completed).length;
        const completed = todos.filter(t => t.completed).length;

        const moods = this.plugin.moods || [];
        const thisWeek = moods.filter(m => moment(m.date).isAfter(moment().subtract(7, "days"))).length;

        const books = this.plugin.books || [];
        const reading = books.filter(b => b.status === "reading").length;

        const diaries = this.plugin.diaries || [];
        let streak = 0;
        let d = moment();
        while (diaries.some(di => di.date === d.format("YYYY-MM-DD") && di.content && di.content.trim())) {
            streak++;
            d.subtract(1, "day");
        }

        const projects = this.plugin.projects || [];
        const activeProjects = projects.filter(p => p.status === "进行中").length;

        const items = [
            { icon: "clipboard-check", label: "待办", value: todayTotal, sub: `已完成 ${completed}` },
            { icon: "target", label: "项目", value: activeProjects, sub: "项进行中" },
            { icon: "heart", label: "心情", value: thisWeek, sub: "本周记录" },
            { icon: "book-open", label: "在读", value: reading, sub: "本书" },
            { icon: "flame", label: "连写", value: streak, sub: "天日记" }
        ];

        items.forEach(item => {
            const el = bar.createDiv({ cls: "overview-item" });
            const iconWrap = el.createEl("span", { cls: "overview-icon" });
            setIcon(iconWrap, item.icon);
            const txt = el.createDiv({ cls: "overview-text" });
            const top = txt.createDiv({ cls: "overview-top" });
            top.createSpan({ text: String(item.value), cls: "overview-value" });
            top.createSpan({ text: item.label, cls: "overview-label" });
            txt.createDiv({ text: item.sub, cls: "overview-sub" });
        });
    }

    // ===== 论文与项目 =====
    renderProjectsSection(container) {
        const section = container.createDiv({ cls: "dashboard-card projects-card" });

        const titleRow = section.createDiv({ cls: "card-header" });
        const title = titleRow.createDiv({ cls: "card-title" });
        setIcon(title.createEl("span", { cls: "card-icon" }), "target");
        title.createEl("span", { text: "论文与项目" });

        const projects = this.plugin.projects || [];
        const active = projects.filter(p => p.status === "进行中").length;
        titleRow.createEl("span", { text: `${active} 项进行中 · 共 ${projects.length} 项`, cls: "card-subtitle" });

        // 添加区
        const addRow = section.createDiv({ cls: "project-add-row" });
        const titleInput = addRow.createEl("input", {
            type: "text",
            placeholder: "项目或论文名称…",
            cls: "project-input"
        });
        const typeSelect = addRow.createEl("select", { cls: "project-type-select" });
        typeSelect.createEl("option", { value: "project", text: "🎯 项目" });
        typeSelect.createEl("option", { value: "paper", text: "📄 论文" });

        const addBtn = addRow.createEl("button", { cls: "add-btn", attr: { type: "button" } });
        setIcon(addBtn, "plus");
        addBtn.createEl("span", { text: "添加" });

        const submitProject = async () => {
            const t = titleInput.value.trim();
            if (!t) {
                titleInput.classList.add("shake");
                setTimeout(() => titleInput.classList.remove("shake"), 400);
                titleInput.focus();
                return;
            }
            await this.plugin.addProject({ title: t, type: typeSelect.value });
            titleInput.value = "";
            this.refreshProjects();
        };
        addBtn.addEventListener("click", submitProject);
        titleInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
                e.preventDefault();
                submitProject();
            }
        });

        // 筛选
        const filterRow = section.createDiv({ cls: "filter-row small" });
        ["全部", "进行中", "暂停", "已完成", "项目", "论文"].forEach(f => {
            const btn = filterRow.createEl("button", { text: f, cls: "filter-btn", attr: { type: "button" } });
            btn.addEventListener("click", () => {
                filterRow.findAll(".filter-btn").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                this.renderProjectsByFilter(section, f);
            });
        });
        filterRow.querySelector(".filter-btn").classList.add("active");

        this.renderProjectsByFilter(section, "全部");
        this.wrapCardBody(section);
        this.addCollapseToggle(section, "projects");
    }

    renderProjectsByFilter(section, filter) {
        const container = section.find(".card-body") || section;
        let list = container.find(".project-list");
        if (list) list.remove();

        list = container.createDiv({ cls: "project-list" });
        const projects = this.plugin.projects || [];

        let filtered = projects;
        if (filter === "进行中") filtered = projects.filter(p => p.status === "进行中");
        else if (filter === "暂停") filtered = projects.filter(p => p.status === "暂停");
        else if (filter === "已完成") filtered = projects.filter(p => p.status === "已完成");
        else if (filter === "项目") filtered = projects.filter(p => p.type === "project");
        else if (filter === "论文") filtered = projects.filter(p => p.type === "paper");

        if (filtered.length === 0) return;

        const statusOrder = { "进行中": 0, "暂停": 1, "未开始": 2, "已完成": 3 };
        filtered = [...filtered].sort((a, b) => {
            const sa = statusOrder[a.status] ?? 4;
            const sb = statusOrder[b.status] ?? 4;
            if (sa !== sb) return sa - sb;
            if (a.deadline && b.deadline) return a.deadline.localeCompare(b.deadline);
            if (a.deadline) return -1;
            if (b.deadline) return 1;
            return b.id - a.id;
        });

        filtered.forEach(project => {
            const overdue = project.deadline &&
                moment(project.deadline).isBefore(moment(), "day") &&
                project.status !== "已完成";

            const item = list.createDiv({
                cls: "project-item project-type-" + project.type +
                    " project-status-" + project.status +
                    (overdue ? " overdue" : "")
            });

            // 主信息行
            const mainRow = item.createDiv({ cls: "project-main" });

            // 类型徽章
            mainRow.createEl("span", {
                text: project.type === "paper" ? "📄" : "🎯",
                cls: "project-type-icon",
                attr: { title: project.type === "paper" ? "论文" : "项目" }
            });

            const info = mainRow.createDiv({ cls: "project-info" });
            const titleEl = info.createEl("span", {
                text: project.title,
                cls: "project-title",
                attr: { title: "点击编辑" }
            });
            titleEl.addEventListener("click", () => {
                new ProjectEditModal(this.app, project, async (data) => {
                    await this.plugin.updateProject(project.id, data);
                    this.refreshProjects();
                }).open();
            });

            // 元信息
            const meta = info.createDiv({ cls: "project-meta" });
            meta.createEl("span", {
                text: project.status,
                cls: "project-status-chip status-" + project.status
            });
            if (project.deadline) {
                const dl = moment(project.deadline);
                const diff = dl.startOf("day").diff(moment().startOf("day"), "days");
                let text = `📅 ${dl.format("MM/DD")}`;
                if (diff === 0 && project.status !== "已完成") text = "📅 今天截止";
                else if (diff < 0 && project.status !== "已完成") text = `⚠️ 逾期 ${Math.abs(diff)} 天`;
                else if (diff > 0 && diff <= 7 && project.status !== "已完成") text = `📅 ${diff} 天后`;
                meta.createEl("span", {
                    text,
                    cls: "project-deadline" + (overdue ? " overdue" : "")
                });
            }
            if (project.note) {
                const noteFlag = meta.createEl("span", { cls: "project-has-note", attr: { title: project.note } });
                setIcon(noteFlag.createEl("span"), "sticky-note");
                noteFlag.createSpan({ text: "笔记" });
            }

            // 操作
            const actions = mainRow.createDiv({ cls: "project-actions" });
            const editBtn = actions.createEl("button", { cls: "icon-btn small", attr: { title: "编辑", type: "button" } });
            setIcon(editBtn, "pencil");
            editBtn.addEventListener("click", () => {
                new ProjectEditModal(this.app, project, async (data) => {
                    await this.plugin.updateProject(project.id, data);
                    this.refreshProjects();
                }).open();
            });
            const delBtn = actions.createEl("button", { cls: "icon-btn small", attr: { title: "删除", type: "button" } });
            setIcon(delBtn, "trash-2");
            delBtn.addEventListener("click", () => {
                new ConfirmDeleteModal(this.app, `确定删除「${project.title}」？`, async () => {
                    await this.plugin.deleteProject(project.id);
                    this.refreshProjects();
                }).open();
            });

            // 进度条
            const progressRow = item.createDiv({ cls: "project-progress-row" });
            const progressBar = progressRow.createDiv({ cls: "project-progress-bar" });
            const fill = progressBar.createDiv({
                cls: "project-progress-fill status-" + project.status
            });
            fill.style.width = `${project.progress || 0}%`;
            progressRow.createEl("span", {
                text: `${project.progress || 0}%`,
                cls: "project-progress-text"
            });
        });
    }

    // ===== 待办事项 =====
    renderTodoSection(container) {
        const section = container.createDiv({ cls: "dashboard-card todo-card" });

        const titleRow = section.createDiv({ cls: "card-header" });
        const title = titleRow.createDiv({ cls: "card-title" });
        setIcon(title.createEl("span", { cls: "card-icon" }), "clipboard-check");
        title.createEl("span", { text: "今日待办" });

        const todos = this.plugin.todos || [];
        const pending = todos.filter(t => !t.completed).length;
        titleRow.createEl("span", { text: `${pending} 项待完成`, cls: "card-subtitle" });

        // 输入区
        const inputArea = section.createDiv({ cls: "todo-input-area" });
        const inputWrap = inputArea.createDiv({ cls: "input-wrap" });
        const input = inputWrap.createEl("input", {
            type: "text",
            placeholder: "添加一件想做的事，回车保存…",
            cls: "todo-input"
        });

        const prioritySelect = inputArea.createEl("select", { cls: "priority-select" });
        ["中", "高", "低"].forEach(p => prioritySelect.createEl("option", { value: p, text: p }));

        const dueInput = inputArea.createEl("input", {
            type: "date", cls: "todo-due-input", attr: { title: "可选：截止日期" }
        });

        const addTodoBtn = inputArea.createEl("button", { cls: "add-btn todo-add-btn", attr: { title: "添加", type: "button" } });
        setIcon(addTodoBtn, "plus");

        const submitTodo = async () => {
            const text = input.value.trim();
            if (!text) {
                input.classList.add("shake");
                setTimeout(() => input.classList.remove("shake"), 400);
                input.focus();
                return;
            }
            await this.plugin.addTodo({
                text,
                priority: prioritySelect.value,
                due: dueInput.value || null,
                tags: []
            });
            input.value = "";
            dueInput.value = "";
            this.refreshTodo();
        };

        input.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
                e.preventDefault();
                submitTodo();
            }
        });
        addTodoBtn.addEventListener("click", submitTodo);

        // 筛选
        const filterRow = section.createDiv({ cls: "filter-row" });
        const filters = ["全部", "进行中", "已完成", "今日", "过期"];
        filters.forEach(f => {
            const btn = filterRow.createEl("button", { text: f, cls: "filter-btn", attr: { type: "button" } });
            btn.addEventListener("click", () => {
                filterRow.findAll(".filter-btn").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                this.renderTodosByFilter(section, f);
            });
        });
        filterRow.querySelector(".filter-btn").classList.add("active");

        this.renderTodosByFilter(section, "全部");
        this.wrapCardBody(section);
        this.addCollapseToggle(section, "todo");
    }

    renderTodosByFilter(section, filter) {
        const container = section.find(".card-body") || section;
        let list = container.find(".todo-list");
        if (list) list.remove();

        list = container.createDiv({ cls: "todo-list" });
        const todos = this.plugin.todos || [];
        const now = moment();

        let filtered = todos;
        if (filter === "进行中") filtered = todos.filter(t => !t.completed);
        else if (filter === "已完成") filtered = todos.filter(t => t.completed);
        else if (filter === "今日") filtered = todos.filter(t => t.due && moment(t.due).isSame(now, "day"));
        else if (filter === "过期") filtered = todos.filter(t => t.due && moment(t.due).isBefore(now, "day") && !t.completed);

        if (filtered.length === 0) return;

        const order = { "高": 0, "中": 1, "低": 2 };
        filtered = [...filtered].sort((a, b) => {
            if (a.completed !== b.completed) return a.completed ? 1 : -1;
            return (order[a.priority] ?? 1) - (order[b.priority] ?? 1);
        });

        filtered.forEach(todo => {
            const overdue = todo.due && moment(todo.due).isBefore(now, "day") && !todo.completed;
            const item = list.createDiv({
                cls: "todo-item" + (todo.completed ? " completed" : "") + (overdue ? " overdue" : "")
            });

            const priorityColors = { "高": "#c87856", "中": "#c9a87c", "低": "#87a96b" };
            item.createEl("span", {
                cls: "priority-dot",
                attr: {
                    style: `background: ${priorityColors[todo.priority] || "#999"}`,
                    title: `优先级：${todo.priority}`
                }
            });

            const checkbox = item.createEl("input", { type: "checkbox" });
            checkbox.checked = todo.completed;
            checkbox.addEventListener("click", async (e) => {
                e.stopPropagation();
                await this.plugin.toggleTodo(todo.id);
                this.refreshTodo();
            });

            // 主体
            const main = item.createDiv({ cls: "todo-main" });
            const textEl = main.createEl("span", { text: todo.text, cls: "todo-text", attr: { title: "点击编辑" } });
            textEl.addEventListener("click", () => {
                new TodoEditModal(this.app, todo, async (data) => {
                    await this.plugin.updateTodo(todo.id, data);
                    this.refreshTodo();
                }).open();
            });

            // 元信息行
            const metaRow = main.createDiv({ cls: "todo-meta" });
            if (todo.due) {
                const dueDate = moment(todo.due);
                const diff = dueDate.startOf("day").diff(moment().startOf("day"), "days");
                let dueText = dueDate.format("MM/DD");
                if (diff === 0) dueText = "今天";
                else if (diff === 1) dueText = "明天";
                else if (diff === -1) dueText = "昨天";
                else if (diff < 0) dueText = `逾期 ${Math.abs(diff)} 天`;
                else if (diff <= 7) dueText = `${diff} 天后`;
                const dueChip = metaRow.createEl("span", {
                    text: dueText,
                    cls: "todo-due-chip" + (overdue ? " overdue" : "") + (diff === 0 ? " today" : "")
                });
                setIcon(dueChip.createEl("span", { cls: "chip-icon" }), "calendar");
            }
            if (todo.tags && todo.tags.length > 0) {
                todo.tags.forEach(tag => {
                    metaRow.createEl("span", { text: `# ${tag}`, cls: "todo-tag" });
                });
            }

            // 操作
            const actions = item.createDiv({ cls: "todo-actions" });
            const editBtn = actions.createEl("button", { cls: "icon-btn small", attr: { title: "编辑", type: "button" } });
            setIcon(editBtn, "pencil");
            editBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                new TodoEditModal(this.app, todo, async (data) => {
                    await this.plugin.updateTodo(todo.id, data);
                    this.refreshTodo();
                }).open();
            });
            const delBtn = actions.createEl("button", { cls: "icon-btn small", attr: { title: "删除", type: "button" } });
            setIcon(delBtn, "trash-2");
            delBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                new ConfirmDeleteModal(this.app, "确定删除这条待办？", async () => {
                    await this.plugin.deleteTodo(todo.id);
                    this.refreshTodo();
                }).open();
            });
        });
    }

    // ===== 习惯追踪 =====
    renderHabitsSection(container) {
        const section = container.createDiv({ cls: "dashboard-card habits-card" });

        const titleRow = section.createDiv({ cls: "card-header" });
        const title = titleRow.createDiv({ cls: "card-title" });
        setIcon(title.createEl("span", { cls: "card-icon" }), "sprout");
        title.createEl("span", { text: "习惯小径" });

        const habits = this.plugin.settings.habits || [];
        const habitRecords = this.plugin.habitRecords || {};
        titleRow.createEl("span", { text: `共 ${habits.length} 个习惯`, cls: "card-subtitle" });

        // 习惯列表
        const habitList = section.createDiv({ cls: "habit-list" });

        if (habits.length === 0) {
            // 空状态不展示文字，下方输入框已是引导
        } else {
            habits.forEach(habit => {
                const habitRow = habitList.createDiv({ cls: "habit-row" });
                const iconSpan = habitRow.createEl("span", { cls: "habit-icon" });
                setIcon(iconSpan, habit.icon || "check-circle");

                const nameWrap = habitRow.createDiv({ cls: "habit-name-wrap" });
                nameWrap.createEl("span", { text: habit.name, cls: "habit-name" });

                // 21天热图
                const heatmap = habitRow.createDiv({ cls: "habit-heatmap" });
                for (let i = 20; i >= 0; i--) {
                    const day = moment().subtract(i, "days");
                    const key = `${habit.id}_${day.format("YYYY-MM-DD")}`;
                    const done = habitRecords[key];
                    const dot = heatmap.createEl("span", {
                        cls: "heatmap-dot" + (done ? " done" : ""),
                        attr: { title: day.format("MM/DD") + (done ? " · 已打卡" : "") }
                    });
                    if (done) dot.style.background = this.getAccentColor();
                    dot.addEventListener("click", async () => {
                        await this.plugin.toggleHabit(habit.id, day.format("YYYY-MM-DD"));
                        this.refreshHabits();
                    });
                }

                // 今日打卡
                const todayKey = `${habit.id}_${moment().format("YYYY-MM-DD")}`;
                const todayDone = habitRecords[todayKey];
                const checkBtn = habitRow.createEl("button", {
                    cls: "habit-check" + (todayDone ? " checked" : ""),
                    attr: { title: todayDone ? "已打卡" : "点击打卡", type: "button" }
                });
                setIcon(checkBtn, todayDone ? "check-circle-2" : "circle");
                checkBtn.addEventListener("click", async () => {
                    await this.plugin.toggleHabit(habit.id, moment().format("YYYY-MM-DD"));
                    this.refreshHabits();
                });

                // 连续天数
                let streak = 0;
                let d = moment();
                while (true) {
                    const k = `${habit.id}_${d.format("YYYY-MM-DD")}`;
                    if (habitRecords[k]) { streak++; d.subtract(1, "day"); }
                    else break;
                }
                const streakEl = habitRow.createEl("span", {
                    text: `${streak} 天`,
                    cls: "habit-streak" + (streak >= 7 ? " fire" : "")
                });
                if (streak >= 7) streakEl.textContent = `🔥 ${streak}`;

                // 删除按钮
                const delBtn = habitRow.createEl("button", {
                    cls: "icon-btn small habit-del",
                    attr: { title: "删除习惯", type: "button" }
                });
                setIcon(delBtn, "trash-2");
                delBtn.addEventListener("click", () => {
                    new ConfirmDeleteModal(this.app, `确定删除「${habit.name}」？历史打卡记录会保留。`, async () => {
                        const idx = this.plugin.settings.habits.findIndex(h => h.id === habit.id);
                        if (idx >= 0) {
                            this.plugin.settings.habits.splice(idx, 1);
                            await this.plugin.saveSettings();
                            this.refreshHabits();
                        }
                    }).open();
                });
            });
        }

        // 添加新习惯
        const addRow = section.createDiv({ cls: "habit-add-row" });
        const input = addRow.createEl("input", {
            type: "text",
            placeholder: "添加新习惯，例如：早起 / 阅读 30 分钟…",
            cls: "habit-input"
        });
        const addBtn = addRow.createEl("button", { cls: "add-btn", attr: { type: "button" } });
        setIcon(addBtn, "plus");
        addBtn.createEl("span", { text: "添加" });

        const submitHabit = async () => {
            const name = input.value.trim();
            if (!name) {
                input.classList.add("shake");
                setTimeout(() => input.classList.remove("shake"), 400);
                input.focus();
                return;
            }
            this.plugin.settings.habits.push({
                id: Date.now(),
                name,
                icon: "check-circle"
            });
            await this.plugin.saveSettings();
            input.value = "";
            this.refreshHabits();
        };
        addBtn.addEventListener("click", submitHabit);
        input.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
                e.preventDefault();
                submitHabit();
            }
        });

        this.wrapCardBody(section);
        this.addCollapseToggle(section, "habits");
    }

    // ===== 心情记录 =====
    renderMoodSection(container) {
        const section = container.createDiv({ cls: "dashboard-card mood-card" });

        const titleRow = section.createDiv({ cls: "card-header" });
        const title = titleRow.createDiv({ cls: "card-title" });
        setIcon(title.createEl("span", { cls: "card-icon" }), "heart");
        title.createEl("span", { text: "心情笔记" });
        titleRow.createEl("span", { text: "点击选择此刻心情", cls: "card-subtitle" });

        // 心情按钮
        const moodRow = section.createDiv({ cls: "mood-row" });
        MOOD_OPTIONS.forEach((m, idx) => {
            const btn = moodRow.createEl("button", {
                cls: "mood-btn",
                attr: { title: m.label, "data-mood-idx": String(idx), type: "button" }
            });
            btn.createEl("span", { text: m.emoji, cls: "mood-emoji-icon" });
            btn.createEl("span", { text: m.label, cls: "mood-label" });
        });

        // 事件委托
        moodRow.addEventListener("click", (e) => {
            const btn = e.target.closest(".mood-btn");
            if (!btn) return;
            const idx = parseInt(btn.getAttribute("data-mood-idx"), 10);
            const m = MOOD_OPTIONS[idx];
            if (!m) return;
            new MoodNoteModal(this.app, {
                initialEmojis: [m.emoji],
                onSave: async (data) => {
                    let sketchPath = null;
                    if (data.sketchDataUrl) {
                        try {
                            sketchPath = await this.plugin.saveSketchDataUrl(data.sketchDataUrl);
                        } catch (err) {
                            console.warn("保存涂鸦失败", err);
                        }
                    }
                    await this.plugin.addMood(data.emojis, data.note, sketchPath);
                    this.refreshMood();
                }
            }).open();
        });

        // 涂鸦移到 MoodNoteModal 内，dashboard 上不再放画板

        // 14 天趋势
        const trendSection = section.createDiv({ cls: "mood-trend" });
        trendSection.createEl("span", { text: "最近 14 天", cls: "trend-label" });

        const trendGrid = trendSection.createDiv({ cls: "trend-grid" });
        const allMoods = this.plugin.moods || [];
        for (let i = 13; i >= 0; i--) {
            const day = moment().subtract(i, "days");
            const dayMoods = allMoods.filter(m => moment(m.date).isSame(day, "day"));
            let emoji = null;
            if (dayMoods.length > 0) {
                const last = dayMoods[dayMoods.length - 1];
                const emojis = (last.emojis && last.emojis.length > 0) ? last.emojis : (last.emoji ? [last.emoji] : []);
                emoji = emojis[0] || null;
            }

            const cell = trendGrid.createEl("span", {
                cls: "trend-cell",
                text: emoji || "·",
                attr: { title: day.format("MM/DD") + (emoji ? "" : " · 未记录") }
            });
            if (emoji) {
                cell.style.background = this.getAccentColor() + "22";
                cell.style.borderColor = this.getAccentColor() + "44";
            } else {
                cell.style.opacity = "0.4";
            }
        }

        // 历史 — 全量按月分组
        const historyHeader = section.createDiv({ cls: "mood-history-header" });
        historyHeader.createEl("span", {
            text: `心情历史 · 共 ${allMoods.length} 条`,
            cls: "mood-history-title"
        });
        const browseBtn = historyHeader.createEl("button", {
            text: "在 vault 浏览 →",
            cls: "mini-btn mood-browse-btn",
            attr: { type: "button" }
        });
        browseBtn.addEventListener("click", () => {
            const folder = this.plugin.settings.moodFolder || "心情";
            const folderObj = this.app.vault.getAbstractFileByPath(folder);
            if (folderObj) {
                const explorer = this.app.workspace.getLeavesOfType("file-explorer")[0];
                if (explorer && explorer.view && explorer.view.revealInFolder) {
                    explorer.view.revealInFolder(folderObj);
                } else {
                    new Notice(`心情文件夹路径：${folder}/`);
                }
            } else {
                new Notice(`还没有任何心情文件（路径：${folder}/）`);
            }
        });

        const history = section.createDiv({ cls: "mood-history" });
        const sortedMoods = [...allMoods].sort((a, b) => moment(b.date).diff(moment(a.date)));

        if (sortedMoods.length === 0) {
            // 空状态：不显示
        } else {
            // 先按日期分组
            const groupByDate = {};
            sortedMoods.forEach(m => {
                const date = moment(m.date).format("YYYY-MM-DD");
                if (!groupByDate[date]) groupByDate[date] = [];
                groupByDate[date].push(m);
            });

            let lastMonth = null;
            for (const [date, dayMoods] of Object.entries(groupByDate)) {
                const currentMonth = date.slice(0, 7);
                if (currentMonth !== lastMonth) {
                    const monthLabel = moment(currentMonth).format("YYYY 年 M 月");
                    history.createDiv({ cls: "mood-month-sep", text: `── ${monthLabel} ──` });
                    lastMonth = currentMonth;
                }
                const group = history.createDiv({ cls: "mood-group" });
                const dateM = moment(date);
                const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
                group.createEl("span", {
                    text: `${dateM.format("MM/DD")} 周${weekdays[dateM.day()]}`,
                    cls: "mood-group-date"
                });
                const items = group.createDiv({ cls: "mood-items" });
                dayMoods.forEach(m => {
                    const emojis = (m.emojis && m.emojis.length > 0) ? m.emojis : (m.emoji ? [m.emoji] : []);
                    const hasSketch = !!m.sketchPath;

                    const item = items.createDiv({
                        cls: "mood-item",
                        attr: { title: hasSketch ? "点击查看心情和涂鸦" : "点击查看 / 编辑" }
                    });

                    emojis.forEach(e => {
                        item.createEl("span", { text: e, cls: "mood-emoji" });
                    });
                    if (m.note) item.createEl("span", { text: m.note, cls: "mood-note" });
                    else if (!hasSketch) item.createEl("span", { text: "添加备注", cls: "mood-note placeholder" });

                    // 有涂鸦只显示一个角标提示，不展开缩略图；详情在弹窗里看
                    if (hasSketch) {
                        const badge = item.createEl("span", {
                            cls: "mood-sketch-badge",
                            attr: { title: "这条心情包含涂鸦，点击查看" }
                        });
                        setIcon(badge, "pencil");
                    }

                    item.addEventListener("click", () => {
                        // 点击只读查看；要修改必须显式点"编辑"
                        new MoodViewModal(this.app, m, {
                            onEdit: () => {
                                new MoodNoteModal(this.app, {
                                    initialEmojis: emojis,
                                    initialNote: m.note || "",
                                    isEdit: true,
                                    existingSketchPath: m.sketchPath || null,
                                    onSave: async (data) => {
                                        let sketchPath = m.sketchPath || null;
                                        if (data.sketchCleared) {
                                            sketchPath = null;
                                        } else if (data.sketchDataUrl) {
                                            try {
                                                sketchPath = await this.plugin.saveSketchDataUrl(data.sketchDataUrl);
                                            } catch (err) {
                                                console.warn("保存涂鸦失败", err);
                                            }
                                        }
                                        await this.plugin.updateMood(m.id, {
                                            emojis: data.emojis,
                                            note: data.note,
                                            sketchPath
                                        });
                                        this.refreshMood();
                                    }
                                }).open();
                            },
                            onDelete: async () => {
                                await this.plugin.deleteMood(m.id);
                                this.refreshMood();
                            }
                        }).open();
                    });

                    const delBtn = item.createEl("button", { cls: "icon-btn tiny mood-del", attr: { title: "删除", type: "button" } });
                    setIcon(delBtn, "x");
                    delBtn.addEventListener("click", async (e) => {
                        e.stopPropagation();
                        await this.plugin.deleteMood(m.id);
                        this.refreshMood();
                    });
                });
            }
        }

        this.wrapCardBody(section);
        this.addCollapseToggle(section, "mood");
    }

    // ===== 心情涂鸦画板 =====
    renderMoodSketch(section) {
        const wrap = section.createDiv({ cls: "mood-sketch" });

        const labelRow = wrap.createDiv({ cls: "sketch-label-row" });
        labelRow.createEl("span", { text: "随手涂鸦", cls: "sketch-label" });

        // 颜色 + 笔粗 + 操作
        const toolbar = wrap.createDiv({ cls: "sketch-toolbar" });

        const colors = [
            { color: "#d49d9d", label: "红" },
            { color: "#d4a87a", label: "橙" },
            { color: "#d8c97a", label: "黄" },
            { color: "#9eb487", label: "绿" },
            { color: "#8aa5bc", label: "蓝" },
            { color: "#9d8ac2", label: "紫" },
            { color: "#a8957a", label: "棕" },
            { color: "#52443a", label: "墨" }
        ];

        let currentColor = colors[0].color;
        let currentSize = 4;

        const colorRow = toolbar.createDiv({ cls: "sketch-colors" });
        colors.forEach(c => {
            const btn = colorRow.createEl("button", {
                cls: "sketch-color" + (c.color === currentColor ? " active" : ""),
                attr: {
                    style: `background:${c.color}`,
                    title: c.label,
                    type: "button",
                    "data-color": c.color
                }
            });
            btn.addEventListener("click", () => {
                currentColor = c.color;
                colorRow.findAll(".sketch-color").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
            });
        });

        const sizeRow = toolbar.createDiv({ cls: "sketch-sizes" });
        const sizes = [
            { size: 2, label: "细" },
            { size: 5, label: "中" },
            { size: 10, label: "粗" }
        ];
        sizes.forEach(s => {
            const btn = sizeRow.createEl("button", {
                cls: "sketch-size" + (s.size === currentSize ? " active" : ""),
                attr: { type: "button", title: s.label, "data-size": String(s.size) }
            });
            btn.createEl("span", {
                cls: "sketch-size-dot",
                attr: { style: `width:${s.size + 2}px;height:${s.size + 2}px;` }
            });
            btn.addEventListener("click", () => {
                currentSize = s.size;
                sizeRow.findAll(".sketch-size").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
            });
        });

        const actionRow = toolbar.createDiv({ cls: "sketch-actions" });
        const clearBtn = actionRow.createEl("button", {
            cls: "mini-btn",
            text: "清空",
            attr: { type: "button" }
        });
        const saveBtn = actionRow.createEl("button", {
            cls: "mini-btn primary",
            text: "存图",
            attr: { type: "button" }
        });

        // 画布容器
        const canvasWrap = wrap.createDiv({ cls: "sketch-canvas-wrap" });
        const canvas = canvasWrap.createEl("canvas", { cls: "sketch-canvas" });
        const ctx = canvas.getContext("2d");

        const setupCanvas = () => {
            const rect = canvasWrap.getBoundingClientRect();
            const w = Math.floor(rect.width);
            const h = Math.floor(rect.height) || 160;
            if (w === 0) return;
            canvas.width = w;
            canvas.height = h;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";

            // 恢复上次涂鸦（同一会话）
            if (this.sketchData) {
                const img = new Image();
                img.onload = () => {
                    try { ctx.drawImage(img, 0, 0, canvas.width, canvas.height); }
                    catch (_) {}
                };
                img.src = this.sketchData;
            }
        };
        requestAnimationFrame(setupCanvas);

        let drawing = false;
        let lastX = 0;
        let lastY = 0;

        const getPos = (e) => {
            const rect = canvas.getBoundingClientRect();
            const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
            const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
            return { x, y };
        };

        const startDraw = (e) => {
            drawing = true;
            const p = getPos(e);
            lastX = p.x; lastY = p.y;
            // 单击一下也留个点
            ctx.fillStyle = currentColor;
            ctx.beginPath();
            ctx.arc(lastX, lastY, currentSize / 2, 0, Math.PI * 2);
            ctx.fill();
        };
        const moveDraw = (e) => {
            if (!drawing) return;
            const p = getPos(e);
            ctx.strokeStyle = currentColor;
            ctx.lineWidth = currentSize;
            ctx.beginPath();
            ctx.moveTo(lastX, lastY);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            lastX = p.x; lastY = p.y;
        };
        const endDraw = () => {
            if (!drawing) return;
            drawing = false;
            try { this.sketchData = canvas.toDataURL("image/png"); } catch (_) {}
        };

        canvas.addEventListener("mousedown", startDraw);
        canvas.addEventListener("mousemove", moveDraw);
        canvas.addEventListener("mouseup", endDraw);
        canvas.addEventListener("mouseleave", endDraw);

        canvas.addEventListener("touchstart", (e) => { e.preventDefault(); startDraw(e); }, { passive: false });
        canvas.addEventListener("touchmove", (e) => { e.preventDefault(); moveDraw(e); }, { passive: false });
        canvas.addEventListener("touchend", endDraw);

        clearBtn.addEventListener("click", () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            this.sketchData = null;
        });

        saveBtn.addEventListener("click", async () => {
            try {
                await this.plugin.saveSketch(canvas);
                // 保存后清空画布，避免不小心继续涂改
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                this.sketchData = null;
                new Notice("涂鸦已保存 🌿");
            } catch (e) {
                new Notice("保存失败：" + (e.message || e));
            }
        });
    }

    // ===== 日记 =====
    renderDiarySection(container) {
        const section = container.createDiv({ cls: "dashboard-card diary-card" });

        const titleRow = section.createDiv({ cls: "card-header" });
        const title = titleRow.createDiv({ cls: "card-title" });
        setIcon(title.createEl("span", { cls: "card-icon" }), "feather");
        title.createEl("span", { text: "今日小记" });
        const diariesCount = (this.plugin.diaries || []).filter(d => d.content && d.content.trim()).length;
        titleRow.createEl("span", { text: `共 ${diariesCount} 篇`, cls: "card-subtitle" });

        // 日期导航
        const navRow = section.createDiv({ cls: "diary-nav" });
        const prevBtn = navRow.createEl("button", { cls: "icon-btn", attr: { title: "前一天", type: "button" } });
        setIcon(prevBtn, "chevron-left");
        prevBtn.addEventListener("click", () => {
            this.currentDiaryDate = moment(this.currentDiaryDate || moment())
                .subtract(1, "day").format("YYYY-MM-DD");
            this.refreshDiary();
        });

        const targetDate = this.currentDiaryDate || moment().format("YYYY-MM-DD");
        const targetMoment = moment(targetDate);
        const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
        const displayText = `${targetMoment.format("YYYY · MM · DD")} 周${weekdays[targetMoment.day()]}`;

        navRow.createEl("span", { text: displayText, cls: "diary-date-display" });

        const nextBtn = navRow.createEl("button", { cls: "icon-btn", attr: { title: "后一天", type: "button" } });
        setIcon(nextBtn, "chevron-right");
        nextBtn.addEventListener("click", () => {
            this.currentDiaryDate = moment(this.currentDiaryDate || moment())
                .add(1, "day").format("YYYY-MM-DD");
            this.refreshDiary();
        });

        const todayBtn = navRow.createEl("button", { text: "今天", cls: "today-btn", attr: { type: "button" } });
        todayBtn.addEventListener("click", () => {
            this.currentDiaryDate = moment().format("YYYY-MM-DD");
            this.refreshDiary();
        });

        const diaries = this.plugin.diaries || [];
        const diary = diaries.find(d => d.date === targetDate);

        const hour = moment().hour();
        let placeholder = "今天遇到了什么事呢？\n\n写下来，过了很久翻看也会笑出声 🌿";
        if (hour < 9) placeholder = "新的一天开始了，今天想做什么？\n\n慢慢来，一切都会好起来的 🌱";
        else if (hour >= 22) placeholder = "今天辛苦啦，写下印象最深的一件事吧\n\n然后早点睡呀 🌙";

        const textarea = section.createEl("textarea", {
            cls: "diary-textarea",
            attr: { placeholder }
        });
        // 草稿恢复：只在本会话内保留未提交的输入，避免误操作
        if (this.diaryDraft && this.diaryDraft.date === targetDate) {
            textarea.value = this.diaryDraft.content || "";
        }

        // 字数统计 + 状态
        const statsRow = section.createDiv({ cls: "diary-stats" });
        const charCountEl = statsRow.createEl("span", { text: "0 字", cls: "stat" });
        const wordCountEl = statsRow.createEl("span", { text: "0 词", cls: "stat" });
        if (diary && diary.updated) {
            const existsHint = statsRow.createEl("span", { cls: "stat" });
            const count = (diary.content || "").split(/\n\n\[\d{2}:\d{2}\]/).length;
            existsHint.textContent = `今天已记 ${count > 0 ? count : 1} 段，下方可回看`;
        }
        const saveStatus = statsRow.createEl("span", { text: "", cls: "save-status" });

        const updateStats = () => {
            const text = textarea.value;
            charCountEl.textContent = `${text.length} 字`;
            const words = text.trim() ? text.trim().split(/\s+/).length : 0;
            wordCountEl.textContent = `${words} 词`;
        };
        updateStats();

        // 实时只更新草稿和字数，不再 commit 到数据
        textarea.addEventListener("input", () => {
            updateStats();
            this.diaryDraft = { date: targetDate, content: textarea.value };
        });

        const saveBtn = section.createEl("button", { text: "保存归档", cls: "save-btn", attr: { type: "button" } });
        saveBtn.addEventListener("click", async () => {
            const content = textarea.value.trim();
            if (!content) {
                new Notice("写点什么再保存吧 🌿");
                return;
            }
            await this.plugin.saveDiary(targetDate, content);
            new Notice("已归档到今日小记 🌿");
            // 清空输入区 + 清除草稿
            textarea.value = "";
            this.diaryDraft = null;
            updateStats();
            saveStatus.textContent = "已归档 ✓";
            saveStatus.classList.add("saved");
            setTimeout(() => this.refreshDiary(), 400);
        });

        // 历史日记导航
        const historyDiaries = diaries
            .filter(d => d.content && d.content.trim())
            .sort((a, b) => b.date.localeCompare(a.date));

        if (historyDiaries.length > 0) {
            const historyWrap = section.createDiv({ cls: "diary-history-wrap" });
            const historyHeader = historyWrap.createDiv({ cls: "diary-history-header" });
            historyHeader.createEl("span", { text: "翻翻过去的日子", cls: "diary-history-label" });
            historyHeader.createEl("span", { text: `共 ${historyDiaries.length} 篇`, cls: "diary-history-count" });

            const scroll = historyWrap.createDiv({ cls: "diary-history-scroll" });
            historyDiaries.forEach(d => {
                const m = moment(d.date);
                const item = scroll.createDiv({
                    cls: "diary-history-item" + (d.date === targetDate ? " active" : "")
                });
                const dateEl = item.createDiv({ cls: "diary-history-date" });
                dateEl.createEl("span", { text: m.format("MM/DD"), cls: "diary-history-md" });
                dateEl.createEl("span", { text: m.format("YYYY"), cls: "diary-history-year" });
                const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
                item.createEl("span", { text: weekdays[m.day()], cls: "diary-history-week" });

                const preview = d.content.replace(/\s+/g, " ").slice(0, 26);
                item.createEl("span", {
                    text: preview + (d.content.length > 26 ? "…" : ""),
                    cls: "diary-history-preview"
                });

                item.addEventListener("click", () => {
                    new DiaryViewModal(this.app, d, {
                        onOpenInVault: () => {
                            if (d.exportPath) {
                                const file = this.app.vault.getFileByPath(d.exportPath);
                                if (file) this.app.workspace.getLeaf(false).openFile(file);
                            }
                        },
                        onSave: async (newContent) => {
                            await this.plugin.updateDiary(d.id, newContent);
                            this.refreshDiary();
                            new Notice("日记已更新 🌿");
                        },
                        onDelete: async () => {
                            await this.plugin.deleteDiary(d.id);
                            this.refreshDiary();
                        }
                    }).open();
                });
            });
        }

        this.wrapCardBody(section);
        this.addCollapseToggle(section, "diary");
    }

    // ===== 书籍追踪 =====
    renderBooksSection(container) {
        const section = container.createDiv({ cls: "dashboard-card books-card" });

        const titleRow = section.createDiv({ cls: "card-header" });
        const title = titleRow.createDiv({ cls: "card-title" });
        setIcon(title.createEl("span", { cls: "card-icon" }), "book-open");
        title.createEl("span", { text: "书页时光" });

        const books = this.plugin.books || [];
        const finished = books.filter(b => b.status === "finished").length;
        const thisYear = books.filter(b => b.finished && moment(b.finished).year() === moment().year()).length;
        const reading = books.filter(b => b.status === "reading").length;
        titleRow.createEl("span", { text: `${reading} 本在读 · 共 ${books.length} 本`, cls: "card-subtitle" });

        const stats = section.createDiv({ cls: "book-stats" });
        const statItems = [
            { label: "共", value: books.length },
            { label: "在读", value: reading },
            { label: "读完", value: finished },
            { label: "今年", value: thisYear }
        ];
        statItems.forEach(s => {
            const sEl = stats.createDiv({ cls: "book-stat" });
            sEl.createEl("span", { text: String(s.value), cls: "book-stat-value" });
            sEl.createEl("span", { text: s.label, cls: "book-stat-label" });
        });

        // 添加区
        const addRow = section.createDiv({ cls: "book-add-row" });
        const titleInput = addRow.createEl("input", {
            type: "text", placeholder: "书名", cls: "book-input"
        });
        const authorInput = addRow.createEl("input", {
            type: "text", placeholder: "作者（可选）", cls: "book-input"
        });
        const addBtn = addRow.createEl("button", { cls: "add-btn", attr: { type: "button" } });
        setIcon(addBtn, "plus");
        addBtn.createEl("span", { text: "添加" });

        const submitBook = async () => {
            const t = titleInput.value.trim();
            if (!t) {
                titleInput.classList.add("shake");
                setTimeout(() => titleInput.classList.remove("shake"), 400);
                titleInput.focus();
                return;
            }
            await this.plugin.addBook(t, authorInput.value.trim());
            titleInput.value = "";
            authorInput.value = "";
            this.refreshBooks();
        };
        addBtn.addEventListener("click", submitBook);
        [titleInput, authorInput].forEach(inp =>
            inp.addEventListener("keydown", (e) => {
                if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
                    e.preventDefault();
                    submitBook();
                }
            })
        );

        // 筛选
        const filterRow = section.createDiv({ cls: "filter-row small" });
        ["全部", "阅读中", "已读完", "计划读"].forEach(f => {
            const btn = filterRow.createEl("button", { text: f, cls: "filter-btn", attr: { type: "button" } });
            btn.addEventListener("click", () => {
                filterRow.findAll(".filter-btn").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                this.renderBooksByFilter(section, f);
            });
        });
        filterRow.querySelector(".filter-btn").classList.add("active");

        this.renderBooksByFilter(section, "全部");
        this.wrapCardBody(section);
        this.addCollapseToggle(section, "books");
    }

    renderBooksByFilter(section, filter) {
        const container = section.find(".card-body") || section;
        let list = container.find(".book-list");
        if (list) list.remove();

        list = container.createDiv({ cls: "book-list" });
        const books = this.plugin.books || [];

        let filtered = books;
        if (filter === "阅读中") filtered = books.filter(b => b.status === "reading");
        else if (filter === "已读完") filtered = books.filter(b => b.status === "finished");
        else if (filter === "计划读") filtered = books.filter(b => b.status === "plan");

        if (filtered.length === 0) return;

        filtered.slice(-10).reverse().forEach(book => {
            const item = list.createDiv({ cls: "book-item book-status-" + (book.status || "reading") });

            // 主行
            const mainRow = item.createDiv({ cls: "book-main" });
            const info = mainRow.createDiv({ cls: "book-info" });
            const titleEl = info.createEl("span", { text: book.title, cls: "book-title", attr: { title: "点击编辑" } });
            titleEl.addEventListener("click", () => {
                new BookEditModal(this.app, book, async (data) => {
                    await this.plugin.updateBook(book.id, data);
                    this.refreshBooks();
                }).open();
            });
            if (book.author) info.createEl("span", { text: book.author, cls: "book-author" });

            // 状态
            const statusEl = mainRow.createDiv({ cls: "book-status" });
            const statusSelect = statusEl.createEl("select", { cls: "status-select" });
            [
                { value: "reading", text: "阅读中" },
                { value: "finished", text: "已读完" },
                { value: "plan", text: "计划读" }
            ].forEach(s => {
                const opt = statusSelect.createEl("option", { value: s.value, text: s.text });
                if (s.value === book.status) opt.selected = true;
            });
            statusSelect.addEventListener("change", async () => {
                await this.plugin.updateBookStatus(book.id, statusSelect.value);
                this.refreshBooks();
            });

            // 操作
            const actions = mainRow.createDiv({ cls: "book-actions" });
            const editBtn = actions.createEl("button", { cls: "icon-btn small", attr: { title: "编辑", type: "button" } });
            setIcon(editBtn, "pencil");
            editBtn.addEventListener("click", () => {
                new BookEditModal(this.app, book, async (data) => {
                    await this.plugin.updateBook(book.id, data);
                    this.refreshBooks();
                }).open();
            });
            const delBtn = actions.createEl("button", { cls: "icon-btn small", attr: { title: "删除", type: "button" } });
            setIcon(delBtn, "trash-2");
            delBtn.addEventListener("click", () => {
                new ConfirmDeleteModal(this.app, `确定删除《${book.title}》？`, async () => {
                    await this.plugin.deleteBook(book.id);
                    this.refreshBooks();
                }).open();
            });

            // 进度行（仅在阅读中显示）
            if (book.status === "reading") {
                const progressRow = item.createDiv({ cls: "book-progress-row" });
                const progressBar = progressRow.createDiv({ cls: "book-progress-bar" });
                const fill = progressBar.createDiv({ cls: "book-progress-fill" });
                fill.style.width = `${book.progress || 0}%`;
                progressRow.createEl("span", { text: `${book.progress || 0}%`, cls: "book-progress-text" });
            }

            // 评分（可点击）
            const ratingRow = item.createDiv({ cls: "book-rating-row" });
            for (let i = 1; i <= 5; i++) {
                const star = ratingRow.createEl("button", {
                    text: i <= (book.rating || 0) ? "★" : "☆",
                    cls: "book-star" + (i <= (book.rating || 0) ? " filled" : ""),
                    attr: { type: "button", title: `点击评 ${i} 星` }
                });
                star.addEventListener("click", async () => {
                    const newRating = (book.rating === i) ? 0 : i;
                    await this.plugin.updateBook(book.id, { rating: newRating });
                    this.refreshBooks();
                });
            }
            if (book.note) {
                const noteIcon = ratingRow.createEl("span", { cls: "book-has-note", attr: { title: book.note } });
                setIcon(noteIcon, "sticky-note");
            }
        });
    }
}

// ===== 插件主体 =====
module.exports = class MoodBoardPlugin extends Plugin {
    async onload() {
        await this.loadSettings();

        if (!this.habitRecords) this.habitRecords = {};

        this.registerView(VIEW_TYPE, leaf => new MoodBoardView(leaf, this));

        this.addCommand({
            id: "open-obsidian-mood-board",
            name: "打开 Obsidian Mood Board",
            callback: () => this.openDashboard()
        });

        this.addRibbonIcon("layout-dashboard", "Obsidian Mood Board", () => {
            this.openDashboard();
        });

        this.addSettingTab(new MoodBoardSettingsTab(this.app, this));

        this.addCommand({
            id: "save-diary",
            name: "保存日记",
            hotkeys: [{ modifiers: ["Mod"], key: "Enter" }],
            callback: () => {
                const view = this.app.workspace.getActiveViewOfType(ItemView);
                if (view && view.getViewType() === VIEW_TYPE) {
                    view.refresh();
                    new Notice("日记已保存 🌿");
                }
            }
        });

        // 等 vault 元数据就绪后：先把现有但未导出的条目同步到 vault，再从 vault 找回丢失条目
        this.app.workspace.onLayoutReady(async () => {
            try {
                await this.backfillMissingExports();
                await this.importMissingFromVault();
            } catch (e) {
                console.warn("Vault 同步出错:", e);
            }
        });

        console.log("Obsidian Mood Board 已加载");
    }

    onunload() {
        console.log("Obsidian Mood Board 已卸载");
    }

    async loadSettings() {
        const data = (await this.loadData()) || {};
        this.settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
        this.settings.modules = { ...DEFAULT_SETTINGS.modules, ...(this.settings.modules || {}) };

        const legacyMap = { rose: "dusk", green: "moss", blue: "sage", amber: "cream", violet: "dusk" };
        if (legacyMap[this.settings.accentColor]) {
            this.settings.accentColor = legacyMap[this.settings.accentColor];
        }

        // 主题迁移：从老的 16 主题映射到现在的 8 个
        const themeMigrate = {
            moss:      "dawn",
            mist:      "dawn",
            earth:     "harvest",
            sandstone: "harvest",
            prism:     "dusk",
            slate:     "dusk",
            nordic:    "linen",
            pearl:     "ink",
            aurora:    "carbon"
        };
        if (themeMigrate[this.settings.theme]) {
            this.settings.theme = themeMigrate[this.settings.theme];
        }
        // 兜底：如果不是 8 个之一，回到默认
        const validThemes = ["dawn", "sabi", "dusk", "coastal", "harvest", "ink", "linen", "carbon"];
        if (!validThemes.includes(this.settings.theme)) {
            this.settings.theme = "dawn";
        }

        this.todos = data.todos || [];
        this.books = data.books || [];
        this.moods = data.moods || [];
        this.diaries = data.diaries || [];
        this.habitRecords = data.habitRecords || {};
        this.projects = data.projects || [];
    }

    async saveSettings() {
        await this.saveData({
            settings: this.settings,
            todos: this.todos,
            books: this.books,
            moods: this.moods,
            diaries: this.diaries,
            habitRecords: this.habitRecords,
            projects: this.projects
        });
    }

    saveData(data) {
        return super.saveData(data);
    }

    refreshView() {
        const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
        if (leaves.length > 0 && leaves[0].view.refresh) {
            leaves[0].view.refresh();
        }
    }

    openDashboard() {
        const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
        if (leaves.length > 0) {
            this.app.workspace.revealLeaf(leaves[0]);
            return;
        }
        this.app.workspace.getLeaf("tab").setViewState({ type: VIEW_TYPE, state: {} });
    }

    // ===== Todo =====
    async addTodo({ text, priority = "中", tags = [], due = null }) {
        const todo = {
            id: Date.now(),
            text,
            priority,
            tags,
            due,
            completed: false,
            created: moment().toISOString(),
            exportPath: null
        };
        this.todos.push(todo);
        await this.saveSettings();
        await this.exportTodoToVault(todo);
    }

    async updateTodo(id, data) {
        const todo = this.todos.find(t => t.id === id);
        if (todo) {
            Object.assign(todo, data);
            await this.saveSettings();
            await this.exportTodoToVault(todo);
        }
    }

    async toggleTodo(id) {
        const todo = this.todos.find(t => t.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            await this.saveSettings();
            await this.exportTodoToVault(todo);
        }
    }

    async deleteTodo(id) {
        const todo = this.todos.find(t => t.id === id);
        if (todo) await this.deleteVaultFile(todo.exportPath);
        this.todos = this.todos.filter(t => t.id !== id);
        await this.saveSettings();
    }

    // ===== Books =====
    async addBook(title, author, status = "reading") {
        const book = {
            id: Date.now(),
            title,
            author,
            status,
            rating: 0,
            progress: 0,
            note: "",
            added: moment().toISOString(),
            finished: null,
            exportPath: null
        };
        this.books.push(book);
        await this.saveSettings();
        await this.exportBookToVault(book);
    }

    async updateBook(id, data) {
        const book = this.books.find(b => b.id === id);
        if (book) {
            Object.assign(book, data);
            await this.saveSettings();
            await this.exportBookToVault(book);
        }
    }

    async updateBookStatus(id, status) {
        const book = this.books.find(b => b.id === id);
        if (book) {
            book.status = status;
            if (status === "finished") {
                book.finished = moment().toISOString();
                if (!book.progress || book.progress < 100) book.progress = 100;
            }
            await this.saveSettings();
            await this.exportBookToVault(book);
        }
    }

    async deleteBook(id) {
        const book = this.books.find(b => b.id === id);
        if (book) await this.deleteVaultFile(book.exportPath);
        this.books = this.books.filter(b => b.id !== id);
        await this.saveSettings();
    }

    // ===== Mood =====
    async addMood(emojis, note = "", sketchPath = null) {
        // 兼容老调用：addMood("🌞", note)
        if (typeof emojis === "string") emojis = [emojis];
        if (!Array.isArray(emojis)) emojis = [];
        const mood = {
            id: Date.now(),
            emojis,
            emoji: emojis[0] || "",
            note,
            sketchPath: sketchPath || null,
            date: moment().toISOString(),
            exportPath: null
        };
        this.moods.push(mood);
        await this.saveSettings();
        await this.exportMoodToVault(mood);
    }

    async updateMood(id, updates) {
        const mood = this.moods.find(m => m.id === id);
        if (!mood) return;
        // 兼容老调用：updateMood(id, "note string")
        if (typeof updates === "string") {
            mood.note = updates;
        } else {
            if (updates.note !== undefined) mood.note = updates.note;
            if (updates.emojis !== undefined && Array.isArray(updates.emojis)) {
                mood.emojis = updates.emojis;
                mood.emoji = updates.emojis[0] || "";
            }
            if (updates.sketchPath !== undefined) mood.sketchPath = updates.sketchPath;
        }
        await this.saveSettings();
        await this.exportMoodToVault(mood);
    }

    async deleteMood(id) {
        const mood = this.moods.find(m => m.id === id);
        if (mood) await this.deleteVaultFile(mood.exportPath);
        this.moods = this.moods.filter(m => m.id !== id);
        await this.saveSettings();
    }

    // ===== 心情涂鸦：保存到 vault 的 心情涂鸦/ 文件夹 =====
    async saveSketchDataUrl(dataUrl) {
        const folder = "心情涂鸦";
        try {
            if (!this.app.vault.getAbstractFileByPath(folder)) {
                await this.app.vault.createFolder(folder);
            }
        } catch (e) {
            // 已存在则忽略
        }

        const stamp = moment().format("YYYY-MM-DD-HHmmss-SSS");
        const filePath = `${folder}/${stamp}.png`;

        const base64 = dataUrl.split(",")[1];
        const binary = atob(base64);
        const len = binary.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);

        await this.app.vault.createBinary(filePath, bytes.buffer);
        return filePath;
    }

    async saveSketch(canvas) {
        return await this.saveSketchDataUrl(canvas.toDataURL("image/png"));
    }

    // ===== Diary =====
    async saveDiary(date, content) {
        const trimmed = (content || "").trim();
        if (!trimmed) return;
        const stamp = moment().format("HH:mm");
        const chunk = `[${stamp}] ${trimmed}`;

        const existing = this.diaries.find(d => d.date === date);
        if (existing) {
            // 追加：保留之前所有记录，每段时间戳分隔
            existing.content = existing.content && existing.content.trim()
                ? existing.content.trimEnd() + "\n\n" + chunk
                : chunk;
            existing.updated = moment().toISOString();
        } else {
            this.diaries.push({
                id: Date.now(),
                date,
                content: chunk,
                created: moment().toISOString(),
                updated: moment().toISOString(),
                exportPath: null
            });
        }
        const finalContent = (this.diaries.find(d => d.date === date) || {}).content || chunk;
        await this.saveSettings();
        await this.exportDiaryToVault(date, finalContent);
    }

    // ===== Vault 持久化通用工具 =====
    sanitizeFileName(str) {
        return (str || "")
            .replace(/[\\\/:*?"<>|#%&{}\[\]^$~`!]/g, "")
            .replace(/\s+/g, "")
            .replace(/^\.+/, "")
            .trim();
    }

    makeStubFilename(text, id, maxLen = 16) {
        const stub = Array.from(this.sanitizeFileName(text)).slice(0, maxLen).join("");
        const shortId = String(id).slice(-6);
        return `${stub || "未命名"}-${shortId}`;
    }

    yamlEscape(str) {
        if (str === null || str === undefined) return "";
        return String(str).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    }

    async ensureFolder(path) {
        try {
            if (!this.app.vault.getAbstractFileByPath(path)) {
                await this.app.vault.createFolder(path);
            }
        } catch (_) {}
    }

    async writeVaultFile(path, content) {
        const existing = this.app.vault.getFileByPath(path);
        if (existing) {
            await this.app.vault.modify(existing, content);
        } else {
            await this.app.vault.create(path, content);
        }
    }

    async maybeRename(oldPath, newPath) {
        if (!oldPath || oldPath === newPath) return false;
        const oldFile = this.app.vault.getFileByPath(oldPath);
        if (!oldFile) return false;
        if (this.app.vault.getFileByPath(newPath)) return false;
        try {
            await this.app.fileManager.renameFile(oldFile, newPath);
            return true;
        } catch (_) {
            return false;
        }
    }

    async deleteVaultFile(path) {
        if (!path) return;
        const f = this.app.vault.getFileByPath(path);
        if (!f) return;
        try { await this.app.vault.delete(f); } catch (_) {}
    }

    parseSimpleFrontmatter(content) {
        const m = (content || "").match(/^---\s*\n([\s\S]*?)\n---/);
        if (!m) return null;
        const yaml = m[1];
        const result = {};
        let listKey = null;
        let listItems = null;
        for (const rawLine of yaml.split("\n")) {
            const line = rawLine.replace(/\r$/, "");
            const listM = line.match(/^\s+-\s+(.*)$/);
            if (listM && listItems) {
                let v = listM[1].trim();
                if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
                listItems.push(v);
                continue;
            }
            const kvM = line.match(/^([A-Za-z0-9_\-]+)\s*:\s*(.*)$/);
            if (kvM) {
                const key = kvM[1];
                let v = kvM[2].trim();
                if (v === "") {
                    listItems = [];
                    listKey = key;
                    result[key] = listItems;
                } else {
                    listItems = null;
                    listKey = null;
                    if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1).replace(/\\"/g, '"');
                    if (v === "true") result[key] = true;
                    else if (v === "false") result[key] = false;
                    else if (v === "null") result[key] = null;
                    else if (/^-?\d+$/.test(v)) result[key] = parseInt(v, 10);
                    else result[key] = v;
                }
            }
        }
        return result;
    }

    // ===== Todo 同步 =====
    async exportTodoToVault(todo) {
        const folder = (this.settings.todoFolder || "待办").replace(/^\/+|\/+$/g, "");
        await this.ensureFolder(folder);

        const stub = this.makeStubFilename(todo.text, todo.id);
        const targetPath = `${folder}/${stub}.md`;

        const tagList = ["待办", todo.completed ? "已完成" : "进行中"];
        if (todo.priority) tagList.push(`优先级-${todo.priority}`);
        if (todo.tags) tagList.push(...todo.tags);

        const fm = [
            "---",
            "fd-type: todo",
            `id: ${todo.id}`,
            `text: "${this.yamlEscape(todo.text)}"`,
            `priority: ${todo.priority || "中"}`,
            `completed: ${!!todo.completed}`,
            `created: ${todo.created || moment().toISOString()}`,
            todo.due ? `due: ${todo.due}` : null,
            "tags:",
            ...tagList.map(t => `  - ${t}`),
            "---",
            ""
        ].filter(Boolean).join("\n");

        const body = `# ${todo.text}\n\n` +
            (todo.completed ? "状态：✓ 已完成\n" : "状态：⏳ 进行中\n") +
            `优先级：${todo.priority || "中"}\n` +
            (todo.due ? `截止：${todo.due}\n` : "") +
            (todo.tags && todo.tags.length ? `标签：${todo.tags.join(" / ")}\n` : "");

        try {
            if (todo.exportPath && todo.exportPath !== targetPath) {
                await this.maybeRename(todo.exportPath, targetPath);
            }
            await this.writeVaultFile(targetPath, fm + body);
            todo.exportPath = targetPath;
        } catch (e) {
            console.warn("待办导出失败:", e);
        }
    }

    // ===== Project 同步 =====
    async exportProjectToVault(project) {
        const folder = (this.settings.projectFolder || "项目").replace(/^\/+|\/+$/g, "");
        await this.ensureFolder(folder);

        const stub = this.makeStubFilename(project.title, project.id);
        const targetPath = `${folder}/${stub}.md`;

        const typeName = project.type === "paper" ? "论文" : "项目";

        const fm = [
            "---",
            "fd-type: project",
            `id: ${project.id}`,
            `title: "${this.yamlEscape(project.title)}"`,
            `type: ${project.type || "project"}`,
            `status: ${project.status || "进行中"}`,
            `progress: ${project.progress || 0}`,
            project.deadline ? `deadline: ${project.deadline}` : null,
            `created: ${project.created || moment().toISOString()}`,
            `updated: ${project.updated || moment().toISOString()}`,
            "tags:",
            `  - ${typeName}`,
            `  - ${project.status || "进行中"}`,
            "---",
            ""
        ].filter(Boolean).join("\n");

        const body = `# ${project.title}\n\n` +
            `类型：${typeName}\n` +
            `状态：${project.status || "进行中"}\n` +
            `进度：${project.progress || 0}%\n` +
            (project.deadline ? `截止：${project.deadline}\n` : "") +
            (project.note ? `\n## 进度笔记\n\n${project.note}\n` : "");

        try {
            if (project.exportPath && project.exportPath !== targetPath) {
                await this.maybeRename(project.exportPath, targetPath);
            }
            await this.writeVaultFile(targetPath, fm + body);
            project.exportPath = targetPath;
        } catch (e) {
            console.warn("项目导出失败:", e);
        }
    }

    // ===== Book 同步 =====
    async exportBookToVault(book) {
        const folder = (this.settings.bookFolder || "书籍").replace(/^\/+|\/+$/g, "");
        await this.ensureFolder(folder);

        const stub = this.makeStubFilename(book.title, book.id);
        const targetPath = `${folder}/${stub}.md`;

        const statusZh = {
            reading: "阅读中",
            finished: "已读完",
            plan: "计划读"
        }[book.status] || "阅读中";

        const fm = [
            "---",
            "fd-type: book",
            `id: ${book.id}`,
            `title: "${this.yamlEscape(book.title)}"`,
            book.author ? `author: "${this.yamlEscape(book.author)}"` : null,
            `status: ${book.status || "reading"}`,
            `rating: ${book.rating || 0}`,
            `progress: ${book.progress || 0}`,
            `added: ${book.added || moment().toISOString()}`,
            book.finished ? `finished: ${book.finished}` : null,
            "tags:",
            "  - 书籍",
            `  - ${statusZh}`,
            "---",
            ""
        ].filter(Boolean).join("\n");

        const body = `# 《${book.title}》\n\n` +
            (book.author ? `— ${book.author}\n\n` : "") +
            `状态：${statusZh}\n` +
            (book.rating ? `评分：${"★".repeat(book.rating)}${"☆".repeat(5 - book.rating)}\n` : "") +
            (book.status === "reading" ? `进度：${book.progress || 0}%\n` : "") +
            (book.finished ? `读完时间：${moment(book.finished).format("YYYY-MM-DD")}\n` : "") +
            (book.note ? `\n## 读书笔记\n\n${book.note}\n` : "");

        try {
            if (book.exportPath && book.exportPath !== targetPath) {
                await this.maybeRename(book.exportPath, targetPath);
            }
            await this.writeVaultFile(targetPath, fm + body);
            book.exportPath = targetPath;
        } catch (e) {
            console.warn("书籍导出失败:", e);
        }
    }

    // ===== Mood 同步 =====
    async exportMoodToVault(mood) {
        const folder = (this.settings.moodFolder || "心情").replace(/^\/+|\/+$/g, "");
        await this.ensureFolder(folder);

        const m = moment(mood.date);
        const dateStub = m.format("YYYY-MM-DD-HHmm");
        const shortId = String(mood.id).slice(-6);
        const targetPath = `${folder}/${dateStub}-${shortId}.md`;

        const emojis = (mood.emojis && mood.emojis.length > 0)
            ? mood.emojis
            : (mood.emoji ? [mood.emoji] : []);
        const note = mood.note || "";

        const fm = [
            "---",
            "fd-type: mood",
            `id: ${mood.id}`,
            "emojis:",
            ...emojis.map(e => `  - "${this.yamlEscape(e)}"`),
            `date: ${mood.date}`,
            mood.sketchPath ? `sketchPath: "${this.yamlEscape(mood.sketchPath)}"` : null,
            "tags:",
            "  - 心情",
            `  - ${m.format("YYYY-MM-DD")}`,
            "---",
            ""
        ].filter(Boolean).join("\n");

        const noteBlock = note
            ? `<!-- note-start -->\n${note}\n<!-- note-end -->\n\n`
            : "";

        const sketchBlock = mood.sketchPath
            ? `![[${mood.sketchPath}]]\n`
            : "";

        const body = `# ${m.format("HH:mm")}　${emojis.join(" ")}\n\n` + noteBlock + sketchBlock;

        try {
            if (mood.exportPath && mood.exportPath !== targetPath) {
                await this.maybeRename(mood.exportPath, targetPath);
            }
            await this.writeVaultFile(targetPath, fm + body);
            mood.exportPath = targetPath;
        } catch (e) {
            console.warn("心情导出失败:", e);
        }
    }

    // ===== 把现有条目补导出到 vault（首次启用 / 升级后）=====
    async backfillMissingExports() {
        for (const todo of this.todos || []) {
            if (!todo.exportPath || !this.app.vault.getFileByPath(todo.exportPath)) {
                await this.exportTodoToVault(todo);
            }
        }
        for (const project of this.projects || []) {
            if (!project.exportPath || !this.app.vault.getFileByPath(project.exportPath)) {
                await this.exportProjectToVault(project);
            }
        }
        for (const book of this.books || []) {
            if (!book.exportPath || !this.app.vault.getFileByPath(book.exportPath)) {
                await this.exportBookToVault(book);
            }
        }
        for (const mood of this.moods || []) {
            if (!mood.exportPath || !this.app.vault.getFileByPath(mood.exportPath)) {
                await this.exportMoodToVault(mood);
            }
        }
        await this.saveSettings();
    }

    // ===== 从 vault 反向恢复（用于插件数据丢失时）=====
    async importMissingFromVault() {
        const map = {
            todo: { folder: this.settings.todoFolder || "待办", arr: "todos" },
            project: { folder: this.settings.projectFolder || "项目", arr: "projects" },
            book: { folder: this.settings.bookFolder || "书籍", arr: "books" },
            mood: { folder: this.settings.moodFolder || "心情", arr: "moods" }
        };

        let restored = 0;
        for (const [type, { folder, arr }] of Object.entries(map)) {
            const folderObj = this.app.vault.getAbstractFileByPath(folder);
            if (!folderObj || !folderObj.children) continue;
            const list = this[arr];

            for (const file of folderObj.children) {
                if (!file.extension || file.extension !== "md") continue;
                try {
                    const content = await this.app.vault.cachedRead(file);
                    const fm = this.parseSimpleFrontmatter(content);
                    if (!fm || !fm.id || fm["fd-type"] !== type) continue;
                    const id = parseInt(fm.id, 10);
                    if (!id) continue;
                    if (list.find(it => it.id === id)) continue;

                    const item = this.frontmatterToItem(fm, type, file.path, content);
                    if (item) {
                        list.push(item);
                        restored++;
                    }
                } catch (e) {
                    console.warn("恢复条目失败:", file.path, e);
                }
            }
        }

        if (restored > 0) {
            await this.saveSettings();
            new Notice(`从 vault 恢复了 ${restored} 条数据 🌿`);
            this.refreshView();
        }
    }

    frontmatterToItem(fm, type, exportPath, fileContent) {
        const id = parseInt(fm.id, 10);
        if (type === "todo") {
            return {
                id,
                text: fm.text || "",
                priority: fm.priority || "中",
                completed: fm.completed === true || fm.completed === "true",
                created: fm.created || new Date(id).toISOString(),
                due: fm.due || null,
                tags: Array.isArray(fm.tags)
                    ? fm.tags.filter(t => t && !["待办", "已完成", "进行中"].includes(t) && !String(t).startsWith("优先级-"))
                    : [],
                exportPath
            };
        }
        if (type === "project") {
            return {
                id,
                title: fm.title || "",
                type: fm.type || "project",
                status: fm.status || "进行中",
                progress: parseInt(fm.progress, 10) || 0,
                deadline: fm.deadline || null,
                note: "",
                created: fm.created || new Date(id).toISOString(),
                updated: fm.updated || new Date(id).toISOString(),
                exportPath
            };
        }
        if (type === "book") {
            return {
                id,
                title: fm.title || "",
                author: fm.author || "",
                status: fm.status || "reading",
                rating: parseInt(fm.rating, 10) || 0,
                progress: parseInt(fm.progress, 10) || 0,
                note: "",
                added: fm.added || new Date(id).toISOString(),
                finished: fm.finished || null,
                exportPath
            };
        }
        if (type === "mood") {
            const emojis = Array.isArray(fm.emojis)
                ? fm.emojis.filter(Boolean)
                : (fm.emoji ? [fm.emoji] : []);
            let note = "";
            if (fileContent) {
                const m = fileContent.match(/<!--\s*note-start\s*-->\s*\n([\s\S]*?)\n<!--\s*note-end\s*-->/);
                if (m) note = m[1].trim();
            }
            return {
                id,
                emojis,
                emoji: emojis[0] || "",
                note,
                sketchPath: fm.sketchPath || null,
                date: fm.date || new Date(id).toISOString(),
                exportPath
            };
        }
        return null;
    }

    async exportDiaryToVault(date, content) {
        if (!content || !content.trim()) return;

        const diary = this.diaries.find(d => d.date === date);
        if (!diary) return;

        const folder = (this.settings.diaryFolder || "日记").replace(/^\/+|\/+$/g, "");

        // 确保文件夹存在
        try {
            if (!this.app.vault.getAbstractFileByPath(folder)) {
                await this.app.vault.createFolder(folder);
            }
        } catch (e) {
            // 已存在或竞态，忽略
        }

        // 文件名 = 日记的年月日（YYYYMMDD），一天一篇
        const dateMoment = moment(date);
        const stamp = dateMoment.format("YYYYMMDD");
        const targetPath = `${folder}/${stamp}.md`;

        const fileContent = `---\ndate: ${date}\ncreated: ${diary.created || moment().toISOString()}\nupdated: ${diary.updated || moment().toISOString()}\ntags:\n  - 日记\n  - "${date}"\n---\n\n# ${dateMoment.format("YYYY 年 M 月 D 日")}\n\n${content}\n`;

        try {
            // 若之前已导出且路径不同，尝试重命名旧文件
            if (diary.exportPath && diary.exportPath !== targetPath) {
                const oldFile = this.app.vault.getFileByPath(diary.exportPath);
                if (oldFile && !this.app.vault.getFileByPath(targetPath)) {
                    try {
                        await this.app.fileManager.renameFile(oldFile, targetPath);
                    } catch (_) {
                        // 重命名失败就忽略，下面会再写一份
                    }
                }
            }

            const existingFile = this.app.vault.getFileByPath(targetPath);
            if (existingFile) {
                await this.app.vault.modify(existingFile, fileContent);
            } else {
                await this.app.vault.create(targetPath, fileContent);
            }
            diary.exportPath = targetPath;
        } catch (e) {
            console.warn("Obsidian Mood Board: 日记导出失败", e);
        }
    }

    async deleteDiary(id) {
        const diary = this.diaries.find(d => d.id === id);
        if (diary) await this.deleteVaultFile(diary.exportPath);
        this.diaries = this.diaries.filter(d => d.id !== id);
        await this.saveSettings();
    }

    // 直接覆盖式更新日记全文（用于"回看 → 编辑"流程）
    async updateDiary(id, newContent) {
        const diary = this.diaries.find(d => d.id === id);
        if (!diary) return;
        diary.content = (newContent || "").trim();
        diary.updated = moment().toISOString();
        await this.saveSettings();
        await this.exportDiaryToVault(diary.date, diary.content);
    }

    // ===== Habits =====
    async toggleHabit(habitId, date) {
        const key = `${habitId}_${date}`;
        this.habitRecords[key] = !this.habitRecords[key];
        await this.saveSettings();
    }

    // ===== Projects / Papers =====
    async addProject({ title, type = "project" }) {
        if (!this.projects) this.projects = [];
        const project = {
            id: Date.now(),
            title,
            type,
            status: "进行中",
            progress: 0,
            deadline: null,
            note: "",
            created: moment().toISOString(),
            updated: moment().toISOString(),
            exportPath: null
        };
        this.projects.push(project);
        await this.saveSettings();
        await this.exportProjectToVault(project);
    }

    async updateProject(id, data) {
        const proj = this.projects.find(p => p.id === id);
        if (proj) {
            Object.assign(proj, data);
            proj.updated = moment().toISOString();
            if (data.status === "已完成" && (!proj.progress || proj.progress < 100)) {
                proj.progress = 100;
            }
            await this.saveSettings();
            await this.exportProjectToVault(proj);
        }
    }

    async deleteProject(id) {
        const proj = this.projects.find(p => p.id === id);
        if (proj) await this.deleteVaultFile(proj.exportPath);
        this.projects = this.projects.filter(p => p.id !== id);
        await this.saveSettings();
    }

    // ===== 导入导出 =====
    exportData() {
        const data = {
            settings: this.settings,
            todos: this.todos,
            books: this.books,
            moods: this.moods,
            diaries: this.diaries,
            habitRecords: this.habitRecords,
            projects: this.projects,
            exported: moment().toISOString()
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `obsidian-mood-board-backup-${moment().format("YYYY-MM-DD")}.json`;
        a.click();
        URL.revokeObjectURL(url);
        new Notice("数据已导出");
    }

    async importData(data) {
        if (data.settings) this.settings = { ...DEFAULT_SETTINGS, ...data.settings };
        if (data.todos) this.todos = data.todos;
        if (data.books) this.books = data.books;
        if (data.moods) this.moods = data.moods;
        if (data.diaries) this.diaries = data.diaries;
        if (data.habitRecords) this.habitRecords = data.habitRecords;
        if (data.projects) this.projects = data.projects;
        await this.saveSettings();
        this.refreshView();
    }
};
