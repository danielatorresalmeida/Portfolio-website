import process from "node:process";
import axe from "axe-core";
import { buildChromeDriver, shouldRunBrowserChecks, startStaticServer } from "../tests/e2e/_shared.mjs";

const PAGES = [
  { name: "portfolio-home", path: "/" },
  { name: "resume-site", path: "/resume-site-only/" },
  { name: "demo-requests-draft", path: "/demos/" },
  { name: "immersive-entry", path: "/immersive/" },
];

const AXE_OPTIONS = {
  runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] },
};

function formatViolation(violation) {
  const targets = violation.nodes
    .slice(0, 3)
    .map((node) => `${node.target.join(" ")}${node.failureSummary ? ` — ${node.failureSummary.replace(/\s+/g, " ")}` : ""}`)
    .join(" | ");
  return `${violation.id} (${violation.impact || "unknown"}): ${targets}`;
}

async function run() {
  if (!shouldRunBrowserChecks()) {
    console.log("Skipping accessibility checks. Set RUN_BROWSER_TESTS=true to run locally.");
    return;
  }

  const server = await startStaticServer();
  let driver;
  const failures = [];

  try {
    driver = await buildChromeDriver();

    for (const page of PAGES.flatMap(page => ['dark', 'light'].map(theme => ({ ...page, theme })))) {
      await driver.get(`${server.baseUrl}${page.path}`);
      await driver.executeScript(`
        if (document.documentElement.getAttribute('data-theme') !== arguments[0]) {
          document.getElementById('theme-toggle')?.click();
        }
      `, page.theme);
      await driver.executeScript("document.documentElement.classList.add('reduce-motion-checks')");
      // Measure the settled UI, not interpolated colors during initial theme setup.
      await driver.executeAsyncScript(`
        const done = arguments[arguments.length - 1];
        document.fonts.ready.then(() => Promise.all(
          document.getAnimations()
            .filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity)
            .map(animation => animation.finished.catch(() => {}))
        )).then(() => requestAnimationFrame(() => requestAnimationFrame(() => done())));
      `);
      await driver.executeScript(axe.source);

      const results = await driver.executeAsyncScript(
        `
          const done = arguments[arguments.length - 1];
          const options = arguments[0];
          window.axe
            .run(document, options)
            .then(done)
            .catch((error) => done({ __error: String(error) }));
        `,
        AXE_OPTIONS
      );

      if (results?.__error) {
        failures.push(`${page.name} (${page.theme}): axe runtime error: ${results.__error}`);
        continue;
      }

      const violations = results.violations || [];

      if (violations.length > 0) {
        violations.forEach((violation) => {
          failures.push(`${page.name} (${page.theme}): ${formatViolation(violation)}`);
        });
      }
    }
  } finally {
    if (driver) await driver.quit();
    await server.close();
  }

  if (failures.length > 0) {
    throw new Error(`Accessibility violations detected:\n- ${failures.join("\n- ")}`);
  }

  console.log("Accessibility checks passed with no WCAG A/AA violations.");
}

run().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
