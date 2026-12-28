// What search engines read, checked without a browser: node --test tests/seo.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const SITE = "https://www.jleiros.com";
const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");
const decode = (text) => text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const squash = (text) => text.trim().replace(/\s+/g, " ");

const PAGES = ["", "nebula/", "nebula/features/", "nebula/guide/", "breachline/", "hivemind/"];
const TRANSLATED = ["", "nebula/", "nebula/features/"];
const html = (page) => read(`${page}index.html`);

for (const page of TRANSLATED) {
    test(`/${page}: the English in the HTML is the English in language/en.json`, () => {
        const en = JSON.parse(read("language/en.json"));
        const source = html(page);
        const wrong = [];
        for (const [, , key, text] of source.matchAll(/<(\w+)\b[^>]*\bi18n-key="([^"]+)"[^>]*>([^<]*)<\/\1>/g)) {
            if (squash(decode(text)) !== squash(en[key] ?? "(no such key)")) wrong.push(key);
        }
        for (const [tag] of source.matchAll(/<[a-z][^>]*\bi18n-(?!key)[^>]*>/g)) {
            for (const [, attribute, key] of tag.matchAll(/i18n-(content|aria-label|aria-roledescription|alt)="([^"]+)"/g)) {
                const value = tag.match(new RegExp(`(?<![\\w-])${attribute}="([^"]*)"`));
                if (decode(value?.[1] ?? "") !== en[key]) wrong.push(`${attribute}: ${key}`);
            }
        }
        assert.deepEqual(wrong, []);
    });
}

for (const page of PAGES) {
    test(`/${page}: title, description, canonical, share picture and structured data`, () => {
        const source = html(page);
        const url = `${SITE}/${page}`;
        const count = (pattern) => [...source.matchAll(pattern)].length;
        assert.equal(count(/<title[ >]/g), 1);
        assert.equal(count(/<meta name="description" content="[^"]{50,}"/g), 1);
        assert.ok(source.includes(`<link rel="canonical" href="${url}" />`), "canonical");
        assert.ok(source.includes(`<meta property="og:url" content="${url}" />`), "og:url");
        const picture = source.match(/<meta property="og:image" content="([^"]+)"/)[1];
        assert.ok(fs.existsSync(path.join(root, picture.replace(SITE, ""))), picture);
        for (const [, json] of source.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
            JSON.parse(json);
            for (const [file] of json.matchAll(/https:\/\/www\.jleiros\.com\/[\w./-]+\.(?:jpg|webp)/g)) {
                assert.ok(fs.existsSync(path.join(root, file.replace(SITE, ""))), file);
            }
        }
    });
}

test("the sitemap lists every page, and robots.txt lets crawlers load what the pages need", () => {
    const sitemap = read("sitemap.xml");
    for (const page of PAGES) assert.ok(sitemap.includes(`<loc>${SITE}/${page}</loc>`), page);
    const blocked = [...read("robots.txt").matchAll(/^Disallow: *(\S+)/gm)].map((match) => match[1]);
    assert.deepEqual(blocked, ["/files/"]);
});
