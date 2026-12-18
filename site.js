(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const language = document.documentElement.lang;
  const words = ({
    vi: ['Chọn ngôn ngữ','Mở menu','Đóng menu','Ảnh trước','Ảnh tiếp theo','Tạm dừng trình chiếu','Phát trình chiếu','Thư viện ảnh','Đóng','Lên đầu trang','Ảnh'],
    en: ['Choose language','Open menu','Close menu','Previous image','Next image','Pause slideshow','Play slideshow','Photo gallery','Close','Back to top','Image'],
    ja: ['言語を選択','メニューを開く','メニューを閉じる','前の画像','次の画像','スライドショーを一時停止','スライドショーを再生','写真ギャラリー','閉じる','ページ上部へ','画像'],
    'zh-Hans': ['选择语言','打开菜单','关闭菜单','上一张图片','下一张图片','暂停轮播','播放轮播','图片库','关闭','返回顶部','图片'],
    'zh-Hant': ['選擇語言','開啟選單','關閉選單','上一張圖片','下一張圖片','暫停輪播','播放輪播','圖片庫','關閉','返回頂端','圖片']
  })[language];
  if (!words) return;
  const [langLabel, menuOpen, menuClose, prev, next, pause, play, gallery, close, top, photo] = words;
  const labels = { language: langLabel, menu: menuOpen, prev, next, pause, gallery, close, top };
  const setLabel = (el, label) => el?.setAttribute('aria-label', label);
  $$('[data-aria]').forEach(el => setLabel(el, labels[el.dataset.aria]));
  if (typeof formatNumbers === 'function') formatNumbers();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const nav = $('nav'), navToggle = $('#navToggle'), langToggle = $('#langToggle'), navMenu = $('#navMenu'), langMenu = $('#langFlags');
  const compact = matchMedia('(max-width: 76em)');
  const compactLanguage = matchMedia('(max-width: 600px)');
  const expanded = (el) => el.getAttribute('aria-expanded') === 'true';
  function setNav(open, focus = false) {
    nav.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    setLabel(navToggle, open ? menuClose : menuOpen);
    if (focus) (open ? $('a', navMenu) : navToggle).focus();
  }
  function setLanguage(open, focus = false) {
    langToggle.setAttribute('aria-expanded', String(open));
    if (focus) (open ? $('a.active', langMenu) || $('a', langMenu) : langToggle).focus();
  }
  navToggle.addEventListener('click', () => {
    const open = !expanded(navToggle);
    setLanguage(false);
    setNav(open, open);
  });
  langToggle.addEventListener('click', () => {
    const open = !expanded(langToggle);
    setNav(false);
    setLanguage(open);
  });
  function focusSection(id) {
    const dest = document.getElementById(id);
    if (!dest) return;
    if (!dest.matches('a,button,input,[tabindex]')) dest.tabIndex = -1;
    dest.focus({ preventScroll: true });
  }
  $$('a[href^="#"]', nav).forEach(a => a.addEventListener('click', () => {
    const wasOpen = expanded(navToggle);
    setNav(false);
    if (wasOpen) focusSection(a.hash.slice(1));
  }));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (expanded(navToggle)) setNav(false, true);
    if (expanded(langToggle)) setLanguage(false, true);
  });
  document.addEventListener('click', e => {
    if (!navMenu.contains(e.target) && !navToggle.contains(e.target)) setNav(false);
    if (!langMenu.contains(e.target) && !langToggle.contains(e.target)) setLanguage(false);
  });
  document.addEventListener('focusin', e => {
    if (expanded(navToggle) && !navMenu.contains(e.target) && !navToggle.contains(e.target)) setNav(false);
    if (expanded(langToggle) && !langMenu.contains(e.target) && !langToggle.contains(e.target)) setLanguage(false);
  });
  const onChange = (query, fn) => query.addEventListener ? query.addEventListener('change', fn) : query.addListener(fn);
  onChange(compact, () => setNav(false));
  onChange(compactLanguage, () => setLanguage(false));
  nav.classList.add('ready');
  const langCodes = { vi:'VN', en:'EN', ja:'JP', 'zh-Hans':'CN', 'zh-Hant':'TW' };
  langToggle.textContent = langCodes[language];
  $$('.lang-flag.active').forEach(a => a.setAttribute('aria-current', 'page'));

  const unitSection = $('#units'), units = $('#unitsContent'), grid = $('#whListGrid');
  const unitsButton = $('#unitsBtn'), listButton = $('#whListBtn');
  const dictionary = (typeof LANG_DATA !== 'undefined' && LANG_DATA[({vi:'vi', en:'en', ja:'ja','zh-Hans':'cn','zh-Hant':'tw'})[language]]) || {};
  function setDisclosure(control, panel, open) {
    panel.classList.toggle('open', open);
    control.setAttribute('aria-expanded', String(open));
    const label = dictionary[(control === unitsButton ? 'units-btn-' : 'wh-list-btn-') + (open ? 'hide' : 'show')];
    if (label) control.textContent = label;
  }
  unitsButton.addEventListener('click', () => setDisclosure(unitsButton, units, !expanded(unitsButton)));
  listButton.addEventListener('click', () => setDisclosure(listButton, grid, !expanded(listButton)));
  const openWarehouses = () => {
    setDisclosure(unitsButton, units, true);
    setDisclosure(listButton, grid, true);
  };
  $('a.viewall').addEventListener('click', () => {
    openWarehouses();
    grid.focus({ preventScroll: true });
  });
  window.addEventListener('hashchange', () => {
    if (location.hash === '#whListGrid') openWarehouses();
  });
  if (location.hash === '#whListGrid') openWarehouses();
  unitSection.classList.add('ready');

  const dialog = $('#lightbox'), image = $('#lightboxImg'), imageIndex = $('#photoIndex');
  if (typeof dialog.showModal === 'function') {
    const overview = $('a.about-photo');
    const infraPhotos = $$('a.infra-img');
    const closeButton = $('.lightbox-close', dialog);
    const controls = [$('.lightbox-prev', dialog), $('.lightbox-next', dialog)];
    let current = 0, source = [], restoreTo;
    function displayPhoto(index) {
      current = (index + source.length) % source.length;
      const a = source[current];
      image.src = a.href;
      image.alt = $('img', a).alt;
      imageIndex.textContent = photo + ' ' + (current + 1) + ' / ' + source.length;
      controls.forEach(button => button.hidden = source.length < 2);
    }
    function openPhotos(event, photos, index) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      source = photos;
      restoreTo = event.currentTarget;
      displayPhoto(index);
      dialog.showModal();
      closeButton.focus();
    }
    overview.addEventListener('click', e => openPhotos(e, [overview], 0));
    infraPhotos.forEach((a, i) => a.addEventListener('click', e => openPhotos(e, infraPhotos, i)));
    const galleryLink = $('[data-key="infra-btn"]');
    galleryLink.setAttribute('aria-haspopup', 'dialog');
    [overview, ...infraPhotos].forEach(link => link.setAttribute('aria-haspopup', 'dialog'));
    galleryLink.addEventListener('click', e => openPhotos(e, infraPhotos, 0));
    if (dictionary['infra-gallery']) galleryLink.textContent = dictionary['infra-gallery'];
    closeButton.addEventListener('click', () => dialog.close());
    controls[0].addEventListener('click', () => displayPhoto(current - 1));
    controls[1].addEventListener('click', () => displayPhoto(current + 1));
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', e => {
      if (source.length < 2) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        displayPhoto(current + (e.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    dialog.addEventListener('close', () => restoreTo?.focus({ preventScroll: true }));
  }

  const hero = $('#hero'), background = $('#heroBg');
  const dots = $$('.hero-dot', hero), pauseButton = $('#heroPause');
  const slides = ['/images/hero-1.webp','/images/hero-2.webp','/images/hero-3.webp'];
  let current = 0, running = !reduced.matches, timer, hovered = false;
  function showSlide(index) {
    current = (index + slides.length) % slides.length;
    background.style.backgroundImage = 'url(' + slides[current] + ')';
    dots.forEach((d, i) => {
      d.classList.toggle('active', i === current);
      if (i === current) d.setAttribute('aria-current', 'true');
      else d.removeAttribute('aria-current');
    });
  }
  function syncTimer() {
    clearInterval(timer);
    pauseButton.classList.toggle('paused', !running);
    setLabel(pauseButton, running ? pause : play);
    if (running && !hovered && !document.hidden) timer = setInterval(() => showSlide(current + 1), 5000);
  }
  $('.hero-arrow.left', hero).addEventListener('click', () => showSlide(current - 1));
  $('.hero-arrow.right', hero).addEventListener('click', () => showSlide(current + 1));
  dots.forEach((d, i) => {
    setLabel(d, photo + ' ' + (i + 1));
    d.addEventListener('click', () => showSlide(i));
  });
  pauseButton.addEventListener('click', () => { running = !running; syncTimer(); });
  hero.addEventListener('focusin', e => {
    if (!hero.contains(e.relatedTarget) && e.target.matches(':focus-visible')) { running = false; syncTimer(); }
  });
  hero.addEventListener('mouseenter', () => { hovered = true; syncTimer(); });
  hero.addEventListener('mouseleave', () => { hovered = false; syncTimer(); });
  document.addEventListener('visibilitychange', syncTimer);
  onChange(reduced, () => { if (reduced.matches) { running = false; syncTimer(); } });
  let touch;
  hero.addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  hero.addEventListener('touchcancel', () => { touch = null; });
  hero.addEventListener('touchend', e => {
    if (!touch) return;
    const point = e.changedTouches[0], dx = point.clientX - touch.clientX, dy = point.clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.2 * Math.abs(dy)) showSlide(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
  hero.classList.add('slider-ready');
  syncTimer();

  const toTop = $('#toTop');
  const updateTop = () => toTop.classList.toggle('show', window.scrollY > 480);
  toTop.addEventListener('click', () => {
    focusSection('hero');
    window.scrollTo({top: 0, behavior: reduced.matches ? 'instant' : 'smooth'});
  });
  window.addEventListener('scroll', updateTop, { passive: true });
  updateTop();
  if ('IntersectionObserver' in window) {
    const links = new Map($$('a[href^="#"]', navMenu).map(a => [a.hash.slice(1), a]));
    const scroller = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach((a, id) => a.classList.toggle('active', id === entry.target.id));
    }), {rootMargin:'-45% 0px -50% 0px'});
    links.forEach((_a,id) => { const section = document.getElementById(id); if (section) scroller.observe(section); });
    if (!reduced.matches) {
      const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        reveal.unobserve(entry.target);
      }), {threshold:.08});
      $$('.reveal').forEach(el => reveal.observe(el));
    }
  }
})();
