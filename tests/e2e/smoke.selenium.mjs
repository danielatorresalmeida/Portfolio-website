import assert from "node:assert/strict";
import process from "node:process";
import { By, Key } from "selenium-webdriver";
import { buildChromeDriver, shouldRunBrowserChecks, startStaticServer } from "./_shared.mjs";

async function waitFor(driver, condition, timeoutMs = 3000) {
  await driver.wait(async () => Boolean(await condition()), timeoutMs);
}

async function fillContactForm(driver) {
  const nameInput = await driver.findElement(By.id("contact-name"));
  const emailInput = await driver.findElement(By.id("contact-email"));
  const messageInput = await driver.findElement(By.id("contact-message"));

  await nameInput.clear();
  await nameInput.sendKeys("Smoke Test");
  await emailInput.clear();
  await emailInput.sendKeys("smoke@example.com");
  await messageInput.clear();
  await messageInput.sendKeys("Automated Selenium check.");
}

async function ensureEnglish(driver) {
  const html = await driver.findElement(By.css("html"));
  const lang = await html.getAttribute("lang");
  if (lang === "en") return;

  await driver.findElement(By.id("lang-toggle")).click();
  await waitFor(driver, async () => (await html.getAttribute("lang")) === "en");
}

async function checkEditorialTypography(driver, baseUrl) {
  for (const route of ["/", "/home/"]) {
    for (const width of [1366, 540]) {
      await driver.manage().window().setRect({ width, height: 900 });
      await driver.get(baseUrl + route);
      await ensureEnglish(driver);
      for (const lang of ["en", "pt-PT"]) {
        const html = await driver.findElement(By.css("html"));
        if ((await html.getAttribute("lang")) !== lang) {
          await driver.findElement(By.id("lang-toggle")).click();
          await waitFor(driver, async () => (await html.getAttribute("lang")) === lang);
        }
        for (const theme of ["dark", "light"]) {
          if ((await html.getAttribute("data-theme")) !== theme) {
            await driver.findElement(By.id("theme-toggle")).click();
            await waitFor(driver, async () => (await html.getAttribute("data-theme")) === theme);
          }
          const result = await driver.executeScript(`
            const headings = [...document.querySelectorAll(".hero h1, .section h2")];
            return {
              count: headings.length,
              serif: headings.every(el => getComputedStyle(el).fontFamily.startsWith("Georgia")),
              fits: headings.every(el => el.scrollWidth <= el.clientWidth + 2),
              body: getComputedStyle(document.body).fontFamily
            };
          `);
          const label = route + " " + width + " " + lang + " " + theme;
          assert.ok(result.count > 1 && result.serif, label + ": editorial headings");
          assert.ok(result.fits, label + ": headings fit their containers");
          assert.match(result.body, /system-ui/, label + ": readable UI font");
        }
      }
    }
  }
  console.log("Editorial typography passed on both routes, languages, themes and viewport sizes.");

  // The other editorial pages must consume the same font roles.
  for (const [route, heading] of [
    ["/resume-site-only/", ".identity h1"],
    ["/journey/", ".hero h1"],
    ["/immersive/", ".entry h1"],
    ["/projects/opus/", ".hero h1"]
  ]) {
    await driver.get(baseUrl + route);
    const typography = await driver.executeScript(`
      const root = getComputedStyle(document.documentElement);
      const element = document.querySelector(arguments[0]);
      return {
        display: root.getPropertyValue("--ta-font-display").trim(),
        bodyToken: root.getPropertyValue("--ta-font-body").trim(),
        heading: element ? getComputedStyle(element).fontFamily : "",
        body: getComputedStyle(document.body).fontFamily
      };
    `, heading);
    assert.match(typography.display, /^Georgia,/i, route + ": shared display token");
    assert.match(typography.bodyToken, /^system-ui,/i, route + ": shared body token");
    assert.match(typography.heading, /^Georgia,/i, route + ": display font");
    assert.match(typography.body, /^system-ui,/i, route + ": body font");
  }
  console.log("Shared typography roles verified across CV, Journey, immersive entry and OPUS.");
}

async function checkStickyNavigation(driver, baseUrl) {
  for (const route of ["/", "/home/"]) {
    for (const width of [1366, 540]) {
      await driver.manage().window().setRect({ width, height: 900 });
      await driver.get(baseUrl + route);
      await driver.executeScript(`
        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo(0, 700);
      `);
      const label = route + " " + width;
      await driver.wait(async () => await driver.executeScript(`
        const rect = document.querySelector(".topbar").getBoundingClientRect();
        return window.scrollY > 500 && Math.abs(rect.top) <= 2 && rect.bottom > 0;
      `), 5000, label + ": header stays visible while scrolling");

      const toggle = await driver.findElement(By.id("nav-toggle"));
      if (await toggle.isDisplayed()) {
        await toggle.click();
        await waitFor(driver, async () => (await toggle.getAttribute("aria-expanded")) === "true");
      }
      await driver.findElement(By.css('#main-nav a[href="#about"]')).click();
      await driver.wait(async () => await driver.executeScript(`
        const header = document.querySelector(".topbar").getBoundingClientRect();
        const target = document.querySelector("#about").getBoundingClientRect();
        return location.hash === "#about" && Math.abs(header.top) <= 2 &&
          target.top >= header.bottom - 2 && target.top <= header.bottom + 32 &&
          !document.querySelector(".topbar").classList.contains("menu-open");
      `), 5000, label + ": anchor navigation clears header and closes mobile menu");
    }
  }
  console.log("Sticky navigation and unobscured anchor targets passed on both portfolio routes and viewport sizes.");
}

async function run() {
  if (!shouldRunBrowserChecks()) {
    console.log("Skipping Selenium smoke tests. Set RUN_BROWSER_TESTS=true to run locally.");
    return;
  }

  const server = await startStaticServer();
  let driver;

  try {
    driver = await buildChromeDriver();
    await driver.get(`${server.baseUrl}/`);
    await driver.manage().window().setRect({ width: 820, height: 1000 });

    const topbar = await driver.findElement(By.css(".topbar"));
    const navToggle = await driver.findElement(By.id("nav-toggle"));
    if (await navToggle.isDisplayed()) {
      await navToggle.click();
      await waitFor(driver, async () => (await topbar.getAttribute("class")).includes("menu-open"));
      await driver.actions().sendKeys(Key.ESCAPE).perform();
      await waitFor(driver, async () => !(await topbar.getAttribute("class")).includes("menu-open"));
    }

    const root = await driver.findElement(By.css("html"));
    const initialTheme = await root.getAttribute("data-theme");
    await driver.findElement(By.id("theme-toggle")).click();
    const updatedTheme = await root.getAttribute("data-theme");
    assert.notEqual(updatedTheme, initialTheme);

    await driver.findElement(By.id("lang-toggle")).click();
    await waitFor(driver, async () => (await driver.findElement(By.css("html")).getAttribute("lang")) === "pt-PT");
    await driver.navigate().refresh();
    await waitFor(driver, async () => (await driver.findElement(By.css("html")).getAttribute("lang")) === "pt-PT");
    assert.equal(await (await driver.findElement(By.css("html"))).getAttribute("data-theme"), updatedTheme);

    await driver.executeScript(`
      document.documentElement.style.scrollBehavior = 'auto';
      window.__openCalls = [];
      window.open = (...args) => { window.__openCalls.push(args); return null; };
      const firstLiveLink = document.querySelector(".card[data-href] .links a");
      if (firstLiveLink) firstLiveLink.addEventListener("click", (event) => event.preventDefault());
    `);
    const firstCardBody = await driver.findElement(By.css(".card[data-href] .card-body"));
    await driver.executeScript("arguments[0].scrollIntoView({ behavior: 'instant', block: 'center' });", firstCardBody);
    await firstCardBody.click();
    assert.equal(await driver.executeScript("return window.__openCalls.length;"), 1);

    const firstLiveLink = await driver.findElement(By.css(".card[data-href] .links a"));
    await firstLiveLink.click();
    assert.equal(await driver.executeScript("return window.__openCalls.length;"), 1);

    await ensureEnglish(driver);

    await driver.executeScript("window.fetch = async () => ({ ok: true });");
    await fillContactForm(driver);
    await driver.findElement(By.css("#contact-form button[type='submit']")).click();
    await waitFor(driver, async () => {
      const status = await driver.findElement(By.id("contact-status"));
      const classes = (await status.getAttribute("class")) || "";
      return classes.includes("success");
    });

    await driver.executeScript("window.fetch = async () => { throw new Error('network'); };");
    await fillContactForm(driver);
    await driver.findElement(By.css("#contact-form button[type='submit']")).click();
    await waitFor(driver, async () => {
      const status = await driver.findElement(By.id("contact-status"));
      const classes = (await status.getAttribute("class")) || "";
      return classes.includes("error");
    });

    await checkEditorialTypography(driver, server.baseUrl);
    await checkStickyNavigation(driver, server.baseUrl);
  } finally {
    if (driver) await driver.quit();
    await server.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
