import { chromium } from 'playwright';

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe'
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1800);
await page.screenshot({ path: 'D:/VibeCoding/Personal web/v2/.qa-screenshots/home-anime-dynamic-pc.png', fullPage: false });
await page.screenshot({ path: 'D:/VibeCoding/Personal web/v2/.qa-screenshots/home-anime-dynamic-fullpage.png', fullPage: true });
await browser.close();
