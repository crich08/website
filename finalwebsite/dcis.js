/* =============================================================
   DCIS | DabawONEyo — dcis.js
   A small script. The page already works without it (popups and
   the category filter are pure CSS). This file adds:
     1. Search — hides cards that don't match what you type
     2. Live count — "3 services", updated for search + category
     3. Esc key closes an open popup
     4. Closing a popup doesn't leave it in the Back button history
     5. Logo fallback — a broken logo becomes an initials badge
   6. Language — EN / PH (Filipino) switch, remembered in the browser
      (the translations themselves live in i18n.js)
   ============================================================= */

var searchInput = document.getElementById("searchInput");
var statusCount = document.getElementById("statusCount");
var emptyState = document.getElementById("emptyState");
var cards = document.querySelectorAll(".card");
var categoryRadios = document.querySelectorAll(".filter");
var currentLang = "en";   // "en" or "fil" (see section 6)


/* ---------- 1 + 2. SEARCH AND LIVE COUNT ---------- */

// Collect the words each card can be found by: its name, description,
// tags, website and the services it offers (inside its popup).
function getSearchText(card) {
    var parts = card.querySelectorAll(".name, .desc, .tag, .site-url, .svc li");
    var text = "";
    for (var i = 0; i < parts.length; i++) {
        text = text + " " + parts[i].textContent;
    }
    return text.toLowerCase();
}

// Save each card's search text once, so we don't rebuild it on every key press.
// The English text is kept for good, so English words still work in Filipino mode.
for (var i = 0; i < cards.length; i++) {
    cards[i].dataset.searchEn = getSearchText(cards[i]);
    cards[i].dataset.search = cards[i].dataset.searchEn;
}

function updateResults() {
    // "bill payment" → ["bill", "payment"]; a card must contain EVERY word
    var words = searchInput.value.toLowerCase().trim().split(/\s+/);
    var shown = 0;

    for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var matches = true;

        for (var w = 0; w < words.length; w++) {
            if (card.dataset.search.indexOf(words[w]) === -1) {
                matches = false;
            }
        }

        // .no-match is a CSS class that hides the card (see dcisstyle.css)
        if (matches) {
            card.classList.remove("no-match");
        } else {
            card.classList.add("no-match");
        }

        // Count what is really on screen: search AND category filter together
        if (getComputedStyle(card).display !== "none") {
            shown = shown + 1;
        }
    }

    statusCount.textContent = countLabel(shown);
    emptyState.hidden = shown !== 0;
}


// "3 services" / "3 na serbisyo" — the wording depends on the language
function countLabel(n) {
    if (currentLang === "fil") {
        return n + " serbisyo";
    }
    return n + (n === 1 ? " service" : " services");
}

// Run on every key press, and when a category chip is chosen
searchInput.addEventListener("input", updateResults);
for (var r = 0; r < categoryRadios.length; r++) {
    categoryRadios[r].addEventListener("change", updateResults);
}


/* ---------- 3 + 4. CLOSING POPUPS ---------- */

// Close links normally ADD a history entry, so the Back button would
// reopen the popup. location.replace() swaps the entry instead.
document.addEventListener("click", function (event) {
    var link = event.target.closest(".popup .close, .popup .back, .popup-bg");
    if (link) {
        event.preventDefault();
        location.replace(link.getAttribute("href"));
    }
});

// Esc closes whichever popup is open (the one matching :target)
document.addEventListener("keydown", function (event) {
    var openPopup = document.querySelector(".popup:target");
    if (event.key === "Escape" && openPopup) {
        location.replace(openPopup.querySelector(".close").getAttribute("href"));
    }
});

// When a popup opens, move keyboard focus into it (onto the ✕)
window.addEventListener("hashchange", function () {
    var openPopup = document.querySelector(".popup:target");
    if (openPopup) {
        openPopup.querySelector(".close").focus();
    }
});


/* ---------- 5. LOGO FALLBACK ---------- */

// If a logo can't load, replace it with a navy badge showing its initials
function showInitials(img) {
    var badge = document.createElement("span");
    badge.className = "logo logo-fallback";
    badge.textContent = img.dataset.initials;
    badge.setAttribute("role", "img");
    badge.setAttribute("aria-label", img.alt);
    img.replaceWith(badge);
}

var logos = document.querySelectorAll("img.logo");
for (var l = 0; l < logos.length; l++) {
    var img = logos[l];
    if (img.complete && img.naturalWidth === 0) {
        showInitials(img);            // already failed before this script ran
    } else {
        img.addEventListener("error", function () {
            showInitials(this);       // fails later
        });
    }
}


/* ---------- 6. LANGUAGE (EN / PH) ---------- */

var langButtons = document.querySelectorAll(".language button");
var translatableAttributes = ["alt", "aria-label", "placeholder", "title"];

function translateText(source, dictionary) {
    var leading = source.match(/^\s*/)[0];
    var trailing = source.match(/\s*$/)[0];
    var content = source.slice(leading.length, source.length - trailing.length);

    if (!content) {
        return source;
    }

    var key = content.replace(/\s+/g, " ");
    return dictionary[key] === undefined ? source : leading + dictionary[key] + trailing;
}

function applyLanguage(lang) {
    var dictionaries = window.TRANSLATIONS || {};
    var dict = dictionaries[lang];
    currentLang = lang !== "en" && dict ? lang : "en";
    var activeDictionary = currentLang === "en" ? {} : dict;

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var textNode;
    while ((textNode = walker.nextNode())) {
        if (textNode._englishText === undefined) {
            textNode._englishText = textNode.nodeValue;
        }
        textNode.nodeValue = translateText(textNode._englishText, activeDictionary);
    }

    var title = document.querySelector("title");
    if (title) {
        if (title.dataset.enTitle === undefined) {
            title.dataset.enTitle = title.textContent;
        }
        title.textContent = translateText(title.dataset.enTitle, activeDictionary);
    }

    var elements = document.querySelectorAll("*");
    for (var e = 0; e < elements.length; e++) {
        var element = elements[e];
        if (!element._enAttrs) {
            element._enAttrs = {};
        }
        for (var a = 0; a < translatableAttributes.length; a++) {
            var attr = translatableAttributes[a];
            var value = element.getAttribute(attr);
            if (value !== null) {
                if (element._enAttrs[attr] === undefined) {
                    element._enAttrs[attr] = value;
                }
                element.setAttribute(attr, translateText(element._enAttrs[attr], activeDictionary));
            }
        }
    }

    document.documentElement.lang = currentLang;

    for (var b = 0; b < langButtons.length; b++) {
        var active = langButtons[b].dataset.lang === currentLang;
        langButtons[b].classList.toggle("on", active);
        langButtons[b].setAttribute("aria-pressed", active ? "true" : "false");
    }

    for (var c = 0; c < cards.length; c++) {
        cards[c].dataset.search = currentLang === "en"
            ? cards[c].dataset.searchEn
            : cards[c].dataset.searchEn + " " + getSearchText(cards[c]);
    }
    updateResults();
}

for (var k = 0; k < langButtons.length; k++) {
    langButtons[k].addEventListener("click", function () {
        applyLanguage(this.dataset.lang);
        try { localStorage.setItem("dcis-lang", this.dataset.lang); } catch (e) { /* private mode: just don't remember */ }
    });
}

// Start in the language the visitor chose last time (English if none)
try {
    var savedLang = localStorage.getItem("dcis-lang");
    if (savedLang && window.TRANSLATIONS && window.TRANSLATIONS[savedLang]) {
        applyLanguage(savedLang);
    }
} catch (e) { /* storage blocked: stay in English */ }