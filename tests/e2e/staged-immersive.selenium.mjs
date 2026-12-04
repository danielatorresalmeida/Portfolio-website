import assert from "node:assert/strict";
import { By } from "selenium-webdriver";
import { buildChromeDriver, shouldRunBrowserChecks, startStaticServer } from "./_shared.mjs";

async function run() {
  if (!shouldRunBrowserChecks()) return;
  const stagedRoot = process.argv[2];
  if (!stagedRoot) throw Error("Pass the reviewed staged site directory.");
  for (const prefix of ["", "/Portfolio-website"]) {
    const server = await startStaticServer(stagedRoot, prefix);
    let driver;
    try {
      driver = await buildChromeDriver();
      await driver.manage().window().setRect({ width: 420, height: 900 });
      const base = server.baseUrl + prefix;
      await driver.get(base + "/immersive/");
      await driver.wait(async () => (await driver.findElement(By.id("enter")).isDisplayed()), 5000);
      assert.equal(await driver.executeScript("return document.documentElement.lang"), "en");
      assert(await driver.executeScript("return innerWidth <= 600"), "narrow viewport was not applied");
      assert(await driver.executeScript("return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1"), "immersive entry has horizontal overflow");
      await driver.findElement(By.id("language")).click();
      assert.equal(await driver.executeScript("return document.documentElement.lang"), "pt-PT");
      const fallback = await driver.findElement(By.css('#fallback a[href="../journey/#logic"]'));
      assert.match(await fallback.getText(), /Lógica/);
      await fallback.click();
      await driver.wait(async () => (await driver.findElement(By.id("chapter-nav")).isDisplayed()), 5000);
      assert.equal(await driver.executeScript("return document.documentElement.lang"), "pt-PT");
      assert.match(await driver.findElement(By.id("logic-title")).getText(), /lógica/i);
      assert.equal(new URL(await driver.getCurrentUrl()).hash, "#logic");
      assert(await driver.executeScript("return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1"), "reading route has horizontal overflow");
      for (const route of ["/demos/", "/ops/approval/private-ledger.mjs", "/docs/release-review-register.md"]) {
        const response = await fetch(base + route);
        assert.equal(response.status, 404, route + " must not be staged");
      }
      console.log("Staged immersive and reading routes passed at " + (prefix || "/") + " (viewport " + await driver.executeScript("return innerWidth") + "px)");
    } finally {
      if (driver) await driver.quit();
      await server.close();
    }
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
