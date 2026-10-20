import { createRng } from "@dt/core";
import { describe, expect, it } from "vitest";
import { htmlToText, sanitizeHtml } from "../src/html.js";

describe("sanitizeHtml", () => {
  it("keeps the formatting and table markup of the grammar pages", () => {
    const html =
      '<div class="tbl"><table><thead><tr><th>Nom.</th></tr></thead><tbody><tr><td>de<b>r</b></td></tr></tbody></table></div><ul class="rules"><li><strong>A</strong></li></ul>';
    expect(sanitizeHtml(html)).toBe(html);
  });

  it("quotes unquoted class attributes", () => {
    expect(sanitizeHtml("neu<b class=e>en</b>")).toBe('neu<b class="e">en</b>');
  });

  it("removes scripts, event handlers, styles, links and unknown tags", () => {
    expect(sanitizeHtml('<p onclick="steal()" style="color:red" class="x">Hi</p>')).toBe('<p class="x">Hi</p>');
    expect(sanitizeHtml("a<script>alert(1)</script>b<style>p{}</style>c")).toBe("abc");
    expect(sanitizeHtml('<a href="javascript:alert(1)">Link</a><img src=x onerror=alert(1)>')).toBe("Link");
    expect(sanitizeHtml("<iframe src='https://example.org'></iframe>ok")).toBe("ok");
    expect(sanitizeHtml('<b class="e javascript:x() &quot;">x</b>')).toBe('<b class="e">x</b>');
    expect(sanitizeHtml("<!-- note -->text")).toBe("text");
  });

  it("escapes stray brackets and ampersands but keeps entities", () => {
    expect(sanitizeHtml("a < b > c & d &amp; &lt; &#8222;")).toBe("a &lt; b &gt; c &amp; d &amp; &lt; &#8222;");
    expect(sanitizeHtml("<ä>")).toBe("&lt;ä&gt;");
  });

  it("normalises line breaks and is idempotent", () => {
    expect(sanitizeHtml("a<br/>b<BR >c</br>")).toBe("a<br>b<br>c");
    const rng = createRng("sanitize");
    const parts = [
      "<b>",
      "</b>",
      "<p class=x>",
      "<script>",
      "</script>",
      "<",
      ">",
      "&",
      "&amp;",
      "text ",
      '"',
      "<br/>",
      "<img>",
    ];
    for (let i = 0; i < 300; i++) {
      const input = Array.from({ length: 12 }, () => rng.pick(parts)).join("");
      const once = sanitizeHtml(input);
      expect(sanitizeHtml(once), input).toBe(once);
    }
  });
});

describe("htmlToText", () => {
  it("strips tags and decodes entities", () => {
    expect(htmlToText('de<b class="e">r</b> &amp; &lt;x&gt; &#8222;a&#x201C;')).toBe("der & <x> „a“");
  });
});
