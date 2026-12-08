import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ASCII_LOGO } from "./a008-ascii.js";
import { AsciiLogo, themeLogoFor } from "./ascii-logo.js";

test("theme logos match Deep Space and Cyberpunk while other themes keep ASCII", () => {
  assert.deepEqual(themeLogoFor("deep-space"), {
    src: "/logo_space.png",
    alt: "Deep Space Logo",
    className: "a008-space-logo",
  });
  assert.deepEqual(themeLogoFor("cyberpunk"), {
    src: "/logo_cyberpunk.png",
    alt: "Cyberpunk Logo",
    className: "a008-cyberpunk-logo",
  });
  assert.equal(themeLogoFor("neutral"), undefined);
  assert.equal(themeLogoFor("oldscool"), undefined);
});

test("ascii logo is the owner mark and stays out of the accessibility tree", () => {
  const html = renderToStaticMarkup(createElement(AsciiLogo));
  assert.match(html, /a008-empty-logo/u);
  assert.match(html, /aria-hidden="true"/u);
  assert.match(html, /@@@@@@@@@@@/u);
  assert.equal(html.includes("What would you like"), false);
  const art = ASCII_LOGO.replace(/^\n/u, "").replace(/\n$/u, "");
  const lines = art.split("\n");
  assert.equal(lines.length, 57);
  assert.ok(lines.every((line) => line.length <= 100));
});
