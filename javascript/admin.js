import {
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  onValue,
  push,
  ref,
  remove,
  set,
  update,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { auth, database } from "./firebase.js";
import { createElement, setMessage } from "./common.js";

const notice = document.querySelector("#admin-notice");
const publisherForm = document.querySelector("#publisher-form");
const showForm = document.querySelector("#show-form");
const publisherList = document.querySelector("#publisher-list");
const showList = document.querySelector("#admin-show-list");
const publisherSelect = showForm.elements.publisher_id;
const views = [...document.querySelectorAll("[data-admin-view]")];
const tabs = [...document.querySelectorAll("[data-view-target]")];

let publishers = {};
let shows = {};
let unsubscribePublishers;
let unsubscribeShows;
const dataErrors = {};

function renderDataErrors() {
  const messages = Object.values(dataErrors);
  setMessage(notice, messages.join(" "), messages.length ? "error" : "");
}

function renderPublisherList() {
  publisherList.replaceChildren();
  const entries = Object.entries(publishers);
  if (!entries.length) {
    publisherList.append(createElement("p", "list-empty", "No publishers yet."));
    return;
  }

  for (const [id, publisher] of entries) {
    const item = createElement("article", "manage-item");
    const info = createElement("div", "manage-item__info");
    info.append(
      createElement("strong", "", publisher.name || "Untitled publisher"),
      createElement("span", "", publisher.url || "No website"),
    );
    const actions = createElement("div", "manage-item__actions");
    const edit = createElement("button", "button button--small button--quiet", "Edit");
    edit.type = "button";
    edit.addEventListener("click", () => {
      publisherForm.elements.id.value = id;
      publisherForm.elements.name.value = publisher.name || "";
      publisherForm.elements.logo.value = publisher.logo || "";
      publisherForm.elements.url.value = publisher.url || "";
      publisherForm.querySelector("[type=submit]").textContent = "Save changes";
      publisherForm.elements.name.focus();
    });
    const removeButton = createElement("button", "button button--small button--danger", "Delete");
    removeButton.type = "button";
    removeButton.addEventListener("click", async () => {
      const relatedShows = Object.values(shows).filter((show) => show.publisher_id === id);
      if (relatedShows.length) {
        setMessage(
          notice,
          `This publisher is used by ${relatedShows.length} anime title${relatedShows.length === 1 ? "" : "s"}. Reassign or delete those titles first.`,
          "error",
        );
        return;
      }
      if (!window.confirm(`Delete "${publisher.name || "this publisher"}"?`)) return;
      try {
        await remove(ref(database, `publishers/${id}`));
        setMessage(notice, "Publisher deleted.", "success");
      } catch (error) {
        setMessage(notice, `Couldn't delete publisher: ${error.message}`, "error");
      }
    });
    actions.append(edit, removeButton);
    item.append(info, actions);
    publisherList.append(item);
  }
}

function renderShowList() {
  showList.replaceChildren();
  const entries = Object.entries(shows);
  if (!entries.length) {
    showList.append(createElement("p", "list-empty", "No anime titles yet."));
    return;
  }

  for (const [id, show] of entries) {
    const item = createElement("article", "manage-item");
    const info = createElement("div", "manage-item__info");
    const meta = [
      show.release_year || "",
      publishers[show.publisher_id]?.name || "No publisher",
      show.IMDb_rating ? `IMDb ${show.IMDb_rating}` : "",
    ].filter(Boolean);
    info.append(
      createElement("strong", "", show.name || "Untitled anime"),
      createElement("span", "", meta.join(" · ")),
    );
    const actions = createElement("div", "manage-item__actions");
    const edit = createElement("button", "button button--small button--quiet", "Edit");
    edit.type = "button";
    edit.addEventListener("click", () => {
      showForm.elements.id.value = id;
      for (const key of ["name", "release_year", "image", "url", "IMDb_rating", "IMDb_url", "publisher_id"]) {
        showForm.elements[key].value = show[key] ?? "";
      }
      showForm.querySelector("[type=submit]").textContent = "Save changes";
      showForm.elements.name.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    const removeButton = createElement("button", "button button--small button--danger", "Delete");
    removeButton.type = "button";
    removeButton.addEventListener("click", async () => {
      if (!window.confirm(`Delete "${show.name || "this anime"}"?`)) return;
      try {
        await remove(ref(database, `shows/${id}`));
        setMessage(notice, "Anime title deleted.", "success");
      } catch (error) {
        setMessage(notice, `Couldn't delete anime: ${error.message}`, "error");
      }
    });
    actions.append(edit, removeButton);
    item.append(info, actions);
    showList.append(item);
  }
}

function renderPublisherOptions() {
  const selected = publisherSelect.value;
  publisherSelect.replaceChildren(new Option("Select a publisher", ""));
  for (const [id, publisher] of Object.entries(publishers)) {
    publisherSelect.add(new Option(publisher.name || "Untitled publisher", id));
  }
  if (publishers[selected]) publisherSelect.value = selected;
}

function resetForm(form, buttonText) {
  form.reset();
  form.elements.id.value = "";
  form.querySelector("[type=submit]").textContent = buttonText;
}

publisherForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = publisherForm.elements.id.value;
  const data = {
    name: publisherForm.elements.name.value.trim(),
    logo: publisherForm.elements.logo.value.trim(),
    url: publisherForm.elements.url.value.trim(),
  };
  try {
    if (id) await update(ref(database, `publishers/${id}`), data);
    else await set(push(ref(database, "publishers")), data);
    resetForm(publisherForm, "Add publisher");
    setMessage(notice, id ? "Publisher updated." : "Publisher added.", "success");
  } catch (error) {
    setMessage(notice, `Couldn't save publisher: ${error.message}`, "error");
  }
});

showForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = showForm.elements.id.value;
  const releaseYear = showForm.elements.release_year.value;
  const ratingValue = showForm.elements.IMDb_rating.value.trim();
  const data = {
    name: showForm.elements.name.value.trim(),
    release_year: releaseYear ? Number(releaseYear) : "",
    image: showForm.elements.image.value.trim(),
    url: showForm.elements.url.value.trim(),
    IMDb_rating: ratingValue ? Number(ratingValue) : "",
    IMDb_url: showForm.elements.IMDb_url.value.trim(),
    publisher_id: showForm.elements.publisher_id.value,
  };
  try {
    if (id) await update(ref(database, `shows/${id}`), data);
    else await set(push(ref(database, "shows")), data);
    resetForm(showForm, "Add anime");
    setMessage(notice, id ? "Anime title updated." : "Anime title added.", "success");
  } catch (error) {
    setMessage(notice, `Couldn't save anime: ${error.message}`, "error");
  }
});

publisherForm.querySelector("[data-cancel]").addEventListener("click", () => {
  resetForm(publisherForm, "Add publisher");
});
showForm.querySelector("[data-cancel]").addEventListener("click", () => {
  resetForm(showForm, "Add anime");
});

document.querySelector("#sign-out").addEventListener("click", async () => {
  try {
    await signOut(auth);
    window.location.replace("login.html");
  } catch (error) {
    setMessage(notice, `Couldn't sign out: ${error.message}`, "error");
  }
});

for (const tab of tabs) {
  tab.addEventListener("click", () => {
    tabs.forEach((item) => item.classList.toggle("is-active", item === tab));
    views.forEach((view) => {
      view.hidden = view.dataset.adminView !== tab.dataset.viewTarget;
    });
  });
}

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.replace("login.html");
    return;
  }
  document.querySelector("#admin-email").textContent = user.email || "Signed in";

  unsubscribePublishers = onValue(
    ref(database, "publishers"),
    (snapshot) => {
      publishers = snapshot.val() || {};
      renderPublisherOptions();
      renderPublisherList();
      renderShowList();
      delete dataErrors.publishers;
      renderDataErrors();
    },
    (error) => {
      dataErrors.publishers = `Couldn't load publishers: ${error.message}`;
      renderDataErrors();
    },
  );
  unsubscribeShows = onValue(
    ref(database, "shows"),
    (snapshot) => {
      shows = snapshot.val() || {};
      renderShowList();
      delete dataErrors.shows;
      renderDataErrors();
    },
    (error) => {
      dataErrors.shows = `Couldn't load anime: ${error.message}`;
      renderDataErrors();
    },
  );
});

window.addEventListener("beforeunload", () => {
  unsubscribePublishers?.();
  unsubscribeShows?.();
});
