/* =============================================================
   DCIS | DabawONEyo — dcis.js
   A small script. The page already works without it (popups and
   the category filter are pure CSS). This file adds:
     1. Search — hides cards that don't match what you type
     2. Live count — "3 services", updated for search + category
     3. Esc key closes an open popup
     4. Closing a popup doesn't leave it in the Back button history
     5. Logo fallback — a broken logo becomes an initials badge
   ============================================================= */

var searchInput = document.getElementById("searchInput");
var statusCount = document.getElementById("statusCount");
var emptyState = document.getElementById("emptyState");
var cards = document.querySelectorAll(".card");
var categoryRadios = document.querySelectorAll(".filter");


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

// Save each card's search text once, so we don't rebuild it on every key press
for (var i = 0; i < cards.length; i++) {
    cards[i].dataset.search = getSearchText(cards[i]);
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

    statusCount.textContent = shown + (shown === 1 ? " service" : " services");
    emptyState.hidden = shown !== 0;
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
