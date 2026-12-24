// Nebula's page: the language, the hero stepping through six setups, the preset
// picker with its wallpaper switch, the customization tabs, a working model of
// the Theme page's live preview, the feature list, videos that play only while
// in view, and the contents rail.

// What changes with each release. The release skill updates these lines and
// every element marked data-fact in index.html, so the two always agree.
const FACTS = {
    version: "0.3.6.1",
    apkMb: "8.2",
    languages: ["English", "German", "Greek", "Spanish", "French", "Italian", "Japanese", "Norwegian", "Polish", "Portuguese (Brazil)", "Russian", "Turkish", "Chinese (Simplified)"]
};

// The hero's phone: six setups that differ in wallpaper, layout and icons.
// file names media/<file>.webp; key is the caption's i18n key (key + "-alt" its alt text).
const HERO = [
    { file: "h_widgets", key: "nebula-hero-widgets" },
    { file: "h_tinted", key: "nebula-hero-tinted" },
    { file: "n_gradient_home", key: "nebula-hero-gradient" },
    { file: "l_minimal", key: "nebula-hero-minimal" },
    { file: "p_arcticons", key: "nebula-hero-pack" },
    { file: "l_dock3", key: "nebula-hero-dock3" }
];

// The seven presets, in the app's order. Each names media/h_<preset>.webp (home),
// d_<preset>.webp (app drawer) and x_<preset>.webp (Search by index), shot on the
// night wallpaper; the buttons in index.html carry the same keys.
const PRESETS = ["nebula", "clear_blur", "material_solid", "material_blur", "black_graphite", "graphite_glass", "clear_glass"];

// The wallpapers the presets are also shot on, whose files are in media/:
// h_<preset>_<wall>.webp, d_<preset>_<wall>.webp and x_<preset>_<wall>.webp.
// The picker shows the first one's shots, and with two or more a switch between
// them. Empty, it shows the night shots and no switch. List a wallpaper only once
// all 21 of its files are in media/ (copy_to_site.sh says which are missing).
const PRESET_WALLS = ["green", "red"];

// The live preview's wallpapers, each with the tones Material You takes from it
// (read off the 18 December captures): neutral and tonal surfaces,
// and the accent for the dots.
const WALLS = {
    night: { neutral: "#2C3137", tonal: "#3B4857", accent: "#9FCAFC" },
    teal: { neutral: "#293234", tonal: "#334B4F", accent: "#82D3E3" },
    crimson: { neutral: "#362E35", tonal: "#524153", accent: "#EAB5EE" },
    dusk: { neutral: "#2F3038", tonal: "#424659", accent: "#B6C4FF" },
    dawn: { neutral: "#3B2D28", tonal: "#5D4035", accent: "#FFB599" }
};
const LIVE_DEFAULT = {
    wall: "night",
    surface: "bars",
    bars: { bg: "neutral", opacity: 85, blur: 0, border: 0, radius: 32 },
    windows: { bg: "neutral", opacity: 92, blur: 0, border: 0, radius: 20 },
    panels: { bg: "tonal", opacity: 40, blur: 45, border: 1, radius: 24 }
};

// The page's languages: English is the HTML itself, Norwegian is ?lang=no, as on
// the rest of jleiros.com. Language names in FACTS are English; these codes let
// the browser name them in Norwegian.
const LOCALES = { en: "en-GB", no: "nb-NO" };
const LANGUAGE_CODES = {
    English: "en", German: "de", Spanish: "es", French: "fr", Italian: "it", Polish: "pl",
    "Portuguese (Brazil)": "pt-BR", Russian: "ru", "Chinese (Simplified)": "zh-Hans", Dutch: "nl",
    Swedish: "sv", Norwegian: "nb", Danish: "da", Finnish: "fi", Japanese: "ja", Korean: "ko",
    Turkish: "tr", Ukrainian: "uk", Czech: "cs"
};

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------------------------------------------------------------------------
// Language
// ---------------------------------------------------------------------------

let locale = "en";
let strings = {};
// The English of every key, read from the page before anything is translated:
// English needs no download, and a key missing from a file falls back to it.
const english = {};
const onLocale = [];

const t = (key) => strings[key] ?? english[key] ?? key;
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "");

const ATTRIBUTES = [["i18n-content", "content"], ["i18n-aria-label", "aria-label"], ["i18n-alt", "alt"]];

function readEnglish() {
    document.querySelectorAll("[i18n-key]").forEach((el) => {
        english[el.getAttribute("i18n-key")] ??= el.textContent.trim().replace(/\s+/g, " ");
    });
    ATTRIBUTES.forEach(([marker, attribute]) => document.querySelectorAll(`[${marker}]`).forEach((el) => {
        english[el.getAttribute(marker)] ??= el.getAttribute(attribute);
    }));
}

function translatePage() {
    document.querySelectorAll("[i18n-key]").forEach((el) => { el.textContent = t(el.getAttribute("i18n-key")); });
    ATTRIBUTES.forEach(([marker, attribute]) => document.querySelectorAll(`[${marker}]`).forEach((el) => {
        el.setAttribute(attribute, t(el.getAttribute(marker)));
    }));
}

// The facts in this language: "6,9" and Norwegian language names in Norwegian.
function renderFacts() {
    const tag = LOCALES[locale];
    const names = FACTS.languages.map((name) => {
        if (locale === "en" || !LANGUAGE_CODES[name]) return name;
        try { return new Intl.DisplayNames([tag], { type: "language" }).of(LANGUAGE_CODES[name]) || name; } catch { return name; }
    });
    const list = typeof Intl.ListFormat === "function"
        ? new Intl.ListFormat(tag, { type: "conjunction" }).format(names)
        : names.join(", ");
    const values = {
        version: FACTS.version,
        "apk-mb": locale === "en" ? FACTS.apkMb : FACTS.apkMb.replace(".", ","),
        languages: list,
        "language-count": String(FACTS.languages.length)
    };
    document.querySelectorAll("[data-fact]").forEach((el) => {
        const value = values[el.dataset.fact];
        if (value !== undefined) el.textContent = value;
    });
}

async function setLocale(next, first) {
    if (!(next in LOCALES)) next = "en";
    if (next === "en" && first) {
        strings = {};
    } else {
        try {
            const response = await fetch(`/language/${next}.json`);
            if (!response.ok) throw new Error(`${next}.json: ${response.status}`);
            strings = await response.json();
        } catch (error) {
            console.error(error);
            if (next !== "en") return; // stay in the language the page is in
            strings = {};
        }
    }
    locale = next;
    document.documentElement.lang = next === "no" ? "nb" : "en";
    document.querySelectorAll(".language-switcher").forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.locale === next));
    });
    const url = new URL(location.href);
    if (next === "en") url.searchParams.delete("lang"); else url.searchParams.set("lang", next);
    history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    const canonical = `${url.origin}${url.pathname}${next === "en" ? "" : `?lang=${next}`}`;
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", canonical);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", canonical);
    translatePage();
    renderFacts();
    onLocale.forEach((redraw) => redraw());
}

function setUpLanguage() {
    readEnglish();
    document.querySelectorAll(".language-switcher").forEach((button) => {
        button.addEventListener("click", () => {
            if (button.dataset.locale !== locale) setLocale(button.dataset.locale, false);
        });
    });
    const asked = new URLSearchParams(location.search).get("lang");
    setLocale(asked === "no" ? "no" : "en", true)
        .finally(() => document.documentElement.classList.remove("i18n-pending"));
}

// ---------------------------------------------------------------------------
// Widgets of the page
// ---------------------------------------------------------------------------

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

// The hero steps through the setups until the reader picks one, hovers or
// focuses the phone; with reduced motion it stays on the first.
function setUpHero() {
    const img = document.getElementById("hero-img");
    const picks = document.getElementById("hero-picks");
    const name = document.getElementById("hero-name");
    let current = 0;
    let timer = null;
    const stop = () => { clearInterval(timer); timer = null; };

    const buttons = HERO.map((shot, i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("role", "radio");
        button.setAttribute("i18n-aria-label", shot.key);
        button.setAttribute("aria-label", t(shot.key));
        const thumb = document.createElement("img");
        thumb.src = `media/${shot.file}.webp`;
        thumb.alt = "";
        thumb.width = 540;
        thumb.height = 1212;
        button.append(thumb);
        button.addEventListener("click", () => { stop(); show(i); });
        picks.append(button);
        return button;
    });
    arrowKeys(buttons, (i) => { stop(); show(i); });

    function show(i) {
        current = i;
        const { file, key } = HERO[i];
        img.src = `media/${file}.webp`;
        img.setAttribute("i18n-alt", `${key}-alt`);
        img.alt = t(`${key}-alt`);
        name.setAttribute("i18n-key", key);
        name.textContent = t(key);
        checkOne(buttons, i);
    }

    show(0);
    if (reduceMotion) return;
    timer = setInterval(() => show((current + 1) % HERO.length), 3200);
    [img.closest("figure"), picks].forEach((el) => {
        el.addEventListener("pointerenter", stop, { once: true });
        el.addEventListener("focusin", stop, { once: true });
    });
}

// The presets: the home screen, app drawer and Search by index in the one
// picked, on the first wallpaper in PRESET_WALLS or the one picked in its switch.
function setUpPresets() {
    const buttons = [...document.querySelectorAll("#presets [data-k]")];
    const shown = {
        h: { img: document.getElementById("pv-home"), alt: "home" },
        d: { img: document.getElementById("pv-drawer"), alt: "drawer" },
        x: { img: document.getElementById("pv-index"), alt: "index" }
    };
    const about = document.getElementById("pv-about");
    const shots = document.getElementById("pv-shots");
    const walls = PRESET_WALLS;
    let preset = 0;
    let wall = walls[0] || "";

    const wallButtons = [...document.querySelectorAll("#wall-switch [data-wall]")];
    const shownWalls = wallButtons.filter((b) => walls.includes(b.dataset.wall));
    wallButtons.forEach((b) => { b.hidden = !walls.includes(b.dataset.wall); });
    document.getElementById("wall-switch").hidden = shownWalls.length < 2;

    const file = (kind, k, w = wall) => `media/${kind}_${k}${w ? `_${w}` : ""}.webp`;

    function show(swap) {
        const k = PRESETS[preset];
        const values = { preset: t(`nebula-preset-${k}`), wall: wall ? t(`nebula-pv-${wall}-word`) : "" };
        checkOne(buttons, preset);
        checkOne(shownWalls, shownWalls.findIndex((b) => b.dataset.wall === wall));
        if (swap) shots.classList.add("swapping");
        Object.entries(shown).forEach(([kind, { img, alt }]) => {
            img.src = file(kind, k);
            img.alt = fill(t(`nebula-pv-${alt}-alt${wall ? "-wall" : ""}`), values);
        });
        about.setAttribute("i18n-key", `nebula-preset-${k}-about`);
        about.textContent = t(`nebula-preset-${k}-about`);
        const imgs = Object.values(shown).map(({ img }) => img);
        if (swap) Promise.all(imgs.map((img) => img.decode().catch(() => {}))).then(() => shots.classList.remove("swapping"));
    }

    const pickPreset = (i) => { preset = i; show(true); };
    buttons.forEach((button, i) => button.addEventListener("click", () => pickPreset(i)));
    arrowKeys(buttons, pickPreset);
    const pickWall = (i) => { wall = shownWalls[i].dataset.wall; show(true); };
    shownWalls.forEach((button, i) => button.addEventListener("click", () => pickWall(i)));
    arrowKeys(shownWalls, pickWall);
    onLocale.push(() => show(false));

    show(false);
    // The other presets load while the reader looks at the first, so a tap swaps at once.
    const warm = () => PRESETS.forEach((k) => Object.keys(shown).forEach((kind) => {
        (walls.length ? walls : [""]).forEach((w) => { new Image().src = file(kind, k, w); });
    }));
    new IntersectionObserver((entries, observer) => {
        if (entries.some((e) => e.isIntersecting)) { warm(); observer.disconnect(); }
    }, { rootMargin: "600px" }).observe(shots);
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
    // Old links to #widgets (the README has one) land on the Widgets tab, open.
    const openWidgets = () => {
        if (location.hash !== "#widgets") return;
        select(document.getElementById("t-widgets"));
        document.getElementById("widgets").scrollIntoView({ block: "center" });
    };
    addEventListener("hashchange", openWidgets);
    openWidgets();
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
    // Names are read from the controls, so they are always in the page's language.
    const nameOf = (key, value) => {
        const button = form.querySelector(`[data-key="${key}"] [data-value="${value}"]`);
        return key === "wall" ? button.getAttribute("aria-label") : button.textContent.trim();
    };
    const labelOf = (key) => form.querySelector(`label[for="lp-${key}"] span`).textContent.trim();
    const unit = (key) => key === "radius" ? " dp" : locale === "no" ? " %" : "%";

    let state = copy(LIVE_DEFAULT);
    const history = [];
    // What the line above the controls says, kept as a function so it can be
    // said again in another language.
    let lastChange = null;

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
            sample.setAttribute("aria-label", fill(t("nebula-lp-edit-surface"), { surface: nameOf("surface", key) }));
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
            const key = range.dataset.key;
            range.value = style[key];
            document.getElementById(`out-${key}`).textContent = `${style[key]}${unit(key)}`;
        });
        now.textContent = lastChange ? lastChange() : fill(t("nebula-lp-editing"), { surface: nameOf("surface", state.surface) });
        undoButton.disabled = history.length === 0;
    }

    function pickSurface(surface) {
        if (state.surface === surface) return;
        state.surface = surface; // choosing what to edit is not a change to undo
        lastChange = null;
        render();
    }

    samples.forEach((sample) => sample.addEventListener("click", () => pickSurface(sample.dataset.surface)));

    groups.forEach((group) => {
        const key = group.dataset.key;
        const buttons = [...group.querySelectorAll("button")];
        const pick = (i) => {
            const value = buttons[i].dataset.value;
            const surface = state.surface;
            if (key === "surface") return pickSurface(value);
            if (key === "wall") return change((s) => { s.wall = value; }, () => nameOf("wall", value));
            const said = () => `${nameOf("surface", surface)} · ${nameOf(key, value)}`;
            if (key === "bg") return change((s) => { s[s.surface].bg = value; }, said);
            if (key === "border") return change((s) => { s[s.surface].border = Number(value); }, said);
        };
        buttons.forEach((button, i) => button.addEventListener("click", () => pick(i)));
        arrowKeys(buttons, pick);
    });

    // A slider records one undo step per drag, not one per pixel.
    ranges.forEach((range) => {
        const key = range.dataset.key;
        let dragging = false;
        range.addEventListener("input", () => {
            const value = Number(range.value);
            const surface = state.surface;
            const describe = () => `${nameOf("surface", surface)} · ${labelOf(key)} ${value}${unit(key)}`;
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
        lastChange = () => t("nebula-lp-undone");
        render();
    });
    document.getElementById("lp-reset").addEventListener("click", () => {
        change((s) => {
            const surface = s.surface;
            Object.assign(s, copy(LIVE_DEFAULT));
            s.surface = surface;
        }, () => t("nebula-lp-reset-done"));
    });

    onLocale.push(render);
    render();
}

// The feature list is in index.html, one row per feature with its kind in
// data-kind. Chips, in the order the kinds first appear, narrow it to one kind.
function setUpFeatures() {
    const chips = document.getElementById("chips");
    const rows = [...document.querySelectorAll("#feat > li")].map((row) => ({ kind: row.dataset.kind, row }));
    const kinds = ["all", ...new Set(rows.map((r) => r.kind))];

    const buttons = kinds.map((kind) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("role", "radio");
        const label = document.createElement("span");
        label.setAttribute("i18n-key", `nebula-kind-${kind}`);
        label.textContent = t(`nebula-kind-${kind}`);
        const small = document.createElement("small");
        small.textContent = kind === "all" ? rows.length : rows.filter((r) => r.kind === kind).length;
        button.append(label, small);
        chips.append(button);
        return button;
    });

    function pick(i) {
        checkOne(buttons, i);
        rows.forEach((r) => { r.row.hidden = i !== 0 && r.kind !== kinds[i]; });
    }
    buttons.forEach((button, i) => button.addEventListener("click", () => pick(i)));
    arrowKeys(buttons, pick);
    pick(0);
}

// Clips play while on screen, muted, with the player's own controls to stop
// them. With reduced motion they wait for a tap. The long first-run clip never
// starts by itself.
function setUpVideos() {
    if (reduceMotion) return;
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
            if (isIntersecting) target.play().catch(() => {});
            else target.pause();
        });
    }, { threshold: 0.35 });
    document.querySelectorAll("video[data-auto]").forEach((video) => observer.observe(video));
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

setUpLanguage();
setUpHero();
setUpPresets();
setUpTabs();
setUpLivePreview();
setUpFeatures();
setUpVideos();
setUpRail();
