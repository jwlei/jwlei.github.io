(function setupPageBasics() {
    document.getElementById("current-year").textContent = new Date().getFullYear();
    document.documentElement.classList.remove("no-js");

    // One native smooth scroll. jQuery stepped scrollTop every few milliseconds while styles.css sets
    // scroll-behavior: smooth, so each step started a new smooth scroll that the next step cut short: a stutter.
    const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scrollToY = top => window.scrollTo({ top, behavior: reducedMotion() ? "instant" : "smooth" });

    document.getElementById("to-top")?.addEventListener("click", () => {
        scrollToY(0);
        document.getElementById("hero-heading").focus({ preventScroll: true });
    });

    document.querySelector("#lead-down button")?.addEventListener("click", () => {
        const target = document.getElementById("lead-section").nextElementSibling;
        scrollToY(target.getBoundingClientRect().top + window.scrollY);
        target.focus({ preventScroll: true });
    });
})();










// -----------------------------------------------------------------------------------
// LANGUAGE
// -----------------------------------------------------------------------------------
// English is the default, and the HTML itself is written in it; Norwegian is ?lang=no. For Norwegian the text stays
// hidden (class i18n-pending, set by the script in <head>) until it is in place. A text changed in language/en.json is
// changed in index.html too: tests/seo.test.cjs fails when they differ.
const defaultLocale = 'en';
const supportedLocales = ['en', 'no'];
// The active locale
let locale;

// Gets filled with active locale translations
let translations = {};

// When the page content is ready...
document.addEventListener("DOMContentLoaded", () => {
    const requestedLocale = new URLSearchParams(window.location.search).get("lang");
    setLocale(isSupported(requestedLocale) ? requestedLocale : defaultLocale)
        .catch(error => console.error(error))
        .finally(() => document.documentElement.classList.remove("i18n-pending"));
});


function isSupported(locale) {
    // Check if locale is supported
    return supportedLocales.indexOf(locale) > -1;
}

async function setLocale(newLocale) {
    // Load translations for the given locale and translate
    // the page to this locale
    if (newLocale === locale) return;
    if (!isSupported(newLocale)) {
        throw new RangeError(`Unsupported locale: ${newLocale}`);
    }

    NeonLogo.render(newLocale);

    const newTranslations = await fetchTranslationsFor(newLocale);
    locale = newLocale;
    translations = newTranslations;
    document.documentElement.lang = newLocale === "no" ? "nb" : "en";
    document.querySelectorAll(".language-switcher").forEach(button => {
        button.setAttribute("aria-pressed", String(
            button.getAttribute("i18n-aria-label") === `language-${newLocale === "no" ? "norwegian" : "english"}`
        ));
    });

    const pageUrl = new URL(window.location.href);
    if (newLocale === defaultLocale) {
        pageUrl.searchParams.delete("lang");
    } else {
        pageUrl.searchParams.set("lang", newLocale);
    }
    window.history.replaceState(null, "", `${pageUrl.pathname}${pageUrl.search}${pageUrl.hash}`);

    const canonicalUrl = `${pageUrl.origin}${pageUrl.pathname}${newLocale === defaultLocale ? "" : `?lang=${newLocale}`}`;
    document.querySelector('link[rel="canonical"]').setAttribute("href", canonicalUrl);
    document.querySelector('meta[property="og:url"]').setAttribute("content", canonicalUrl);

    translatePage();
}


async function fetchTranslationsFor(newLocale) {
    // Retrieve translations JSON object for the given
    // locale over the network
    const response = await fetch(`/language/${newLocale}.json`);
    if (!response.ok) {
        throw new Error(`Unable to load ${newLocale} translations: ${response.status}`);
    }
    return await response.json();
}


function translatePage() {
    // Replace the inner text of each element that has a
    // data-i18n-key attribute with the translation corresponding
    // to its data-i18n-key
    document.querySelectorAll("[i18n-key]").forEach(translateElement);
    document.querySelectorAll("[i18n-content]").forEach(element => {
        const key = element.getAttribute("i18n-content");
        const content = translations[key];
        if (typeof content !== "string") {
            console.error(`Missing translation for content: ${key}`);
            return;
        }
        element.setAttribute("content", content);
    });
    ["aria-label", "aria-roledescription"].forEach(attribute => {
        document.querySelectorAll(`[i18n-${attribute}]`).forEach(element => {
            const key = element.getAttribute(`i18n-${attribute}`);
            const label = translations[key];
            if (typeof label !== "string") {
                console.error(`Missing translation for ${attribute}: ${key}`);
                return;
            }
            element.setAttribute(attribute, label);
        });
    });
    changePortfolioDlLink();
    formatLocaleData();
}


function translateElement(element) {
    // Replace the inner text of the given HTML element
    // with the translation in the active locale,
    // corresponding to the element's data-i18n-key
    const key = element.getAttribute("i18n-key");
    const translatedText = translations[key];
    if (typeof translatedText !== "string") {
        console.error(`Missing translation: ${key}`);
        return;
    }
    element.textContent = translatedText;
}


function changePortfolioDlLink() {
    // Change link depending on language
    const link = document.getElementById("cv-dl");

    if (locale === "no") {
        link.setAttribute("href",
        "/files/cv_no.pdf");
    } else {
        link.setAttribute("href",
        "/files/cv_en.pdf");
    }
}
// -----------------------------------------------------------------------------------
// END LANGUAGE
// -----------------------------------------------------------------------------------

// -----------------------------------------------------------------------------------
// LOCALE FORMATS: month names and percentages follow the chosen language
// -----------------------------------------------------------------------------------
function formatLocaleData() {
    const tag = locale === "en" ? "en-GB" : "nb-NO";
    const months = new Intl.DateTimeFormat(tag, { month: "short", year: "numeric" });
    document.querySelectorAll("time[data-month]").forEach(time => {
        const [year, month] = time.getAttribute("datetime").split("-").map(Number);
        time.textContent = months.format(new Date(year, month - 1, 1));
    });
    const percent = new Intl.NumberFormat(tag, { style: "percent", maximumFractionDigits: 0 });
    document.querySelectorAll("data[data-percent]").forEach(data => {
        const share = Number(data.value);
        data.textContent = share < 0.005 ? `<${percent.format(0.01)}` : percent.format(share);
    });
}


// -----------------------------------------------------------------------------------
// HERO WALL: six of the projects' renders, a different six on each visit
// -----------------------------------------------------------------------------------
(function setupHeroWall() {
    const grid = document.querySelector(".hero-wall-grid");
    if (!grid) return;
    const SHOWN = 6;

    // Fisher-Yates shuffle: every order is equally likely.
    const items = Array.from(grid.children);
    for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
    }
    items.forEach((item, i) => (i < SHOWN ? grid.appendChild(item) : item.remove()));
})();

// -----------------------------------------------------------------------------------
// PROJECTS: each card (or hero picture) opens its dialog; the picture clicked morphs into the dialog's
// -----------------------------------------------------------------------------------
(function setupProjectDialogs() {
    const dialogs = Array.from(document.querySelectorAll(".project-dialog"));
    if (!dialogs.length) return;

    const motionOk = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canMorph = () => typeof document.startViewTransition === "function" && motionOk();
    const supportsCommands = "commandForElement" in HTMLButtonElement.prototype;
    const pictureOf = dialog => document.querySelector(`#${dialog.dataset.card} .project-image`);
    const targetOf = dialog => dialog.querySelector("[data-morph-target]");

    // Runs a DOM change as a View Transition, with one element carried across as "project-morph".
    function morph(from, to, change) {
        from.style.viewTransitionName = "project-morph";
        document.documentElement.classList.add("vt");
        const transition = document.startViewTransition(() => {
            from.style.viewTransitionName = "";
            to.style.viewTransitionName = "project-morph";
            change();
        });
        transition.finished.finally(() => {
            to.style.viewTransitionName = "";
            document.documentElement.classList.remove("vt");
        });
    }

    // The picture a dialog was opened from, so closing morphs back to the same place (a card or the hero wall).
    const openedFrom = new WeakMap();

    function open(dialog, from = pictureOf(dialog)) {
        if (dialog.open) return;
        openedFrom.set(dialog, from);
        if (canMorph()) {
            morph(from, targetOf(dialog), () => dialog.showModal());
        } else {
            dialog.showModal();
        }
    }

    function close(dialog) {
        if (!dialog.open) return;
        if (canMorph()) {
            const back = openedFrom.get(dialog) || pictureOf(dialog);
            morph(targetOf(dialog), back, () => dialog.close());
        } else {
            dialog.close();
        }
    }

    // Card buttons carry command="show-modal", which opens the dialog without JavaScript in current browsers.
    // Here the click is taken over so the picture can morph, and older browsers get the same behaviour.
    document.querySelectorAll(".card-open[commandfor], .hero-wall-open[commandfor]").forEach(button => {
        button.addEventListener("click", event => {
            const dialog = document.getElementById(button.getAttribute("commandfor"));
            if (!dialog) return;
            if (supportsCommands && !canMorph()) return; // the browser opens it itself
            event.preventDefault();
            const wallPicture = button.classList.contains("hero-wall-open") ? button.querySelector("img") : null;
            open(dialog, wallPicture || pictureOf(dialog));
        });
    });

    // The thesis demo loops on its card like a GIF, unless motion is turned down.
    if (!motionOk()) {
        document.querySelectorAll(".project-video-loop").forEach(video => {
            video.removeAttribute("autoplay");
            video.pause();
        });
    }

    dialogs.forEach(dialog => {
        dialog.querySelectorAll(".dialog-close, .dialog-done").forEach(closeButton => {
            closeButton.addEventListener("click", event => {
                if (supportsCommands && !canMorph()) return;
                event.preventDefault();
                close(dialog);
            });
        });
        // Escape: morph back instead of vanishing.
        dialog.addEventListener("cancel", event => {
            if (!canMorph()) return;
            event.preventDefault();
            close(dialog);
        });
        // A click on the backdrop lands on the dialog itself, not on its body.
        dialog.addEventListener("click", event => {
            if (event.target === dialog) close(dialog);
        });
        dialog.addEventListener("close", () => {
            dialog.querySelectorAll("video").forEach(video => video.pause());
        });
    });

    // Old links to the digital garden (and the experiments' back links) still land on that block.
    if (location.hash === "#garden-section" || location.hash === "#funzone-section") {
        const garden = document.getElementById("garden-section");
        if (garden) garden.focus({ preventScroll: true });
    }
})();

// Project groups fold open and shut from their heading: the cards slide up into it. On phones the heading stays at
// the top while you scroll through its group, with the page behind it darkened and blurred, so it can be folded
// from anywhere in the group (and you land at the next group).
(function setupCollapsibleGroups() {
    const groups = Array.from(document.querySelectorAll(".project-group"));
    const motionOk = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const phone = window.matchMedia("(max-width: 760px)");
    const FOLD_MS = 320;

    // Height, fade and a small slide towards the heading; the list is hidden at the end so it leaves the page.
    function fold(list, collapse) {
        list.getAnimations().forEach(a => a.cancel());
        if (!motionOk()) {
            list.hidden = collapse;
            return;
        }
        list.hidden = false;
        const height = list.scrollHeight;
        const open = { height: `${height}px`, opacity: 1, transform: "translateY(0)" };
        const shut = { height: "0px", opacity: 0, transform: "translateY(-12px)" };
        list.style.overflow = "hidden";
        const animation = list.animate(collapse ? [open, shut] : [shut, open],
            { duration: FOLD_MS, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
        animation.onfinish = () => {
            list.style.overflow = "";
            list.hidden = collapse;
        };
    }

    groups.forEach(group => {
        const heading = group.querySelector(".group-head h3");
        const head = group.querySelector(".group-head");
        const list = group.querySelector(".project-cards");
        if (!heading || !head || !list) return;
        list.id ||= `${group.id}-cards`;

        // The heading's own content moves into a button, so the heading stays a heading for screen readers.
        const button = document.createElement("button");
        button.type = "button";
        button.className = "group-toggle";
        button.setAttribute("aria-expanded", "true");
        button.setAttribute("aria-controls", list.id);
        while (heading.firstChild) button.appendChild(heading.firstChild);
        const chevron = document.createElement("span");
        chevron.className = "group-chevron";
        chevron.setAttribute("aria-hidden", "true");
        button.appendChild(chevron);
        heading.appendChild(button);

        // A tap anywhere on the heading (title, count or intro) folds the group, not only on the title.
        head.addEventListener("click", event => {
            if (!button.contains(event.target)) button.click();
        });
        button.addEventListener("click", () => {
            const collapse = button.getAttribute("aria-expanded") === "true";
            // A heading stuck to the top (its group scrolled past): after folding, keep it at the top.
            const stuck = group.getBoundingClientRect().top < 0;
            button.setAttribute("aria-expanded", String(!collapse));
            group.classList.toggle("is-collapsed", collapse);
            fold(list, collapse);
            if (stuck) group.scrollIntoView({ block: "start", behavior: motionOk() ? "smooth" : "auto" });
            updateStuck();
        });
    });

    // On phones: a heading counts as stuck once its group has scrolled up under it (the backdrop fades in then).
    // Measure every group first, then change classes. Toggling a class and then measuring the next group made the
    // browser redo layout once per group, on every scroll frame.
    let queued = false;
    function updateStuck() {
        queued = false;
        const states = groups.map(group => {
            const head = group.querySelector(".group-head");
            if (!head) return null;
            const box = group.getBoundingClientRect();
            const stuck = phone.matches && box.top < -1 && !group.classList.contains("is-collapsed") &&
                box.bottom > head.offsetHeight;
            return [head, stuck];
        });
        states.forEach(state => state && state[0].classList.toggle("is-stuck", state[1]));
    }
    const queue = () => {
        if (!queued) {
            queued = true;
            requestAnimationFrame(updateStuck);
        }
    };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    phone.addEventListener("change", queue);
    updateStuck();
})();

// -----------------------------------------------------------------------------------
// HERO: the scroll cue fades once you scroll
// -----------------------------------------------------------------------------------
(function setupHero() {
    const hero = document.getElementById("lead-section");
    if (!hero) return;

    const root = document.documentElement;
    const markScrolled = () => root.classList.toggle("is-scrolled", window.scrollY > 60);
    window.addEventListener("scroll", markScrolled, { passive: true });
    markScrolled();
})();
