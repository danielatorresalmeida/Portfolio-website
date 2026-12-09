import { Builder } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { startPublicPreview } from "../../scripts/deployment/preview-public.mjs";

export function shouldRunBrowserChecks() {
  return process.env.CI === "true" || process.env.RUN_BROWSER_TESTS === "true";
}

export const startStaticServer = startPublicPreview;

export async function buildChromeDriver() {
  const options = new chrome.Options();
  options.addArguments(
    "--headless=new",
    "--disable-dev-shm-usage",
    "--disable-gpu",
    "--no-sandbox",
    "--window-size=1366,900"
  );

  if (process.env.CHROME_BIN) {
    options.setChromeBinaryPath(process.env.CHROME_BIN);
  }

  const builder = new Builder().forBrowser("chrome").setChromeOptions(options);
  if (process.env.CHROMEDRIVER_BIN) {
    builder.setChromeService(new chrome.ServiceBuilder(process.env.CHROMEDRIVER_BIN));
  }
  return builder.build();
}
