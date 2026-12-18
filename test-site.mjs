import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { openBrowser } from './dev-browser.mjs';
import { startPreview } from './preview.mjs';

const preview = await startPreview();
let browser;
const references = [
  ['/', 'vi', 'vi'], ['/en/', 'en', 'en'], ['/ja/', 'ja', 'en'],
  ['/zh-hans/', 'zh-Hans', 'cn'], ['/zh-hant/', 'zh-Hant', 'tw'],
];
const widths = [320, 360, 600, 768, 821, 900, 1024, 1100, 1216, 1440];
const errors = [];
try {
  browser = await openBrowser();
  const page = await browser.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.setRequestInterception(true);
  page.on('request', request => {
    if (request.url().startsWith(preview.origin + '/') && request.resourceType() !== 'document' && new URL(request.url()).pathname.endsWith('.pdf')) return request.abort();
    return request.url().startsWith(preview.origin + '/') ? request.continue() : request.abort();
  });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  for (const [route, lang, br] of references) {
    for (const width of widths) {
      await page.setViewport({ width, height: 900 });
      await page.goto(preview.origin + route, { waitUntil: 'load' });
      const layout = await page.evaluate(() => {
        const visible = el => !!el?.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
        const inside = el => { const r = el.getBoundingClientRect(); return r.x >= -.5 && r.right <= innerWidth + .5; };
        const clickable = el => {
          const r = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
        };
        const nav = document.querySelector('nav');
        const navAtTop = nav.getBoundingClientRect().top === 0;
        const contacts = [...document.querySelectorAll('a[href^="tel:"], a[href^="mailto:"]')];
        const translatedCta = document.querySelector('#contact a[data-key="cta-btn"]');
        window.scrollTo({top: document.documentElement.scrollHeight, behavior: 'instant'});
        return {
          lang: document.documentElement.lang,
          over: document.documentElement.scrollWidth > innerWidth,
          nav: [...nav.querySelectorAll('a,button')].filter(visible).every(inside),
          navAtTop,
          topbar: Boolean(document.querySelector('.topbar')),
          contacts: contacts.every(el => el.closest('footer #footerContact') && visible(el) && inside(el) && clickable(el)),
          contactLinks: contacts.map(el => el.getAttribute('href')),
          contactTexts: contacts.map(el => el.lastElementChild.textContent),
          cta: translatedCta.getAttribute('href'),
          placeholders: document.querySelectorAll('a[href="#"]').length,
          favicon: document.querySelector('link[rel="icon"]').getAttribute('href'),
          brochure: document.querySelector('.br-card.active')?.dataset.lang,
        };
      });
      assert.deepEqual(layout,{lang,over:false,nav:true,navAtTop:true,topbar:false,contacts:true,contactLinks:['tel:+84363798891','mailto:vophien@datviet2.com'],contactTexts:['0363798891','vophien@datviet2.com'],cta:'#footerContact',placeholders:0,favicon:'/images/favicon.svg',brochure:br}, route+' '+width);
    }
    await page.setViewport({width:320,height:900});
    await page.goto(preview.origin + route, {waitUntil:'load'});
    const checkActive = selector => page.$eval(selector, el => el === document.activeElement);
    await page.focus('#navToggle');
    await page.keyboard.press('Enter');
    assert.equal(await checkActive('#navMenu a:first-child'), true, route);
    await page.keyboard.press('Escape');
    assert.equal(await checkActive('#navToggle'), true, route);
    await page.focus('#langToggle');
    await page.keyboard.press('Enter');
    assert.equal(await page.$eval('#langToggle', el => el.getAttribute('aria-expanded')), 'true');
    await page.keyboard.press('Tab');
    assert.equal(await page.$eval('#langFlags', el => el.contains(document.activeElement)),true);
    await page.keyboard.press('Escape');
    assert.equal(await checkActive('#langToggle'), true, route);

    await page.focus('#contact a[data-key="cta-btn"]');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => location.hash === '#footerContact' && document.activeElement.id === 'footerContact');

    await page.focus('a.viewall');
    await page.keyboard.press('Enter');
    assert.equal(await page.$eval('#whListGrid', el => el.getClientRects().length > 0 && el === document.activeElement), true, route);
    assert.equal(new URL(page.url()).hash, '#whListGrid');
    await page.focus('[data-key="infra-btn"]');
    await page.keyboard.press('Enter');
    assert.equal(await page.$eval('#lightbox', el => el.open), true);
    assert.equal(await checkActive('.lightbox-close'), true);
    assert.match(await page.$eval('#lightboxImg', el => el.src), /aerial1/);
    await page.keyboard.press('ArrowRight');
    assert.match(await page.$eval('#lightboxImg', el => el.src), /timeline/);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('lightbox').open && document.activeElement.dataset.key === 'infra-btn');
    await page.focus('a.about-photo');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.getElementById('lightbox').open && document.getElementById('lightboxImg').getAttribute('src').includes('overview'), {timeout:3000}).catch(async error => {console.log('overview state', await page.evaluate(() => ({active:document.activeElement.outerHTML.slice(0,180), link:document.querySelector('a.about-photo').outerHTML.slice(0,180), open:document.querySelector('#lightbox').open, src:document.querySelector('#lightboxImg').src, href:location.href}))); throw error;});
    assert.equal(await page.$eval('.lightbox-next', el => el.hidden), true);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('lightbox').open && document.activeElement.classList.contains('about-photo'));

    assert.equal(await page.$eval('#heroPause', el => el.classList.contains('paused')), true);
    await page.click('.hero-dot:nth-of-type(3)');
    assert.equal(await page.$eval('.hero-dot:nth-of-type(3)', el => el.getAttribute('aria-current')), 'true');

    await page.setJavaScriptEnabled(false);
    await page.goto(preview.origin + route, {waitUntil:'load'});
    const fallback = await page.evaluate(() => {
      const shown = el => !!el?.getClientRects().length && el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
      const hero = document.querySelector('#heroBg');
      return {
        nav: [...document.querySelectorAll('#navMenu a, #langFlags a')].every(shown),
        hero: shown(hero) && getComputedStyle(hero).backgroundImage.includes('hero-1.webp'),
        reveal: [...document.querySelectorAll('.reveal')].filter(e => !e.matches('.s-center:has(#unitsBtn,#whListBtn)')).every(shown),
        contact: shown(document.getElementById('contact')) && [...document.querySelectorAll('#footerContact a')].filter(shown).length === 2,
        brochure: shown(document.querySelector('.br-card.active')),
        gallery: document.querySelector('a.infra-img').getAttribute('href'),
      };
    });
    assert.deepEqual(fallback,{nav:true,hero:true,reveal:true,contact:true,brochure:true,gallery:'/images/aerial1.webp'}, route);
    await page.setJavaScriptEnabled(true);
  }
  await page.goto(preview.origin + '/', {waitUntil:'load'});
  await new Promise(resolve => setTimeout(resolve, 5300));
  assert.equal(await page.$eval('.hero-dot', el => el.getAttribute('aria-current')), 'true', 'Reduced-motion must not auto-rotate');
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);
  await page.reload({waitUntil:'load'});
  const before = await page.$eval('#heroPause', el => el.classList.contains('paused'));
  await page.click('#heroPause');
  assert.equal(before,false);
  assert.equal(await page.$eval('#heroPause', el => el.classList.contains('paused')),true);
  await new Promise(resolve => setTimeout(resolve, 5300));
  assert.equal(await page.$eval('.hero-dot', el => el.getAttribute('aria-current')), 'true');
  assert.deepEqual(errors, []);
  const svg = await readFile(new URL('./images/favicon.svg',import.meta.url),'utf8');
  assert.match(svg, /<svg\b/);
  console.log('Passed: 50 viewport/locale combinations; footer-only phone/email and CTA, sticky nav, keyboard menu/language, warehouse deep link, photos with focus restoration, reduced motion, pause, JS-off across five locales.');
} finally {
  if (browser) await browser.close();
  await preview.close();
}
