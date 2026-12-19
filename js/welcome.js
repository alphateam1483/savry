(function (global) {
  'use strict';

  const Savry = (global.Savry = global.Savry || {});

  const PROFILE_KEY = 'savry.profile.v1';
  const SKIPPED_KEY = 'savry.welcomeSkipped.v1';
  const MAX_NAME_LENGTH = 30;

  let initialized = false;
  let els = {};

  function safeGet(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  function safeSet(key, value) {
    try {
      global.localStorage.setItem(key, value);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function safeRemove(key) {
    try {
      global.localStorage.removeItem(key);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function validateName(raw) {
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    if (!trimmed) {
      return { ok: false, error: 'Please enter a name or click Skip for now.' };
    }
    if (trimmed.length > MAX_NAME_LENGTH) {
      return { ok: false, error: 'Name must be 30 characters or less.' };
    }
    // Allow Unicode letters + combining marks (for non-English scripts), spaces, dots, apostrophes, and hyphens
    const allowedPattern = /^[\p{L}\p{M}\s.'-]+$/u;
    const hasLetter = /\p{L}/u;
    if (!allowedPattern.test(trimmed) || !hasLetter.test(trimmed)) {
      return {
        ok: false,
        error: 'Use letters only (spaces, dots, apostrophes, and hyphens are fine).'
      };
    }
    return { ok: true, name: trimmed };
  }

  function loadProfile() {
    const raw = safeGet(PROFILE_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.name === 'string') {
        const res = validateName(parsed.name);
        if (res.ok) return { name: res.name };
      }
      return null;
    } catch (_err) {
      return null;
    }
  }

  function isSkipped() {
    return safeGet(SKIPPED_KEY) === 'true';
  }

  function renderGreeting(profile) {
    if (!els.greeting) return;
    if (profile && profile.name) {
      els.greeting.textContent = 'Hi, ' + profile.name + ' \uD83D\uDC4B';
      els.greeting.hidden = false;
    } else {
      els.greeting.textContent = '';
      els.greeting.hidden = true;
    }
  }

  function showError(message) {
    if (!els.error || !els.input) return;
    if (message) {
      els.error.textContent = message;
      els.error.hidden = false;
      els.input.setAttribute('aria-invalid', 'true');
      els.input.setAttribute('aria-describedby', 'welcome-name-error');
    } else {
      els.error.textContent = '';
      els.error.hidden = true;
      els.input.removeAttribute('aria-invalid');
      els.input.removeAttribute('aria-describedby');
    }
  }

  function openModal() {
    if (!els.backdrop) return;
    showError('');
    if (els.input) els.input.value = '';
    els.backdrop.hidden = false;
    if (els.input) {
      els.input.focus();
    }
  }

  function closeModal() {
    if (!els.backdrop) return;
    els.backdrop.hidden = true;
  }

  function skipWelcome() {
    safeSet(SKIPPED_KEY, 'true');
    closeModal();
  }

  function getFocusableInsideModal() {
    if (!els.dialog) return [];
    const nodes = els.dialog.querySelectorAll(
      'input:not([disabled]), button:not([disabled]), a[href]'
    );
    return Array.prototype.slice.call(nodes);
  }

  function bindEvents() {
    if (initialized) return;
    initialized = true;

    els.form.addEventListener('submit', function (e) {
      e.preventDefault();
      showError('');

      const res = validateName(els.input.value);
      if (!res.ok) {
        showError(res.error);
        els.form.classList.remove('is-shaking');
        void els.form.offsetWidth;
        els.form.classList.add('is-shaking');
        els.input.focus();
        return;
      }

      const profile = { name: res.name };
      safeSet(PROFILE_KEY, JSON.stringify(profile));
      safeRemove(SKIPPED_KEY);
      renderGreeting(profile);
      closeModal();
    });

    els.skipLink.addEventListener('click', function (e) {
      e.preventDefault();
      skipWelcome();
    });

    // Trap focus inside the pop-up while open and close on Escape
    document.addEventListener('keydown', function (e) {
      if (!els.backdrop || els.backdrop.hidden) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        skipWelcome();
        return;
      }

      if (e.key === 'Tab') {
        const focusable = getFocusableInsideModal();
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !els.dialog.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !els.dialog.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    });
  }

  function init(options) {
    const opts = options || {};
    els = {
      backdrop: document.getElementById('welcome-backdrop'),
      dialog: document.getElementById('welcome-dialog'),
      form: document.getElementById('welcome-form'),
      input: document.getElementById('welcome-name-input'),
      error: document.getElementById('welcome-name-error'),
      skipLink: document.getElementById('welcome-skip-link'),
      greeting: document.getElementById('header-greeting')
    };

    if (!els.backdrop || !els.form) return;
    bindEvents();

    const profile = loadProfile();
    renderGreeting(profile);

    if (opts.openIfNeeded !== false && !profile && !isSkipped()) {
      openModal();
    }
  }

  function openIfNeeded() {
    const profile = loadProfile();
    renderGreeting(profile);
    if (!profile && !isSkipped()) {
      openModal();
    }
  }

  function reset() {
    safeRemove(PROFILE_KEY);
    safeRemove(SKIPPED_KEY);
    renderGreeting(null);
    openModal();
  }

  Savry.welcome = {
    PROFILE_KEY,
    SKIPPED_KEY,
    validateName,
    init,
    openIfNeeded,
    reset
  };
})(window);
