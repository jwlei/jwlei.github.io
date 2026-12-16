// Nebula's page: the hero stepping through finishes, a working model of the
// Theme page's live preview, the materials picker, the customization tabs,
// the feature list, videos that play only while in view, and the contents rail.

// What changes with each release. The release skill updates these lines and
// every element marked data-fact in index.html, so the two always agree.
const FACTS = {
    version: "0.3.5.2",
    apkMb: "6.9",
    languages: ["English", "German", "Spanish", "French", "Italian", "Polish", "Portuguese (Brazil)", "Russian", "Chinese (Simplified)"]
};

// The hero's phone: one home screen per finish. n names media/h_<n>.webp.
const HERO = [
    { n: "widgets", name: "Frosted, with widgets to match" },
    { n: "7", name: "Clear glass" },
    { n: "9", name: "Frosted blur" },
    { n: "4", name: "Material You, tonal" },
    { n: "8", name: "Smoked glass" },
    { n: "tinted", name: "Tinted icons" },
    { n: "10", name: "Soft blur over the wallpaper" },
    { n: "6", name: "Blur in your phone's tones" },
    { n: "1", name: "True black" }
];

// The materials picker, grouped by what the surfaces are made of. n names the
// screenshots media/h_n, d_n and x_n.
const LOOKS = [
    { group: "Blur", name: "Frosted", n: 9, about: "Frosted glass, heavily blurred: light by day, slate by night." },
    { group: "Blur", name: "Tinted blur", n: 6, about: "Your Material You tones, half see-through, over blur." },
    { group: "Blur", name: "Soft", n: 10, about: "The wallpaper itself softened, with light tints of your color on it." },
    { group: "Glass", name: "Clear", n: 7, about: "Clear glass icons and panels with a fine light edge. The wallpaper shows through." },
    { group: "Glass", name: "Smoked", n: 8, about: "Dark tinted glass over a light blur." },
    { group: "Material You", name: "Solid", n: 3, about: "Solid surfaces in your phone's own Material You tones." },
    { group: "Material You", name: "Tonal", n: 4, about: "Stronger tones of your Material You color on the search bar and windows." },
    { group: "Black", name: "True black", n: 1, about: "True black surfaces with a thin border: the screen stays dark on an OLED phone." }
];
const FIRST_LOOK = 0;

// The live preview's wallpapers, each with the tones Material You would take
// from it: neutral and tonal surfaces, and the accent for the dots.
const WALLS = {
    violet: { neutral: "#2A2540", tonal: "#4A3C8C", accent: "#B9A3FF" },
    mint: { neutral: "#263532", tonal: "#2C6B63", accent: "#86E0D0" },
    dawn: { neutral: "#3B2F2C", tonal: "#8A4A3E", accent: "#FFB4A1" },
    blue: { neutral: "#22283A", tonal: "#2D4C8A", accent: "#A9C7FF" }
};
const SURFACE_NAMES = { bars: "Search bars", windows: "Windows and menus", panels: "Panels" };
const BORDER_NAMES = ["Off", "Thin", "Thick", "Extra thick"];
const BG_NAMES = { neutral: "Neutral", tonal: "Tonal", black: "Black", glass: "Glass" };
const LIVE_DEFAULT = {
    wall: "violet",
    surface: "bars",
    bars: { bg: "neutral", opacity: 85, blur: 0, border: 0, radius: 32 },
    windows: { bg: "neutral", opacity: 92, blur: 0, border: 0, radius: 20 },
    panels: { bg: "tonal", opacity: 40, blur: 45, border: 1, radius: 24 }
};

// The feature list: [kind, name, what it does, optional tag].
const FEATURES = [
    ["Look", "Live previews", "Every settings page shows what it changes, on your own wallpaper, as you change it."],
    ["Look", "Blur per surface", "Dock, drawer, folders, menus, search bars and feed, each with its own strength. Needs the accessibility service."],
    ["Look", "Glass", "Clear or smoked glass for icons, search bars and folders."],
    ["Look", "Material You", "Your wallpaper's colors across the whole launcher, or any color you pick."],
    ["Look", "Borders", "Off, thin, thick or faded, on the sides you pick."],
    ["Look", "Color picker", "Any color and opacity, hex codes, or gradients from your wallpaper."],
    ["Look", "Wallpaper gradients", "Gradients made from your wallpaper fill any surface, in any direction."],
    ["Look", "General styles", "One style per kind of surface that the rest follow until you change them."],
    ["Look", "Copy a look", "Copy one surface's style to another."],
    ["Look", "Icon packs and shapes", "Any icon pack, your own icons, and shapes from circle to flower."],
    ["Look", "Tinted icons", "Every icon in your wallpaper's color."],
    ["Look", "Your own font", "Pick a font file for app names."],
    ["Look", "Light, dark, automatic", "Night mode by the clock or by your phone, with colors kept apart for each."],
    ["Layout", "Undo and reset", "Undo a change, reset a page, or reset every color with a snapshot first."],
    ["Layout", "Your grid", "Columns, icon size, labels and margins."],
    ["Layout", "Dock of three rows", "Up to three rows of apps, as a pill, rounded or square."],
    ["Layout", "Pages", "Several pages with scroll effects and a page indicator."],
    ["Layout", "Folders", "Custom previews, backgrounds and padding, swipe to open, made from an app's menu."],
    ["Layout", "A style per folder", "Each folder can have its own colors, columns, rows and way of opening."],
    ["Layout", "Drawer your way", "Grid, list or pages, tabs, folders, a Work tab and a custom order you drag."],
    ["Layout", "Drawer dock", "A row of apps and folders over the drawer's tabs, shared or one per tab."],
    ["Layout", "Launcher styles", "An A-Z list or Search by index as the home screen itself.", "Beta"],
    ["Layout", "Feed and cards", "An optional page for your calendar, media, contacts and your own cards."],
    ["Layout", "Lock the layout", "Stop accidental drags on the home screen and in the drawer."],
    ["Layout", "Six-tap setup", "The first run sets up your home screen in six previewed choices."],
    ["Widgets", "Widget stacks", "Swipe between up to four widgets in one spot."],
    ["Widgets", "Clock widget", "Set its date format, font, size, alignment, opacity and gradient."],
    ["Widgets", "Calendar widget", "Your upcoming events on the home screen."],
    ["Widgets", "Blur panel", "A blurred panel to set other things on."],
    ["Widgets", "Widget style", "One page for color, blur, corners, padding, margin and scale."],
    ["Widgets", "Widget precision", "Widgets move and resize in parts of a cell, not only whole cells."],
    ["Gestures", "Home gestures", "Swipe, double tap, pinch and two fingers, each with its own action."],
    ["Gestures", "Icon gestures", "Swipe left, right, up or down on an icon, or double tap it."],
    ["Gestures", "Quick actions", "Flashlight, screenshot, camera, media controls and volume."],
    ["Gestures", "Tasker and friends", "Open search, the drawer and more through intent actions."],
    ["Find", "Search by index", "Tap a letter and see only the apps that start with it."],
    ["Find", "Alphabet bar", "Slide along the letters in the app drawer, on either side."],
    ["Find", "Search that acts", "Opens settings pages, sets timers and alarms, creates events, opens addresses."],
    ["Find", "Web results off", "Each search bar has its own switch that keeps its search on your phone."],
    ["Private", "No internet permission", "Nebula cannot go online. No ads, no tracking, no account."],
    ["Private", "No Google services", "Runs the same on a phone without Google Play Services."],
    ["Private", "Private apps", "Lock apps behind your fingerprint, face or PIN."],
    ["Private", "Hidden apps", "Keep apps out of the drawer until you ask for them."],
    ["Private", "Optional permissions", "Each one is asked for only by the feature that needs it."],
    ["Private", "Open source", "AGPL-3.0, with the source on GitHub."],
    ["Fast", "Compiled for first start", "Start-up code ships compiled ahead of time."],
    ["Fast", `${FACTS.apkMb} MB`, "Shrunk and optimized at build time."],
    ["Fast", "Quiet in the background", "No network or sync; services only for features you turn on."],
    ["Fast", "Cached icons", "Icons and shortcuts load off the main thread."],
    ["Yours to keep", "Backup and restore", "Your whole setup in one file, with automatic snapshots."],
    ["Yours to keep", "Bring your setup", "Import a Supernova backup, or the parts you pick of another launcher's."],
    ["Yours to keep", "Installs beside Supernova", "Both keep working, so trying Nebula costs nothing."],
    ["Yours to keep", `In ${FACTS.languages.length} languages`, `${FACTS.languages.join(", ")}.`]
];

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Arrow keys move along a row of radio buttons, as in any radio group.
function arrowKeys(buttons, onPick) {
    buttons.forEach((button, i) => button.addEventListener("keydown", (event) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = (i + step + buttons.length) % buttons.length;
        onPick(next);
        buttons[next].focus();
    }));
}

function checkOne(buttons, index) {
    buttons.forEach((button, j) => {
        button.setAttribute("aria-checked", String(index === j));
        button.tabIndex = index === j ? 0 : -1;
    });
}

// The hero steps through the finishes until the reader picks one, hovers or
// focuses the phone; with reduced motion it stays on the first.
function setUpHero() {
    const img = document.getElementById("hero-img");
    const dots = document.getElementById("hero-dots");
    const name = document.getElementById("hero-name");
    let current = 0;
    let timer = null;
    const stop = () => { clearInterval(timer); timer = null; };

    const buttons = HERO.map((shot, i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("role", "radio");
        button.setAttribute("aria-label", shot.name);
        button.addEventListener("click", () => { stop(); show(i); });
        dots.append(button);
        return button;
    });
    arrowKeys(buttons, (i) => { stop(); show(i); });

    function show(i) {
        current = i;
        img.src = `media/h_${HERO[i].n}.webp`;
        img.alt = `The home screen: ${HERO[i].name.toLowerCase()}`;
        name.textContent = HERO[i].name;
        checkOne(buttons, i);
    }

    show(0);
    if (reduceMotion) return;
    HERO.forEach(({ n }) => { new Image().src = `media/h_${n}.webp`; });
    timer = setInterval(() => show((current + 1) % HERO.length), 2600);
    const figure = img.closest("figure");
    figure.addEventListener("pointerenter", stop, { once: true });
    figure.addEventListener("focusin", stop, { once: true });
}

// A working model of the Theme page's preview. The state is plain data; one
// render() paints every sample from it, and Undo keeps the earlier states.
function setUpLivePreview() {
    const stage = document.getElementById("lp-stage");
    const form = document.getElementById("lp-controls");
    const now = document.getElementById("lp-now");
    const samples = [...stage.querySelectorAll(".lp-sample")];
    const groups = [...form.querySelectorAll(".seg")];
    const ranges = [...form.querySelectorAll('input[type="range"]')];
    const undoButton = document.getElementById("lp-undo");
    const copy = (value) => JSON.parse(JSON.stringify(value));

    let state = copy(LIVE_DEFAULT);
    const history = [];
    let lastChange = "";

    // Each change keeps the state before it, so Undo can step back.
    function change(edit, describe) {
        history.push(copy(state));
        if (history.length > 50) history.shift();
        edit(state);
        lastChange = describe;
        render();
    }

    function paint(sample, style, wall) {
        const tones = WALLS[wall];
        const base = style.bg === "glass" ? "#FFFFFF" : style.bg === "black" ? "#000000" : tones[style.bg];
        // Glass is a clear sheet with a light edge: a sixth of the opacity.
        const alpha = style.bg === "glass" ? style.opacity / 600 : style.opacity / 100;
        const hex = Math.round(alpha * 255).toString(16).padStart(2, "0");
        const blurPx = (style.blur / 100) * 32 * 0.5; // 0 to 32 dp, drawn at half size
        const edge = [0, 1, 2, 3.5][style.border];
        sample.style.backgroundColor = `${base}${hex}`;
        sample.style.backdropFilter = blurPx ? `blur(${blurPx}px)` : "none";
        sample.style.webkitBackdropFilter = sample.style.backdropFilter;
        sample.style.borderRadius = `${style.radius}px`;
        sample.style.boxShadow = [
            edge ? `inset 0 0 0 ${edge}px rgba(255, 255, 255, 0.55)` : "",
            style.bg === "glass" && !edge ? "inset 0 0 0 1px rgba(255, 255, 255, 0.35)" : ""
        ].filter(Boolean).join(", ") || "none";
        sample.style.setProperty("--accent", tones.accent);
    }

    function render() {
        const style = state[state.surface];
        stage.style.backgroundImage = `url(media/wall_${state.wall}.webp)`;
        samples.forEach((sample) => {
            const key = sample.dataset.surface;
            paint(sample, state[key], state.wall);
            sample.setAttribute("aria-pressed", String(key === state.surface));
            sample.setAttribute("aria-label", `${SURFACE_NAMES[key]}: edit its style`);
        });
        groups.forEach((group) => {
            const key = group.dataset.key;
            const value = key === "surface" || key === "wall" ? state[key] : style[key];
            const buttons = [...group.querySelectorAll("button")];
            checkOne(buttons, buttons.findIndex((b) => b.dataset.value === String(value)));
        });
        form.querySelectorAll(".swatchy i").forEach((dot) => {
            const value = dot.parentElement.dataset.value;
            dot.style.background = value === "glass" ? "rgba(255,255,255,0.25)" : value === "black" ? "#000" : WALLS[state.wall][value];
        });
        ranges.forEach((range) => {
            range.value = style[range.dataset.key];
            const unit = range.dataset.key === "radius" ? " dp" : "%";
            document.getElementById(`out-${range.dataset.key}`).textContent = `${style[range.dataset.key]}${unit}`;
        });
        now.textContent = lastChange || `Editing ${SURFACE_NAMES[state.surface]}`;
        undoButton.disabled = history.length === 0;
    }

    function pickSurface(surface) {
        if (state.surface === surface) return;
        state.surface = surface; // choosing what to edit is not a change to undo
        lastChange = "";
        render();
    }

    samples.forEach((sample) => sample.addEventListener("click", () => pickSurface(sample.dataset.surface)));

    groups.forEach((group) => {
        const key = group.dataset.key;
        const buttons = [...group.querySelectorAll("button")];
        const pick = (i) => {
            const value = buttons[i].dataset.value;
            if (key === "surface") return pickSurface(value);
            if (key === "wall") return change((s) => { s.wall = value; }, `Wallpaper: ${value}`);
            const name = SURFACE_NAMES[state.surface];
            if (key === "bg") return change((s) => { s[s.surface].bg = value; }, `${name} · Background ${BG_NAMES[value]}`);
            if (key === "border") return change((s) => { s[s.surface].border = Number(value); }, `${name} · Border ${BORDER_NAMES[value]}`);
        };
        buttons.forEach((button, i) => button.addEventListener("click", () => pick(i)));
        arrowKeys(buttons, pick);
    });

    // A slider records one undo step per drag, not one per pixel.
    ranges.forEach((range) => {
        const key = range.dataset.key;
        const label = { opacity: "Opacity", blur: "Blur", radius: "Corner radius" }[key];
        let dragging = false;
        range.addEventListener("input", () => {
            const value = Number(range.value);
            const describe = `${SURFACE_NAMES[state.surface]} · ${label} ${value}${key === "radius" ? " dp" : "%"}`;
            if (!dragging) { dragging = true; change((s) => { s[s.surface][key] = value; }, describe); return; }
            state[state.surface][key] = value;
            lastChange = describe;
            render();
        });
        range.addEventListener("change", () => { dragging = false; });
    });

    undoButton.addEventListener("click", () => {
        if (!history.length) return;
        const surface = state.surface;
        state = history.pop();
        state.surface = surface;
        lastChange = "Undone";
        render();
    });
    document.getElementById("lp-reset").addEventListener("click", () => {
        change((s) => {
            const surface = s.surface;
            Object.assign(s, copy(LIVE_DEFAULT));
            s.surface = surface;
        }, "Reset to the defaults");
    });

    render();
}

// Materials: grouped choices, and the three screens in that finish.
function setUpLooks() {
    const holder = document.getElementById("looks");
    const trio = document.querySelector(".trio");
    const shots = {
        home: document.getElementById("pv-home"),
        drawer: document.getElementById("pv-drawer"),
        index: document.getElementById("pv-index")
    };
    const about = document.getElementById("pv-about");
    const row = document.createElement("div");
    row.className = "picker";
    row.setAttribute("role", "radiogroup");
    row.setAttribute("aria-label", "Material");
    holder.append(row);

    let lastGroup = "";
    const buttons = LOOKS.map((look, i) => {
        if (look.group !== lastGroup) {
            const head = document.createElement("span");
            head.className = "picker-group";
            head.textContent = look.group;
            head.setAttribute("aria-hidden", "true");
            row.append(head);
            lastGroup = look.group;
        }
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("role", "radio");
        button.setAttribute("aria-label", `${look.group}: ${look.name}`);
        button.textContent = look.name;
        button.addEventListener("click", () => pick(i, true));
        row.append(button);
        return button;
    });
    arrowKeys(buttons, (i) => pick(i, true));

    function pick(i, swap) {
        const look = LOOKS[i];
        checkOne(buttons, i);
        const show = () => {
            shots.home.src = `media/h_${look.n}.webp`;
            shots.drawer.src = `media/d_${look.n}.webp`;
            shots.index.src = `media/x_${look.n}.webp`;
            const finish = `${look.group.toLowerCase()}, ${look.name.toLowerCase()}`;
            shots.home.alt = `The home screen in ${finish}`;
            shots.drawer.alt = `The app drawer in ${finish}`;
            shots.index.alt = `Search by index in ${finish}`;
            about.textContent = look.about;
        };
        if (!swap) return show();
        trio.classList.add("swapping");
        show();
        Promise.all(Object.values(shots).map((img) => img.decode().catch(() => {}))).then(() => trio.classList.remove("swapping"));
    }

    pick(FIRST_LOOK, false);
    // The rest load while the reader looks at the first, so a tap swaps at once.
    const warm = () => LOOKS.forEach(({ n }) => ["h", "d", "x"].forEach((k) => { new Image().src = `media/${k}_${n}.webp`; }));
    new IntersectionObserver((entries, observer) => {
        if (entries.some((e) => e.isIntersecting)) { warm(); observer.disconnect(); }
    }, { rootMargin: "600px" }).observe(trio);
}

function setUpTabs() {
    const tabs = [...document.querySelectorAll('.tabs [role="tab"]')];
    const select = (tab) => {
        tabs.forEach((t) => {
            const on = t === tab;
            t.setAttribute("aria-selected", String(on));
            t.tabIndex = on ? 0 : -1;
            document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
        });
    };
    tabs.forEach((tab, i) => {
        tab.addEventListener("click", () => select(tab));
        tab.addEventListener("keydown", (event) => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
            if (!step) return;
            const next = tabs[(i + step + tabs.length) % tabs.length];
            select(next);
            next.focus();
        });
    });
}

// The feature list, and chips that narrow it to one kind.
function setUpFeatures() {
    const chips = document.getElementById("chips");
    const list = document.getElementById("feat");
    const kinds = ["All", ...new Set(FEATURES.map(([kind]) => kind))];

    const rows = FEATURES.map(([kind, name, what, tag]) => {
        const row = document.createElement("li");
        const title = document.createElement("b");
        title.textContent = name;
        if (tag) {
            const mark = document.createElement("em");
            mark.textContent = tag;
            title.append(mark);
        }
        const text = document.createElement("span");
        text.textContent = what;
        row.append(title, text);
        list.append(row);
        return { kind, row };
    });

    const buttons = kinds.map((kind) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("role", "radio");
        const small = document.createElement("small");
        small.textContent = kind === "All" ? rows.length : rows.filter((r) => r.kind === kind).length;
        button.append(kind, small);
        button.addEventListener("click", () => pick(kind));
        chips.append(button);
        return button;
    });

    function pick(kind) {
        buttons.forEach((button, i) => button.setAttribute("aria-checked", String(kinds[i] === kind)));
        rows.forEach((r) => { r.row.hidden = kind !== "All" && r.kind !== kind; });
    }
    pick("All");
}

// Clips play while on screen. With reduced motion they wait for a tap, with
// the player's own controls.
function setUpVideos() {
    const videos = document.querySelectorAll("video[data-auto]");
    if (reduceMotion) {
        videos.forEach((video) => { video.controls = true; video.preload = "none"; });
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
            if (isIntersecting) target.play().catch(() => { target.controls = true; });
            else target.pause();
        });
    }, { threshold: 0.35 });
    videos.forEach((video) => observer.observe(video));
}

function setUpRail() {
    const links = [...document.querySelectorAll(".rail a")];
    const sections = links.map((a) => document.querySelector(a.getAttribute("href")));
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            links.forEach((a, i) => {
                if (sections[i] === entry.target) a.setAttribute("aria-current", "location");
                else a.removeAttribute("aria-current");
            });
        });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => s && observer.observe(s));
}

setUpHero();
setUpLivePreview();
setUpLooks();
setUpTabs();
setUpFeatures();
setUpVideos();
setUpRail();
