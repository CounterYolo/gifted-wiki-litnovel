// Opens the built tracker with the sheet and the font blocked (built-in copies only) and returns the page.
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
export const PAGE = pathToFileURL(resolve("tracker-claude.html")).href;
export async function openTracker(page){
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route(/^https?:\/\//, r => r.abort());   // no network: no sheet, no font
  await page.goto(PAGE);
  await page.waitForFunction(() => typeof hist === "function" && LOGROWS.length > 0);
  return errors;
}
export async function useChar(page, key){
  await page.evaluate(k => loadChar(k), key);
  await page.waitForFunction(k => CHAR === CHARS[k] && LOGROWS.length > 0, key);
}
