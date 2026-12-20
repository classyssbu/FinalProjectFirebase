import { onValue, ref } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { database } from "./firebase.js";
import { createElement, safeHttpUrl, setMessage } from "./common.js";

const grid = document.querySelector("#show-grid");
const status = document.querySelector("#catalog-status");
const search = document.querySelector("#catalog-search");
const count = document.querySelector("#show-count");

let shows = [];
let publishers = {};
const loadErrors = new Map();

function renderLoadErrors() {
  setMessage(status, [...loadErrors.values()].join(" "), loadErrors.size ? "error" : "");
}

function renderShows() {
  const query = search.value.trim().toLowerCase();
  const filtered = shows.filter((show) => {
    const publisher = publishers[show.publisher_id]?.name || "";
    return `${show.name || ""} ${publisher}`.toLowerCase().includes(query);
  });

  grid.replaceChildren();
  count.textContent = `${filtered.length} ${filtered.length === 1 ? "title" : "titles"}`;

  if (filtered.length === 0) {
    const empty = createElement("div", "empty-state");
    empty.append(
      createElement("span", "empty-state__icon", "✦"),
      createElement("h2", "", query ? "No titles found" : "The collection is on its way"),
      createElement(
        "p",
        "",
        query ? "Try another search." : "Check back soon for popular anime picks.",
      ),
    );
    grid.append(empty);
    return;
  }

  for (const show of filtered) {
    const card = createElement("article", "show-card");
    const imageUrl = safeHttpUrl(show.image);
    if (imageUrl) {
      const image = createElement("img", "show-card__image");
      image.src = imageUrl;
      image.alt = show.name ? `${show.name} poster` : "Anime poster";
      image.loading = "lazy";
      image.onerror = () => image.remove();
      card.append(image);
    } else {
      card.append(createElement("div", "show-card__placeholder", "✦"));
    }

    const details = createElement("div", "show-card__details");
    const meta = createElement("div", "show-card__meta");
    if (show.release_year) meta.append(createElement("span", "", String(show.release_year)));
    if (show.publisher_id && publishers[show.publisher_id]?.name) {
      meta.append(createElement("span", "", publishers[show.publisher_id].name));
    }
    details.append(
      meta,
      createElement("h2", "show-card__title", show.name || "Untitled"),
    );

    const actions = createElement("div", "show-card__actions");
    const rating = Number(show.IMDb_rating);
    if (Number.isFinite(rating) && rating > 0) {
      const score = createElement("span", "show-card__rating", `★ ${rating.toFixed(1)}`);
      actions.append(score);
    }
    const imdbUrl = safeHttpUrl(show.IMDb_url);
    const showUrl = safeHttpUrl(show.url);
    if (imdbUrl) {
      const link = createElement("a", "text-link", "IMDb ↗");
      link.href = imdbUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      actions.append(link);
    } else if (showUrl) {
      const link = createElement("a", "text-link", "More info ↗");
      link.href = showUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      actions.append(link);
    }
    details.append(actions);
    card.append(details);
    grid.append(card);
  }
}

search.addEventListener("input", renderShows);

onValue(
  ref(database, "publishers"),
  (snapshot) => {
    publishers = snapshot.val() || {};
    loadErrors.delete("publishers");
    renderLoadErrors();
    renderShows();
  },
  (error) => {
    loadErrors.set("publishers", `Couldn't load publishers: ${error.message}`);
    renderLoadErrors();
  },
);

onValue(
  ref(database, "shows"),
  (snapshot) => {
    shows = Object.entries(snapshot.val() || {})
      .map(([id, show]) => ({ ...show, id }))
      .sort((a, b) => Number(b.IMDb_rating || 0) - Number(a.IMDb_rating || 0));
    loadErrors.delete("shows");
    renderLoadErrors();
    renderShows();
  },
  (error) => {
    loadErrors.set("shows", `Couldn't load anime: ${error.message}`);
    renderLoadErrors();
  },
);
