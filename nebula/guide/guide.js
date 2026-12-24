// Nebula's guide: the contents column, built from the page's own headings; a
// search over every topic, question and fix; links that open the answer they
// point at; and screenshots that open at full size.
//
// The page is the data. A chapter is <section class="chapter" id data-part>,
// a topic <article class="topic" id data-keywords>, a question
// <details class="qa" id data-keywords>. Add one to index.html and the
// contents and the search pick it up: there is no list to keep in step.

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function el(tag, attributes = {}, ...children) {
    const node = document.createElement(tag);
    Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
    node.append(...children);
    return node;
}

const clean = (text) => text.replace(/\s+/g, " ").trim();
const barHeight = () => $(".top").getBoundingClientRect().height;

// ---------------------------------------------------------------------------
// What is on the page
// ---------------------------------------------------------------------------

// Each thing a reader can be sent to: a chapter, a topic or a question.
// Read before anything is added to the headings, so titles are the words only.
function readEntries() {
    const entries = [];
    $$(".chapter").forEach((chapter) => {
        const chapterTitle = clean($("h2", chapter).textContent);
        const lede = $(".chapter-head .lede", chapter);
        entries.push({ el: chapter, id: chapter.id, kind: "chapter", title: chapterTitle, where: chapter.dataset.part || "", text: lede ? clean(lede.textContent) : "", keys: chapter.dataset.keywords || "" });
        $$(".topic", chapter).forEach((topic) => {
            const heading = $("h3", topic);
            entries.push({ el: topic, id: topic.id, kind: "topic", title: clean(heading.textContent), where: chapterTitle, text: bodyText(topic, heading), keys: hiddenWords(topic) });
        });
        $$("details.qa", chapter).forEach((question) => {
            const summary = $("summary", question);
            entries.push({ el: question, id: question.id, kind: "question", title: clean(summary.textContent), where: chapterTitle, text: bodyText(question, summary), keys: hiddenWords(question) });
        });
    });
    return entries.filter((entry) => entry.id);
}

// The words of a topic without its heading.
function bodyText(root, heading) {
    const copy = root.cloneNode(true);
    const first = copy.querySelector(heading.tagName);
    if (first) first.remove();
    return clean(copy.textContent);
}

// Words that find a topic without being printed in it: its keywords, and what
// its pictures and clips show.
function hiddenWords(root) {
    const words = [root.dataset.keywords || ""];
    $$("img[alt], video[aria-label]", root).forEach((media) => words.push(media.getAttribute("alt") || media.getAttribute("aria-label")));
    return words.join(" ");
}

// ---------------------------------------------------------------------------
// Contents
// ---------------------------------------------------------------------------

const spots = [];   // every chapter and topic in reading order, with its link in the contents

function buildContents(entries) {
    const toc = $("#toc");
    let group = null;
    let list = null;
    let chapterItem = null;
    let topicList = null;
    entries.forEach((entry) => {
        if (entry.kind === "question") return;
        const link = el("a", { href: "#" + entry.id }, entry.title);
        if (entry.kind === "chapter") {
            if (!group || group.dataset.part !== entry.where) {
                group = el("div", { class: "toc-group", "data-part": entry.where });
                if (entry.where) group.append(el("span", { class: "toc-head" }, entry.where));
                list = el("ol");
                group.append(list);
                toc.append(group);
            }
            chapterItem = el("li", { class: "toc-chapter" }, link);
            topicList = null;
            list.append(chapterItem);
        } else {
            if (!topicList) {
                topicList = el("ol");
                chapterItem.append(topicList);
            }
            topicList.append(el("li", {}, link));
        }
        spots.push({ el: entry.el, link, chapterItem });
    });
    // The groups of questions are headings too.
    $$(".faq-group").forEach((faqGroup) => {
        const chapter = faqGroup.closest(".chapter");
        const item = spots.find((spot) => spot.el === chapter).chapterItem;
        let sub = $("ol", item);
        if (!sub) {
            sub = el("ol");
            item.append(sub);
        }
        const link = el("a", { href: "#" + faqGroup.id }, clean($("h3", faqGroup).textContent));
        sub.append(el("li", {}, link));
        spots.push({ el: faqGroup, link, chapterItem: item });
    });
    spots.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
}

// Light the line of the contents for what is being read, and open its chapter.
let current = null;
function followReading() {
    const line = barHeight() + 40;
    // The spots are in reading order, so their tops only grow: halve the way to the last one above the line.
    let low = 0;
    let high = spots.length - 1;
    let found = -1;
    while (low <= high) {
        const middle = (low + high) >> 1;
        if (spots[middle].el.getBoundingClientRect().top <= line) {
            found = middle;
            low = middle + 1;
        } else {
            high = middle - 1;
        }
    }
    const spot = found < 0 ? null : spots[found];
    if (spot === current) return;
    if (current) {
        current.link.removeAttribute("aria-current");
        if (!spot || spot.chapterItem !== current.chapterItem) current.chapterItem.classList.remove("open");
    }
    current = spot;
    if (!spot) return;
    spot.link.setAttribute("aria-current", "true");
    spot.chapterItem.classList.add("open");
    const toc = $("#toc");
    if (getComputedStyle(toc).position !== "sticky") return;
    const box = toc.getBoundingClientRect();
    const at = spot.link.getBoundingClientRect();
    if (at.top < box.top + 24 || at.bottom > box.bottom - 24) {
        toc.scrollTop += at.top - box.top - box.height / 3;
    }
}

function wireContents() {
    const toc = $("#toc");
    const toggle = $(".toc-toggle");
    const setOpen = (open) => {
        toc.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", String(open));
    };
    toggle.addEventListener("click", () => setOpen(!toc.classList.contains("open")));
    toc.addEventListener("click", (event) => { if (event.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") setOpen(false); });
    document.addEventListener("pointerdown", (event) => {
        if (!toc.classList.contains("open")) return;
        if (!event.target.closest("#toc, .toc-toggle")) setOpen(false);
    });

    let waiting = false;
    const onScroll = () => {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(() => {
            waiting = false;
            followReading();
        });
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    followReading();
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

// Lower case and without accents, one character for one, so a place found in
// the folded text is the same place in the text as written.
function fold(text) {
    let out = "";
    for (const character of text) {
        const folded = character.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        out += folded.length === character.length ? folded : character;
    }
    return out;
}

const isWordCharacter = (character) => /[\p{L}\p{N}]/u.test(character);
const tokensOf = (query) => fold(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Where a token sits in a folded text: every place, and whether one of them
// starts a word ("dock" in "drawer dock" does, in "undocked" does not).
function find(folded, token) {
    const places = [];
    let starts = false;
    let from = folded.indexOf(token);
    while (from !== -1) {
        places.push(from);
        if (from === 0 || !isWordCharacter(folded[from - 1])) starts = true;
        from = folded.indexOf(token, from + token.length);
    }
    return { places, starts };
}

let entries = [];
let vocabulary = new Map();   // every word of the guide, with how often it is used

function buildIndex() {
    entries.forEach((entry) => {
        entry.fTitle = fold(entry.title);
        entry.fKeys = fold(entry.keys);
        entry.fText = fold(entry.text);
        tokensOf(entry.title + " " + entry.keys + " " + entry.text).forEach((word) => {
            if (word.length >= 4) vocabulary.set(word, (vocabulary.get(word) || 0) + 1);
        });
    });
}

// A topic matches when it has every word of the query. The title counts for
// most, then the keywords, then the text; a word that starts a word counts
// for more than one found inside another.
function score(entry, tokens, phrase) {
    let total = 0;
    for (const token of tokens) {
        const inTitle = find(entry.fTitle, token);
        const inKeys = find(entry.fKeys, token);
        const inText = find(entry.fText, token);
        const loose = token.length >= 3;
        let points = 0;
        if (inTitle.starts) points += 12;
        else if (inTitle.places.length && loose) points += 5;
        if (inKeys.starts) points += 7;
        else if (inKeys.places.length && loose) points += 2;
        if (inText.starts) points += 2 + Math.min(inText.places.length, 5) * 0.4;
        else if (inText.places.length && loose) points += 1;
        if (!points) return 0;
        total += points;
    }
    if (entry.fTitle === phrase) total += 30;
    else if (entry.fTitle.startsWith(phrase)) total += 10;
    else if (tokens.length > 1 && entry.fTitle.includes(phrase)) total += 8;
    if (tokens.length > 1 && entry.fText.includes(phrase)) total += 3;
    if (entry.kind === "chapter") total += 1;
    return total;
}

function search(tokens) {
    const phrase = tokens.join(" ");
    return entries
        .map((entry) => ({ entry, points: score(entry, tokens, phrase) }))
        .filter((hit) => hit.points > 0)
        .sort((a, b) => b.points - a.points)
        .map((hit) => hit.entry);
}

// How many slips of the finger turn one word into another: a letter added,
// dropped or changed, or two neighbours swapped. Given up on past a limit.
function distance(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    let beforeLast = null;
    let last = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const row = [i];
        let best = i;
        for (let j = 1; j <= b.length; j++) {
            row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
            if (swapped) row[j] = Math.min(row[j], beforeLast[j - 2] + 1);
            best = Math.min(best, row[j]);
        }
        if (best > limit) return limit + 1;
        beforeLast = last;
        last = row;
    }
    return last[b.length];
}

// A query that finds nothing may be a slip of the finger: swap each word the
// guide never uses for the nearest one it does.
function respell(tokens) {
    let changed = false;
    const fixed = tokens.map((token) => {
        if (token.length < 4 || vocabulary.has(token)) return token;
        if ([...vocabulary.keys()].some((word) => word.startsWith(token))) return token;
        const limit = token.length >= 8 ? 2 : 1;
        let best = null;
        vocabulary.forEach((count, word) => {
            const far = distance(token, word, limit);
            if (far > limit) return;
            if (!best || far < best.far || (far === best.far && count > best.count)) best = { word, far, count };
        });
        if (!best) return token;
        changed = true;
        return best.word;
    });
    return changed ? fixed : null;
}

// The text with every token marked: nodes, never markup, so what was typed is only ever text.
function marked(text, tokens) {
    const folded = fold(text);
    const ranges = [];
    tokens.forEach((token) => {
        if (token.length < 2) return;
        find(folded, token).places.forEach((at) => ranges.push([at, at + token.length]));
    });
    ranges.sort((a, b) => a[0] - b[0]);
    const nodes = [];
    let at = 0;
    ranges.forEach(([from, to]) => {
        if (from < at) return;
        if (from > at) nodes.push(text.slice(at, from));
        nodes.push(el("mark", {}, text.slice(from, to)));
        at = to;
    });
    if (at < text.length) nodes.push(text.slice(at));
    return nodes;
}

// The stretch of a topic's text around the first word that was searched for.
function snippet(entry, tokens) {
    const text = entry.text;
    if (!text) return "";
    let first = -1;
    tokens.forEach((token) => {
        const at = entry.fText.indexOf(token);
        if (at !== -1 && (first === -1 || at < first)) first = at;
    });
    let from = Math.max(0, first - 50);
    if (from > 0) {
        const space = text.indexOf(" ", from);
        from = space === -1 || space > first ? from : space + 1;
    }
    const piece = text.slice(from, from + 190);
    return (from > 0 ? "… " : "") + piece + (from + 190 < text.length ? " …" : "");
}

const MOST = 12;
let shown = [];
let active = -1;
let lastTokens = [];

function renderResults() {
    const input = $("#q");
    const panel = $("#results");
    const status = $("#search-status");
    let tokens = tokensOf(input.value);
    panel.replaceChildren();
    active = -1;
    input.removeAttribute("aria-activedescendant");
    if (!tokens.length) {
        shown = [];
        closeResults();
        status.textContent = "";
        return;
    }
    let found = search(tokens);
    let respelled = null;
    if (!found.length) {
        respelled = respell(tokens);
        if (respelled) {
            found = search(respelled);
            if (found.length) tokens = respelled;
        }
    }
    lastTokens = tokens;
    shown = found.slice(0, MOST);
    if (!found.length) {
        const none = el("p", { class: "r-none" }, "Nothing in the guide for “" + clean(input.value) + "”. Try another word, look under ",
            el("a", { href: "#trouble" }, "Troubleshooting"), ", or ",
            el("a", { href: "https://github.com/jwlei/nebula-launcher/issues" }, "ask on GitHub"), ".");
        panel.append(none);
        status.textContent = "No results";
    } else {
        if (respelled) panel.append(el("p", { class: "r-more" }, "Showing results for “" + tokens.join(" ") + "”."));
        shown.forEach((entry, i) => {
            const row = el("a", { href: "#" + entry.id, role: "option", id: "r-" + i, "aria-selected": "false", "data-i": String(i) });
            row.append(el("span", { class: "r-where" }, entry.kind === "chapter" ? "Chapter" : entry.where));
            row.append(el("span", { class: "r-title" }, ...marked(entry.title, tokens)));
            const text = snippet(entry, tokens);
            if (text) row.append(el("span", { class: "r-text" }, ...marked(text, tokens)));
            panel.append(row);
        });
        if (found.length > MOST) panel.append(el("p", { class: "r-more" }, (found.length - MOST) + " more. Add a word to narrow it down."));
        status.textContent = found.length === 1 ? "1 result" : found.length + " results";
    }
    panel.hidden = false;
    input.setAttribute("aria-expanded", "true");
    panel.scrollTop = 0;
}

function closeResults() {
    $("#results").hidden = true;
    $("#q").setAttribute("aria-expanded", "false");
}

function setActive(next) {
    const rows = $$("#results [role=option]");
    if (!rows.length) return;
    active = (next + rows.length) % rows.length;
    rows.forEach((row, i) => row.setAttribute("aria-selected", String(i === active)));
    rows[active].scrollIntoView({ block: "nearest" });
    $("#q").setAttribute("aria-activedescendant", rows[active].id);
}

// Go to a topic the search found: open it, mark the words in it, and move
// focus there so a keyboard or a screen reader carries on from the answer.
function goTo(entry) {
    closeResults();
    clearHits();
    reveal(entry.el);
    history.pushState(null, "", "#" + entry.id);
    markHits(entry.el, lastTokens);
    entry.el.scrollIntoView({ block: "start" });
    entry.el.classList.remove("landed");
    void entry.el.offsetWidth;
    entry.el.classList.add("landed");
    const heading = $("summary, h3, h2", entry.el);
    if (heading && heading.tagName !== "SUMMARY") heading.setAttribute("tabindex", "-1");
    if (heading) heading.focus({ preventScroll: true });
}

function clearHits() {
    $$("mark.hit").forEach((mark) => {
        const parent = mark.parentNode;
        mark.replaceWith(...mark.childNodes);
        parent.normalize();
    });
}

function markHits(root, tokens) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => (node.parentElement.closest(".anchor, mark, script, style") || !node.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
    });
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((node) => {
        const pieces = marked(node.nodeValue, tokens);
        if (pieces.length === 1 && typeof pieces[0] === "string") return;
        pieces.forEach((piece) => { if (piece instanceof Element) piece.classList.add("hit"); });
        node.replaceWith(...pieces);
    });
}

function wireSearch() {
    const input = $("#q");
    const form = input.form;
    const panel = $("#results");

    input.addEventListener("input", renderResults);
    input.addEventListener("focus", () => { if (input.value.trim()) renderResults(); });
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const entry = shown[active < 0 ? 0 : active];
        if (entry) goTo(entry);
    });
    input.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown") {
            event.preventDefault();
            if (panel.hidden) renderResults();
            else setActive(active + 1);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive(active < 0 ? -1 : active - 1);
        } else if (event.key === "Escape") {
            if (!panel.hidden) closeResults();
            else if (input.value) {
                input.value = "";
                clearHits();
            } else input.blur();
        }
    });
    panel.addEventListener("click", (event) => {
        const row = event.target.closest("[role=option]");
        if (!row) {
            if (event.target.closest("a")) closeResults();
            return;
        }
        event.preventDefault();
        goTo(shown[Number(row.dataset.i)]);
    });
    document.addEventListener("pointerdown", (event) => { if (!event.target.closest(".search")) closeResults(); });
    form.addEventListener("focusout", (event) => { if (event.relatedTarget && !form.contains(event.relatedTarget)) closeResults(); });

    // "/" or Ctrl+K from anywhere on the page.
    document.addEventListener("keydown", (event) => {
        const typing = event.target.closest("input, textarea, select, [contenteditable]");
        const slash = event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey && !typing;
        const k = event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey);
        if (!slash && !k) return;
        event.preventDefault();
        input.focus();
        input.select();
    });

    // A link that carries a search: /nebula/guide/?q=blur
    const asked = new URLSearchParams(location.search).get("q");
    if (asked) {
        input.value = asked;
        renderResults();
    }
}

// ---------------------------------------------------------------------------
// Links, headings and pictures
// ---------------------------------------------------------------------------

// A question is closed until asked for: open the one a link points at or into.
function reveal(target) {
    let opened = false;
    for (let node = target; node; node = node.parentElement) {
        if (node.tagName === "DETAILS" && !node.open) {
            node.open = true;
            opened = true;
        }
    }
    return opened;
}

function followHash() {
    if (location.hash.length < 2) return;
    let target = null;
    try {
        target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    } catch (error) {
        return;
    }
    if (target && reveal(target)) target.scrollIntoView({ block: "start" });
}

function addAnchors() {
    entries.forEach((entry) => {
        const heading = $("summary, h3, h2", entry.el);
        heading.append(" ", el("a", { class: "anchor", href: "#" + entry.id, "aria-label": "Link to “" + entry.title + "”" }, "#"));
    });
    // A wide table scrolls inside its own frame instead of widening the page.
    $$("table.grid").forEach((table) => {
        if (table.parentElement.classList.contains("table-wrap")) return;
        const wrap = el("div", { class: "table-wrap" });
        table.replaceWith(wrap);
        wrap.append(table);
    });
}

function wirePictures() {
    if (typeof HTMLDialogElement === "undefined") return;
    const picture = el("img", { alt: "" });
    const caption = el("span");
    const dialog = el("dialog", { class: "lightbox", "aria-label": "Screenshot" },
        el("form", { method: "dialog" }, el("button", { "aria-label": "Close" }, picture, caption)));
    document.body.append(dialog);
    dialog.addEventListener("click", (event) => { if (event.target === dialog || event.target.tagName === "FORM") dialog.close(); });

    const open = (image) => {
        const figure = image.closest("figure");
        const words = figure && $("figcaption", figure);
        picture.src = image.currentSrc || image.src;
        picture.alt = image.alt;
        caption.textContent = words ? clean(words.textContent) : "";
        dialog.showModal();
    };
    $$(".shots img").forEach((image) => {
        image.setAttribute("tabindex", "0");
        image.setAttribute("role", "button");
        image.setAttribute("aria-label", "Enlarge: " + image.alt);
        image.addEventListener("click", () => open(image));
        image.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            open(image);
        });
    });
}

// ---------------------------------------------------------------------------

function start() {
    entries = readEntries();
    buildContents(entries);
    buildIndex();
    addAnchors();
    wireContents();
    wireSearch();
    wirePictures();
    followHash();
    addEventListener("hashchange", followHash);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();
