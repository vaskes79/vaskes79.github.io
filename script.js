(() => {
  const DEFAULT_LOCALE = 'en';
  const SUPPORTED_LOCALES = ['en', 'ru'];
  const LOCALE_STORAGE_KEY = 'portfolio-locale';
  const LOCALES_URL = './locales.json';

  const header = document.querySelector('[data-header]');
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const nav = document.getElementById('primary-nav');
  const navLinks = [...document.querySelectorAll('.nav-link')];
  const sections = [...document.querySelectorAll('main section[id]')];
  const languageButtons = [...document.querySelectorAll('[data-lang]')];
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = motionPreference.matches;
  const desktopMedia = window.matchMedia('(min-width: 961px)');

  const textBindings = [...document.querySelectorAll('[data-i18n]')].map((element) => ({
    element,
    key: element.dataset.i18n,
    original: element.textContent,
  }));

  const richTextBindings = [...document.querySelectorAll('[data-i18n-html]')].map((element) => ({
    element,
    key: element.dataset.i18nHtml,
    original: element.innerHTML,
  }));

  const ariaBindings = [...document.querySelectorAll('[data-i18n-aria-label]')].map((element) => ({
    element,
    key: element.dataset.i18nAriaLabel,
    original: element.getAttribute('aria-label') ?? '',
  }));

  const altBindings = [...document.querySelectorAll('[data-i18n-alt]')].map((element) => ({
    element,
    key: element.dataset.i18nAlt,
    original: element.getAttribute('alt') ?? '',
  }));

  const metadata = {
    title: document.title,
    description: document.querySelector('meta[name="description"]'),
    ogTitle: document.querySelector('meta[property="og:title"]'),
    ogDescription: document.querySelector('meta[property="og:description"]'),
    ogLocale: document.querySelector('meta[property="og:locale"]'),
  };

  const originalMetadata = {
    description: metadata.description?.getAttribute('content') ?? '',
    ogTitle: metadata.ogTitle?.getAttribute('content') ?? '',
    ogDescription: metadata.ogDescription?.getAttribute('content') ?? '',
  };

  let locales = null;
  let currentLocale = getInitialLocale();

  const initializeTechStrip = () => {
    const strip = document.querySelector('[data-tech-strip]');
    const group = strip?.querySelector('[data-tech-strip-group]');
    const copy = strip?.querySelector('[data-tech-strip-copy]');
    const toggle = strip?.querySelector('[data-tech-strip-toggle]');
    if (!group?.children.length || !copy || !toggle) return;

    const items = [...group.children];
    let repetitions = 1;

    const layout = () => {
      if (motionPreference.matches) {
        strip.classList.remove('is-animated');
        group.replaceChildren(...items);
        copy.replaceChildren();
        repetitions = 1;
        return;
      }

      strip.classList.add('is-animated');
      const cycleWidth = group.getBoundingClientRect().width / repetitions;
      if (cycleWidth <= 0) return;

      // Each half contains only complete cycles, with the same gaps at every seam.
      const count = Math.max(1, Math.ceil(strip.clientWidth / cycleWidth));
      if (count !== repetitions || !copy.children.length) {
        const repetitionsOfItems = (times) => Array.from({ length: times }, () =>
          items.map((item) => item.cloneNode(true)),
        ).flat();
        group.replaceChildren(...items, ...repetitionsOfItems(count - 1));
        copy.replaceChildren(...repetitionsOfItems(count));
        repetitions = count;
      }

      strip.style.setProperty('--tech-strip-duration', `${group.getBoundingClientRect().width / 18}s`);
    };

    toggle.addEventListener('click', () => {
      const paused = strip.classList.toggle('is-paused');
      toggle.setAttribute('aria-pressed', String(paused));
    });

    layout();
    motionPreference.addEventListener('change', layout);
    if ('ResizeObserver' in window) {
      new ResizeObserver(layout).observe(strip);
    } else {
      window.addEventListener('resize', layout, { passive: true });
    }
  };

  function getInitialLocale() {
    try {
      const storedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      return storedLocale === 'ru' ? 'ru' : DEFAULT_LOCALE;
    } catch {
      return DEFAULT_LOCALE;
    }
  }

  const translate = (key, fallback) => locales?.[currentLocale]?.[key] ?? fallback;

  const translateUi = (key, fallback) => translate(`ui.${key}`, fallback);

  const updateMenuLabel = () => {
    if (!menuToggle) return;

    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute(
      'aria-label',
      isOpen ? translateUi('menuClose', 'Close menu') : translateUi('menuOpen', 'Open menu'),
    );
  };

  const setMenuState = (isOpen) => {
    if (!menuToggle || !nav) return;

    menuToggle.setAttribute('aria-expanded', String(isOpen));
    nav.classList.toggle('is-open', isOpen);
    document.body.classList.toggle('no-scroll', isOpen);
    updateMenuLabel();
  };

  const applyLanguage = (locale, { persist = true } = {}) => {
    if (!SUPPORTED_LOCALES.includes(locale)) return;

    currentLocale = locale;
    document.documentElement.lang = locale;

    textBindings.forEach(({ element, key, original }) => {
      element.textContent = translate(key, original);
    });

    richTextBindings.forEach(({ element, key, original }) => {
      element.innerHTML = translate(key, original);
    });

    ariaBindings.forEach(({ element, key, original }) => {
      element.setAttribute('aria-label', translate(key, original));
    });

    altBindings.forEach(({ element, key, original }) => {
      element.setAttribute('alt', translate(key, original));
    });

    document.title = translate('meta.title', metadata.title);
    metadata.description?.setAttribute('content', translate('meta.description', originalMetadata.description));
    metadata.ogTitle?.setAttribute('content', translate('meta.ogTitle', originalMetadata.ogTitle));
    metadata.ogDescription?.setAttribute('content', translate('meta.ogDescription', originalMetadata.ogDescription));
    metadata.ogLocale?.setAttribute('content', translate('meta.ogLocale', locale === 'ru' ? 'ru_RU' : 'en_US'));

    languageButtons.forEach((button) => {
      const isActive = button.dataset.lang === locale;
      button.setAttribute('aria-pressed', String(isActive));
    });

    updateMenuLabel();

    if (persist) {
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
      } catch {
        // The site still works when storage is unavailable.
      }
    }
  };

  const updateActiveLink = () => {
    const marker = window.innerHeight * 0.34;
    let currentSection = '';

    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= marker) {
        currentSection = section.id;
      }
    });

    navLinks.forEach((link) => {
      const isActive = link.getAttribute('href') === `#${currentSection}`;
      link.classList.toggle('is-active', isActive);

      if (isActive) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  let scrollTicking = false;

  const handleScroll = () => {
    if (scrollTicking) return;

    scrollTicking = true;
    window.requestAnimationFrame(() => {
      header?.classList.toggle('is-scrolled', window.scrollY > 12);
      updateActiveLink();
      scrollTicking = false;
    });
  };

  header?.classList.toggle('is-scrolled', window.scrollY > 12);
  handleScroll();
  window.addEventListener('scroll', handleScroll, { passive: true });

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setMenuState(!isOpen);
      if (!isOpen) {
        window.setTimeout(() => {
          if (nav.classList.contains('is-open')) nav.querySelector('a')?.focus();
        }, 0);
      }
    });

    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) {
        setMenuState(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenuState(false);
        menuToggle.focus();
      }
    });

    document.addEventListener('focusin', (event) => {
      if (nav.classList.contains('is-open') && !nav.contains(event.target) && event.target !== menuToggle) {
        setMenuState(false);
      }
    });

    desktopMedia.addEventListener('change', (event) => {
      if (event.matches) setMenuState(false);
    });
  }

  document.querySelectorAll('.hero .reveal').forEach((element) => {
    element.classList.add('is-visible');
  });

  const revealItems = [...document.querySelectorAll('.reveal:not(.is-visible)')];

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((element) => element.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -36px 0px',
      },
    );

    revealItems.forEach((element) => revealObserver.observe(element));
  }

  const copyText = async (text) => {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall through to the legacy path when clipboard access is denied.
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);

    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  };

  const copyTimers = new Map();

  const resetCopyFeedback = () => {
    copyTimers.forEach((timer) => window.clearTimeout(timer));
    copyTimers.clear();

    document.querySelectorAll('[data-copy]').forEach((button) => {
      button.classList.remove('is-copied');
    });

    document.querySelectorAll('[data-copy-status]').forEach((status) => {
      status.textContent = '';
    });
  };

  document.querySelectorAll('[data-copy]').forEach((button) => {
    const label = button.querySelector('[data-copy-label]');
    const status = button.parentElement?.querySelector('[data-copy-status]');
    const originalLabel = label?.textContent ?? '';

    button.addEventListener('click', async () => {
      let copied = false;

      try {
        copied = await copyText(button.dataset.copy);
      } catch {
        copied = false;
      }

      const previousTimer = copyTimers.get(button);

      if (previousTimer) {
        window.clearTimeout(previousTimer);
        copyTimers.delete(button);
      }

      button.classList.toggle('is-copied', copied);

      if (label) {
        label.textContent = copied
          ? translateUi('copied', 'Copied')
          : translateUi('copyFailed', 'Failed');
      }

      if (status) {
        status.textContent = copied
          ? translateUi('copySuccess', 'Email address copied')
          : translateUi('copyError', 'Could not copy the address');
      }

      const resetTimer = window.setTimeout(() => {
        button.classList.remove('is-copied');
        if (label) label.textContent = translate('contact.copy', originalLabel);
        if (status) status.textContent = '';
        copyTimers.delete(button);
      }, 2000);

      copyTimers.set(button, resetTimer);
    });
  });

  const enableLanguageSwitch = () => {
    languageButtons.forEach((button) => {
      button.disabled = false;
      button.addEventListener('click', () => {
        const nextLocale = button.dataset.lang;

        if (!SUPPORTED_LOCALES.includes(nextLocale) || nextLocale === currentLocale) return;

        resetCopyFeedback();
        applyLanguage(nextLocale);
      });
    });
  };

  const initializeLocalization = async () => {
    try {
      const response = await fetch(LOCALES_URL, { cache: 'no-cache' });

      if (!response.ok) {
        throw new Error(`Could not load locales.json: HTTP ${response.status}`);
      }

      const data = await response.json();

      if (!data?.en || !data?.ru) {
        throw new Error('locales.json is missing an "en" or "ru" dictionary');
      }

      locales = data;
      enableLanguageSwitch();
      applyLanguage(currentLocale, { persist: false });
    } catch (error) {
      console.warn('Locale dictionaries could not be loaded. The site remains in English.', error);
      applyLanguage(DEFAULT_LOCALE, { persist: false });
      languageButtons.forEach((button) => {
        button.disabled = true;
      });
    }
  };

  const year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  document.documentElement.classList.add('js');
  initializeTechStrip();
  initializeLocalization();
})();
