import puppeteer from 'puppeteer';

export function openBrowser() {
  return puppeteer.launch({
    headless: true,
    args: ['--disable-background-networking', '--no-first-run'],
    ...(process.env.PUPPETEER_EXECUTABLE_PATH ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH } : {}),
  });
}
