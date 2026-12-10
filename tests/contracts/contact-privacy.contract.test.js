import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { afterEach, describe, expect, it } from "vitest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.join(__dirname, "..", "..");
const CONTACT_SCRIPT = fs.readFileSync(
  path.join(ROOT, "assets", "js", "contact-reveal.js"),
  "utf8"
);

const decode = (codes) => String.fromCharCode(...codes);
const email = decode([99, 97, 114, 101, 101, 114, 115, 64, 116, 111, 114, 114, 101, 115, 97, 108, 109, 101, 105, 100, 97, 46, 99, 111, 109]);
const phoneDigits = decode([51, 53, 49, 57, 54, 50, 48, 52, 54, 56, 50, 49]);

const publicContactSources = [
  "index.html",
  "home/index.html",
  "resume-site-only/index.html",
  "resume-site-only/reorganiza.html",
  "resume-site-only/script.js",
  "resume-site-only/supplemental-info.js",
  "general-it-software/index.html",
  "general-it-software/resume/index.html",
  "guestcentric-web-designer/index.html",
  "guestcentric-web-designer/resume/index.html",
  "rumos-web-developer-lisboa/index.html",
  "rumos-web-developer-lisboa/resume/index.html",
  "datadog-software-engineer/index.html",
  "resume-datadog/index.html",
  "general-it-software/resume/resume-site-only/index.html",
  "guestcentric-web-designer/resume/resume-site-only/index.html",
  "laranjazen-589420303/index.html",
  "programador-software-crm-salesforce/index.html",
  "resume/variants/capgemini-engineering/index.html",
  "resume/variants/celfocus/index.html",
  "resume/variants/create-it/index.html",
  "resume/variants/gmv/index.html",
  "resume/variants/noesis/index.html",
  "resume/variants/opensoft/index.html",
  "resume/variants/premium-minds/index.html",
  "rumos-web-developer-lisboa/resume/resume-site-only/index.html",
  "slb-ui-b1fae1/index.html",
  "slb-ui-b1fae1/resume/index.html",
  "ytech-fullstack-java-react/index.html",
  "ytech-fullstack-java-react/resume/index.html"
];

let dom;

afterEach(() => {
  dom?.window.close();
  dom = undefined;
});

describe("contact privacy contract", () => {
  it("keeps plaintext email and phone details out of requested public sources", () => {
    for (const relativePath of publicContactSources) {
      const source = fs.readFileSync(path.join(ROOT, relativePath), "utf8");
      expect(source, relativePath).not.toContain(email);
      expect(source, relativePath).not.toContain(phoneDigits);
    }
  });

  it("reveals a usable email link only after activation", () => {
    dom = new JSDOM(
      '<button type="button" data-contact-reveal="email">Reveal email</button>',
      { runScripts: "outside-only", url: "https://example.test/" }
    );
    dom.window.eval(CONTACT_SCRIPT);

    const button = dom.window.document.querySelector("button");
    button.click();

    const link = dom.window.document.querySelector("a");
    expect(link.textContent).toBe(email);
    expect(link.href).toBe(`mailto:${email}`);
  });

  it("reveals contact details before printing", () => {
    dom = new JSDOM(
      '<button type="button" data-contact-reveal="phone">Reveal phone</button>',
      { runScripts: "outside-only", url: "https://example.test/" }
    );
    dom.window.eval(CONTACT_SCRIPT);
    dom.window.dispatchEvent(new dom.window.Event("beforeprint"));

    const link = dom.window.document.querySelector("a");
    expect(link.href).toBe(`tel:+${phoneDigits}`);
    expect(link.textContent).toContain(phoneDigits.slice(-3));
  });
});
