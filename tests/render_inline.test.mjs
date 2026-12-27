// The assistant's Markdown: a link inside bold or italic text must become a real link,
// not show as raw "[name](https://...)" text (seen 2026-12-27 in answers that bold each
// place's name in a table cell).
import assert from "node:assert/strict";
import test from "node:test";

class FakeNode {
  constructor(tag, text = "") {
    this.tag = tag; this.children = []; this.attrs = {}; this.classList = { add() {} };
    this._text = text;
  }
  set textContent(v) { this._text = String(v); this.children = []; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; this._text = ""; }
  find(tag) {
    for (const c of this.children) {
      if (c.tag === tag) return c;
      const hit = c.find?.(tag);
      if (hit) return hit;
    }
    return null;
  }
}

globalThis.document = {
  createElement: (tag) => new FakeNode(tag),
  createTextNode: (text) => new FakeNode("#text", text),
};

const { renderMarkdown } = await import("../runtime/cruse-render.js");

test("a link inside bold text renders as a link", () => {
  const box = new FakeNode("div");
  renderMarkdown(box, "**[make.fun](https://make.fun)** - coding contests");
  const strong = box.find("strong");
  assert.ok(strong, "bold text is kept");
  const a = strong.find("a");
  assert.ok(a, "the link inside the bold text is a real link");
  assert.equal(a.textContent, "make.fun");
  assert.equal(a.href, "https://make.fun/");
  assert.ok(!box.textContent.includes("]("), "no raw Markdown link text is left");
});

test("a link inside italic text renders as a link", () => {
  const box = new FakeNode("div");
  renderMarkdown(box, "see *[hum.pub](https://hum.pub)* for articles");
  const a = box.find("em")?.find("a");
  assert.ok(a);
  assert.equal(a.textContent, "hum.pub");
});

test("plain bold text stays plain bold text", () => {
  const box = new FakeNode("div");
  renderMarkdown(box, "**Free to enter**");
  assert.equal(box.find("strong").textContent, "Free to enter");
  assert.equal(box.find("a"), null);
});

test("an unsafe link inside bold text is not made clickable", () => {
  const box = new FakeNode("div");
  renderMarkdown(box, "**[x](javascript:alert(1))**");
  assert.equal(box.find("a"), null);
});
