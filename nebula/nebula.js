// Nebula's gallery: the preset picker, the customization tabs, videos that
// play only while in view, and the alphabet rail following the reader.

// Presets in the order the launcher offers them. n is the screenshot number
// (media/h_n, d_n, x_n); dot is a swatch of the look.
const PRESETS = [
    { name: "Pure black", n: 1, dot: "#000000", about: "True black surfaces with a thin border: the screen stays dark on an OLED phone." },
    { name: "Black and graphite", n: 2, dot: "#151515", about: "Black panels and dark graphite windows, without the borders." },
    { name: "Material solid", n: 3, dot: "#3A3550", about: "Solid surfaces in your phone's Material You tones." },
    { name: "Material tonal", n: 4, dot: "#5B4CB0", about: "Stronger tones of your Material You color on the search bar and windows." },
    { name: "Nebula deep space", n: 5, dot: "#1D1347", about: "Nebula's own look: deep violet with a pink accent." },
    { name: "Material haze", n: 6, dot: "#4B3F6B", about: "Your Material You tones, half see-through, over blur." },
    { name: "Clear glass", n: 7, dot: "rgba(255,255,255,0.25)", about: "Clear glass icons and panels with a fine light edge." },
    { name: "Smoked glass", n: 8, dot: "#2A2D38", about: "Dark tinted glass over a light blur." },
    { name: "White frost", n: 9, dot: "#C9CCD6", about: "Frosted glass, heavily blurred, light by day and slate by night." },
    { name: "Soft blur", n: 10, dot: "#7A64C8", about: "The wallpaper itself softened, with light tints of your color on it." },
    { name: "High contrast", n: 11, dot: "#FFFFFF", about: "Solid black and white with bold borders, for reading at a glance." }
];
const FIRST = 4; // Nebula deep space

function setUpPresets() {
    const picker = document.querySelector(".picker");
    const trio = document.querySelector(".trio");
    const shots = {
        home: document.getElementById("pv-home"),
        drawer: document.getElementById("pv-drawer"),
        index: document.getElementById("pv-index")
    };
    const about = document.getElementById("pv-about");
    const buttons = PRESETS.map((preset, i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("role", "radio");
        const dot = document.createElement("span");
        dot.className = "dot";
        dot.style.setProperty("--d", preset.dot);
        button.append(dot, preset.name);
        button.addEventListener("click", () => pick(i, true));
        button.addEventListener("keydown", (event) => {
            const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
            if (!step) return;
            event.preventDefault();
            const next = (i + step + PRESETS.length) % PRESETS.length;
            pick(next, true);
            buttons[next].focus();
        });
        picker.append(button);
        return button;
    });

    function pick(i, swap) {
        const preset = PRESETS[i];
        buttons.forEach((button, j) => {
            button.setAttribute("aria-checked", String(i === j));
            button.tabIndex = i === j ? 0 : -1;
        });
        const show = () => {
            shots.home.src = `media/h_${preset.n}.webp`;
            shots.drawer.src = `media/d_${preset.n}.webp`;
            shots.index.src = `media/x_${preset.n}.webp`;
            shots.home.alt = `The home screen in the ${preset.name} preset`;
            shots.drawer.alt = `The app drawer in the ${preset.name} preset`;
            shots.index.alt = `Search by index in the ${preset.name} preset`;
            about.textContent = preset.about;
        };
        if (!swap) return show();
        trio.classList.add("swapping");
        const images = Object.values(shots);
        show();
        Promise.all(images.map((img) => img.decode().catch(() => {}))).then(() => trio.classList.remove("swapping"));
    }

    pick(FIRST, false);
    // The rest load while the reader looks at the first, so a tap swaps at once.
    const warm = () => PRESETS.forEach(({ n }) => ["h", "d", "x"].forEach((k) => { new Image().src = `media/${k}_${n}.webp`; }));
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

// Clips play while on screen. With reduced motion they wait for a tap, with
// the player's own controls.
function setUpVideos() {
    const videos = document.querySelectorAll("video[data-auto]");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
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
            links.forEach((a, i) => a.setAttribute("aria-current", String(sections[i] === entry.target)));
        });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => s && observer.observe(s));
}

setUpPresets();
setUpTabs();
setUpVideos();
setUpRail();
