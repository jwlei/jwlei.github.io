// The Nebula page's loading animation, checked without a browser: node --test tests/nebula.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8").replace(/\r\n/g, "\n");
const css = read("nebula/nebula.css");
const home = read("css/home.css");
const MOTION = /@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/;
const keyframes = (source) => Object.fromEntries([...source.matchAll(/@keyframes (intro-[\w-]+) (.+)/g)].map(([, name, body]) => [name, body]));

test("the Nebula page loads with the home page's animations", () => {
    const nebula = keyframes(css);
    const shared = Object.entries(keyframes(home));
    assert.ok(shared.length > 0);
    for (const [name, body] of shared) assert.equal(nebula[name], body, name);
    for (const [, name] of css.matchAll(/animation: (intro-[\w-]+)/g)) assert.ok(nebula[name], `${name} is defined`);
});

test("nothing loads with motion for readers who asked for less", () => {
    assert.match(css, MOTION);
    assert.doesNotMatch(css.replace(MOTION, ""), /animation(-[\w-]+)?:/);
});

test("the rail only fades: a moving entrance would replace the transform that centres it", () => {
    assert.match(css, /\.rail \{ animation: intro-fade /);
    assert.doesNotMatch(keyframes(css)["intro-fade"], /transform/);
});
