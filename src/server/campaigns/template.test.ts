import { describe, expect, it } from "vitest";
import { renderTemplate } from "./template";

describe("renderTemplate", () => {
  it("replaces known merge tags", () => {
    expect(renderTemplate("Hi {{firstName}}!", { firstName: "Ana" })).toBe("Hi Ana!");
  });

  it("tolerates whitespace inside tags", () => {
    expect(renderTemplate("Hi {{ firstName }}", { firstName: "Ana" })).toBe("Hi Ana");
  });

  it("renders unknown or empty tags as empty string", () => {
    expect(renderTemplate("Hi {{nope}}{{firstName}}.", { firstName: null })).toBe("Hi .");
  });

  it("escapes HTML in values when html option is set", () => {
    expect(
      renderTemplate("<p>{{firstName}}</p>", { firstName: `<script>"x"&'` }, { html: true }),
    ).toBe("<p>&lt;script&gt;&quot;x&quot;&amp;&#39;</p>");
  });

  it("does not escape values for plain text", () => {
    expect(renderTemplate("{{firstName}}", { firstName: "<b>" })).toBe("<b>");
  });
});
