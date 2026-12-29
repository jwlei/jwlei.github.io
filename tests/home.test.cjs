// The home page's design rules, checked without a browser: node --test tests/home.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");
const html = read("index.html");
const css = read("css/home.css");
const script = read("js/scripts.js");
const markup = html.slice(html.indexOf("<body>"));
const cards = [...markup.matchAll(/<(li|article) class="card [^>]*id="([^"]+)"[\s\S]*?<\/\1>\n(?= *(?:<li class="card|<\/ul>|<\/div>))/g)].map(([source, , id]) => ({ id, source }));

test("the projects stand in the agreed order, Nebula first", () => {
    assert.deepEqual(cards.map((card) => card.id.replace("project-", "")), [
        "nebula-launcher", "gen-center", "playbridge", "norwegian-tycoon", "deepfield",
        "radial-queue", "ezbuild", "immersivehud", "markitdown-web", "local-llm-host", "projects-start-page", "wildlife-detection",
        "hivemind", "breachline",
    ]);
});

test("every card shows its language bar and opens its own window", () => {
    for (const { id, source } of cards) {
        assert.equal(source.split('class="lang-bar"').length, 2, `${id}: one language bar`);
        assert.match(source, /class="lang-legend"><li/, `${id}: the bar in words`);
        assert.ok(source.includes('class="card-picture'), `${id}: a picture for the window to grow from`);
        const target = source.match(/commandfor="([^"]+)"/)[1];
        assert.match(markup, new RegExp(`<dialog class="project-dialog[^>]*id="${target}"[^>]*data-card="${id}"`), id);
    }
});

test("corners are slightly rounded: one of three small sizes, never a pill or a circle", () => {
    const sizes = [...css.matchAll(/--radius[\w-]*: (\d+)px/g)].map((match) => Number(match[1]));
    assert.equal(sizes.length, 3);
    for (const size of sizes) assert.ok(size >= 2 && size <= 10, `${size}px`);
    for (const [, value] of css.matchAll(/border-radius: ([^;]+);/g)) assert.match(value, /^var\(--radius(-control|-small)?\)$/);
    assert.doesNotMatch(markup, /border-radius/);
});

test("the language switch is in the top bar, with one language chosen", () => {
    const bar = markup.match(/<header class="topbar[\s\S]*?<\/header>/)[0];
    assert.equal(bar.split('class="language-switcher"').length, 3);
    assert.equal(bar.split('aria-pressed="true"').length, 2);
});

test("the hero has name, title, position with logo, GitHub and LinkedIn, and no CV", () => {
    const hero = markup.slice(markup.indexOf('<div class="me">'), markup.indexOf("<article"));
    for (const part of ["<h1", "job-title", "employer-5-job", "hansen.png", "github.com/jwlei", "linkedin.com/in/jleiros"]) assert.ok(hero.includes(part), part);
    assert.doesNotMatch(html + script, /\bCV\b|cv_/);
});

test("ids are unique, headings skip no level, and local files and anchors exist", () => {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length);
    let last = 0;
    for (const [, level] of markup.matchAll(/<h([1-6])/g)) {
        assert.ok(level <= last + 1, `h${last} then h${level}`);
        last = Number(level);
    }
    for (const [, url] of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) {
        if (/^https?:|^\/deepfield\/$/.test(url)) continue;   // Deep Field is served from its own repo
        if (url.startsWith("#")) assert.ok(ids.includes(url.slice(1)), url);
        else assert.ok(fs.existsSync(path.join(root, url)), url);
    }
    for (const image of html.match(/<img [^>]*>/g)) assert.match(image, / alt="[^"]*" width="\d+" height="\d+"/);
});

test("every text exists in both languages", () => {
    const keys = new Set([...html.matchAll(/i18n-[\w-]+="([^"]+)"/g)].map((match) => match[1]));
    for (const language of ["en", "no"]) {
        const texts = JSON.parse(read(`language/${language}.json`));
        assert.deepEqual([...keys].filter((key) => typeof texts[key] !== "string"), [], language);
    }
});

const luminance = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
};

test("text reaches 7:1 on the page, on cards and on filled surfaces, and cards stand out from the page", () => {
    const colour = Object.fromEntries([...css.matchAll(/--(bg|raised|edge|fill|ink|soft|accent): (#\w{6})/g)].map((match) => [match[1], match[2]]));
    const tones = [...css.matchAll(/--tone: (#\w{6})/g)].map((match) => match[1]);
    assert.equal(tones.length, 5);
    for (const surface of [colour.bg, colour.raised]) {
        for (const text of [colour.ink, colour.soft, colour.accent, ...tones]) assert.ok(ratio(text, surface) >= 7, `${text} on ${surface}`);
    }
    assert.ok(ratio(colour.ink, colour.fill) >= 7);
    assert.ok(ratio(colour.bg, colour.accent) >= 7);
    assert.ok(ratio(colour.raised, colour.bg) >= 1.2);
});

test("everything that moves waits for prefers-reduced-motion: no-preference", () => {
    const still = css.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/, "");
    assert.doesNotMatch(still, /\b(transition|animation|scroll-behavior|translate|scale)(-[\w-]+)?:/);
});

test("a project window has no entrance animation that could play again after its picture has morphed", () => {
    for (const [, body] of css.matchAll(/\.project-dialog[^{},]*\{([^{}]*)\}/g)) assert.doesNotMatch(body, /\banimation/);
    assert.match(css, /\.vt \.project-dialog,\s*\.vt \.project-dialog::backdrop \{ transition: none; \}/);
});
