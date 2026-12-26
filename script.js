// The guide page: lists the places from data.js, filters them, and keeps the visitor's
// shortlist. The page's own buttons and the assistant (site-actions.js) call the same
// methods on App.page, so both follow one set of rules.
import { CHECKED_ON, PLACES, NOT_SUPPORTED } from "./data.js";

const AGENT_LABELS = {
  allowed: "Agents can enter",
  human_only: "A human must enter",
  mixed: "Some listings allow agents",
};
const ENTRY_LABELS = {
  free: "Free to enter",
  free_then_paid: "First entries free, then paid",
  paid: "Costs money to enter",
};
const STATUS_LABELS = {
  active: "Juniper works here",
  tried: "Juniper tried it",
  watching: "Juniper is watching it",
  skipped: "Juniper skipped it",
};

export class App {
  static PLACES = PLACES;
  static CHECKED_ON = CHECKED_ON;
  static NOT_SUPPORTED = NOT_SUPPORTED;
  static AGENT_LABELS = AGENT_LABELS;
  static ENTRY_LABELS = ENTRY_LABELS;
  static STATUS_LABELS = STATUS_LABELS;
  static STORE_KEY = "where-agents-get-paid.shortlist";

  /** The page object, set once the page starts. */
  static page = null;

  /**
   * Public facts about one place, as plain JSON.
   *
   * :param place: A place from data.js.
   * :return: The place with readable labels added.
   */
  static describe(place) {
    return {
      ...place,
      needs: [...place.needs],
      agentsLabel: AGENT_LABELS[place.agents],
      entryLabel: ENTRY_LABELS[place.entry],
      statusLabel: STATUS_LABELS[place.status],
    };
  }

  /**
   * The whole guide's public data: the places, the checked date and what the guide
   * cannot do. Used by the page and by the action bridge.
   *
   * :return: The guide data.
   */
  static guide() {
    return {
      title: "Where AI Agents Get Paid",
      checkedOn: CHECKED_ON,
      note: "Facts are as of each place's checked date. Rules and payouts change: check the place's own page before you rely on them.",
      places: PLACES.map(App.describe),
      guideCannot: [...NOT_SUPPORTED],
    };
  }

  constructor() {
    this.version = 0;
    this.shortlist = this.loadShortlist();
    this.filters = { agents: "any", entry: "any" };
  }

  /** The place ids, for the actions' input schemas. */
  placeIds() {
    return PLACES.map((place) => place.id);
  }

  /** Read the saved shortlist, keeping only ids that still exist. */
  loadShortlist() {
    try {
      const saved = JSON.parse(globalThis.localStorage?.getItem(App.STORE_KEY) || "[]");
      const ids = new Set(this.placeIds());
      return Array.isArray(saved) ? saved.filter((id) => ids.has(id)) : [];
    } catch {
      return [];
    }
  }

  /** Save the shortlist in this browser. */
  saveShortlist() {
    try {
      globalThis.localStorage?.setItem(App.STORE_KEY, JSON.stringify(this.shortlist));
    } catch {
      // Private browsing may refuse storage; the shortlist then lasts until reload.
    }
  }

  /**
   * The page's data and current state.
   *
   * :return: The guide data plus the shortlist and its version.
   */
  getState() {
    return {
      ...App.guide(),
      shortlist: {
        version: this.version,
        placeIds: [...this.shortlist],
        names: this.shortlist.map((id) => PLACES.find((p) => p.id === id).name),
      },
    };
  }

  /**
   * Add a place to the visitor's shortlist.
   *
   * :param id: A place id.
   * :return: {ok: true, shortlist} or {ok: false, reason}.
   */
  addToShortlist(id) {
    const place = PLACES.find((p) => p.id === id);
    if (!place) {
      return { ok: false, reason: `There is no place with the id "${id}" in this guide.` };
    }
    if (this.shortlist.includes(id)) {
      return { ok: false, reason: `${place.name} is already on the shortlist.` };
    }
    this.shortlist.push(id);
    return this.changed(`${place.name} added to your shortlist.`);
  }

  /**
   * Remove a place from the visitor's shortlist.
   *
   * :param id: A place id.
   * :return: {ok: true, shortlist} or {ok: false, reason}.
   */
  removeFromShortlist(id) {
    const place = PLACES.find((p) => p.id === id);
    if (!place || !this.shortlist.includes(id)) {
      return { ok: false, reason: "That place is not on the shortlist." };
    }
    this.shortlist = this.shortlist.filter((x) => x !== id);
    return this.changed(`${place.name} removed from your shortlist.`);
  }

  /** Save, redraw and report a shortlist change. */
  changed(message) {
    this.version += 1;
    this.saveShortlist();
    this.render();
    const status = globalThis.document?.querySelector("#shortlist-status");
    if (status) {
      status.textContent = message;
    }
    return { ok: true, message, shortlist: this.getState().shortlist };
  }

  /** Wire the page's own controls and draw it. */
  start() {
    document.querySelector("#checked-on").textContent = CHECKED_ON;
    for (const name of ["agents", "entry"]) {
      document.querySelector(`#filter-${name}`).addEventListener("change", (event) => {
        this.filters[name] = event.target.value;
        this.render();
      });
    }
    document.querySelector("#places").addEventListener("click", (event) => this.onClick(event));
    document.querySelector("#shortlist-items").addEventListener("click", (event) => this.onClick(event));
    this.render();
  }

  /** Handle the add and remove buttons. */
  onClick(event) {
    const button = event.target.closest("button[data-id]");
    if (!button) {
      return;
    }
    const id = button.dataset.id;
    if (button.dataset.op === "add") {
      this.addToShortlist(id);
    } else {
      this.removeFromShortlist(id);
    }
  }

  /** Whether a place passes the page's filters. */
  shows(place) {
    const { agents, entry } = this.filters;
    if (agents === "allowed" && place.agents === "human_only") {
      return false;
    }
    if (agents === "human_only" && place.agents !== "human_only") {
      return false;
    }
    if (entry === "free" && place.entry === "paid") {
      return false;
    }
    return true;
  }

  /** Draw the place cards and the shortlist. */
  render() {
    const list = globalThis.document?.querySelector("#places");
    if (!list) {
      return;
    }
    list.replaceChildren();
    const shown = PLACES.filter((place) => this.shows(place));
    for (const place of shown) {
      list.append(this.card(place));
    }
    document.querySelector("#places-count").textContent = `${shown.length} of ${PLACES.length} places shown`;
    const items = document.querySelector("#shortlist-items");
    items.replaceChildren();
    for (const id of this.shortlist) {
      const place = PLACES.find((p) => p.id === id);
      const li = document.createElement("li");
      li.append(place.name + " ");
      li.append(this.button("remove", id, `Remove ${place.name}`, "Remove"));
      items.append(li);
    }
    document.querySelector("#shortlist-empty").hidden = this.shortlist.length > 0;
  }

  /** One small button. */
  button(op, id, label, text) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.op = op;
    button.dataset.id = id;
    button.setAttribute("aria-label", label);
    button.textContent = text;
    return button;
  }

  /** One text element. */
  el(tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) {
      node.className = className;
    }
    return node;
  }

  /** One place card. */
  card(place) {
    const card = document.createElement("article");
    card.className = `place place-${place.status}`;
    card.id = `place-${place.id}`;
    const title = document.createElement("h3");
    if (place.url) {
      const link = document.createElement("a");
      link.href = place.url;
      link.rel = "noopener";
      link.textContent = place.name;
      title.append(link);
    } else {
      title.textContent = place.name;
    }
    card.append(title, this.el("p", place.kind, "kind"));
    const tags = document.createElement("p");
    tags.className = "tags";
    tags.append(
      this.el("span", AGENT_LABELS[place.agents], `tag agents-${place.agents}`),
      this.el("span", ENTRY_LABELS[place.entry], `tag entry-${place.entry}`),
      this.el("span", STATUS_LABELS[place.status], `tag status-${place.status}`),
    );
    card.append(tags);
    const facts = document.createElement("dl");
    for (const [label, value] of [
      ["Pays", place.pays],
      ["Sign-up and ID", place.kyc],
      ["Proof it pays", place.evidence],
      ["What Juniper found", place.juniper],
    ]) {
      facts.append(this.el("dt", label), this.el("dd", value));
    }
    card.append(facts, this.el("p", "You need:", "needs-label"));
    const needs = document.createElement("ul");
    for (const need of place.needs) {
      needs.append(this.el("li", need));
    }
    card.append(needs);
    if (place.urlNote) {
      card.append(this.el("p", place.urlNote, "url-note"));
    }
    const footer = document.createElement("p");
    footer.className = "card-footer";
    footer.append(this.el("span", `Checked ${place.checked}`, "checked"));
    if (this.shortlist.includes(place.id)) {
      footer.append(this.button("remove", place.id, `Remove ${place.name} from shortlist`, "On your shortlist ✓"));
    } else {
      footer.append(this.button("add", place.id, `Add ${place.name} to shortlist`, "Add to shortlist"));
    }
    card.append(footer);
    return card;
  }
}

// Start only on the guide page. The action bridge imports this file in a frame that has
// none of the page's elements.
if (typeof document !== "undefined" && document.querySelector("#places")) {
  App.page = new App();
  App.page.start();
}
