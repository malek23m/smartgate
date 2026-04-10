(() => {
  const THEME_KEY = 'smartgate_theme';
  const LANG_KEY = 'smartgate_lang';
  const FAVICON_LIGHT = 'assets/logo-light.png';
  const FAVICON_DARK = 'assets/logo-dark.png';

  const DICT = {
    en: {
      sign_in: 'Sign In',
      sign_out: 'Sign out',
      email_ph: 'Email',
      password_ph: 'Password',
      language: 'Language',
      dark_mode: 'Dark mode',
      light_mode: 'Light mode',
      renter_req: 'Renter Req',
      id_badge: 'ID Badge',
      guest_pass: 'Guest Pass',
      community: 'Community',
      admin_panel: 'Admin Panel',
      resident_dashboard: 'Resident Dashboard',
      renter_dashboard: 'Renter Dashboard',
      security_scanner: 'Security Scanner',
      smartgate_login: 'SmartGate Login',
      post_news: 'Post News',
      posting: 'Posting...',
      posted_success: 'Posted successfully.',
      manage: 'Manage',
      delete: 'Delete',
      save: 'Save',
      refresh: 'Refresh',
      close: 'Close',
      ok: 'OK',
      create: 'Create',
      approve: 'Approve',
      deny: 'Deny',
      copy: 'Copy',
      likes: 'Likes',
      dislikes: 'Dislikes',
      request_renter: 'Request Renter Account',
      send_request: 'Send Request',
      cancel: 'Cancel',
      start_camera: 'Start Camera',
      process_qr: 'Process QR',
      scan_qr: 'Scan QR Code',
      search_users: 'Search by name, email, or unit',
      add_user: 'Add User',
      users: 'Users',
      status: 'Status',
      role: 'Role',
      active: 'active',
      banned: 'banned',
      timeout: 'timeout',
      timeout_days: 'Timeout (days)',
      timeout_until: 'Timeout until',
      guest_qr: 'Guest QR',
      id_badge_access: 'ID Badge Access',
      enabled: 'Enabled',
      disabled: 'Disabled',
      generate_guest_qr: 'Generate Guest QR',
      generating: 'Generating...',
      download_guest_pass: 'Download Guest Pass',
      badge_daily_hint: 'Your unique ID badge changes daily',
      guest_expire_hint: 'Guest QR expires in 24 hours',
      guest_name: 'Guest Name',
      vehicle_id: 'Vehicle ID (Plate)',
      gate_pass: 'Gate Pass',
      beach_pass: 'Beach Pass',
      no_community_posts: 'No community posts yet.',
      manual_qr_entry: 'Manual QR entry',
      invalid_qr: 'Invalid QR',
      access_denied: 'Access Denied',
      access_granted: 'Access Granted',
      lease_ended: 'Lease Ended',
      badge_blocked: 'You do not have access to the ID badge.',
      assigned_gate: 'Assigned gate',
      no_photo: 'No owner photo on profile.',
      verify_identity: 'I verified this person matches the profile identity.',
      security_live: 'Security Live Desk',
      security_live_sub: 'Real-time gate scanning and manual verification.',
      shift_checklist: 'Shift Checklist',
      shift_checklist_sub: 'Scan pass, review profile, then choose Allow or Deny.',
      live_notes: 'Live Notes',
      live_notes_sub: 'Invalid QR attempts are auto-logged for audit.'
    },
    ar: {
      sign_in: '\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644',
      sign_out: '\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0631\u0648\u062C',
      email_ph: '\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A',
      password_ph: '\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631',
      language: '\u0627\u0644\u0644\u063A\u0629',
      dark_mode: '\u0627\u0644\u0648\u0636\u0639 \u0627\u0644\u062F\u0627\u0643\u0646',
      light_mode: '\u0627\u0644\u0648\u0636\u0639 \u0627\u0644\u0641\u0627\u062A\u062D',
      renter_req: '\u0637\u0644\u0628 \u0645\u0633\u062A\u0623\u062C\u0631',
      id_badge: '\u0647\u0648\u064A\u0629 QR',
      guest_pass: '\u062A\u0635\u0631\u064A\u062D \u0636\u064A\u0641',
      community: '\u0627\u0644\u0645\u062C\u062A\u0645\u0639',
      admin_panel: '\u0644\u0648\u062D\u0629 \u0627\u0644\u0645\u0634\u0631\u0641',
      resident_dashboard: '\u0644\u0648\u062D\u0629 \u0627\u0644\u0645\u0642\u064A\u0645',
      renter_dashboard: '\u0644\u0648\u062D\u0629 \u0627\u0644\u0645\u0633\u062A\u0623\u062C\u0631',
      security_scanner: '\u0645\u0627\u0633\u062D \u0627\u0644\u0623\u0645\u0646',
      smartgate_login: '\u062A\u0633\u062C\u064A\u0644 \u062F\u062E\u0648\u0644 SmartGate',
      post_news: '\u0646\u0634\u0631 \u062E\u0628\u0631',
      posting: '\u062C\u0627\u0631\u064A \u0627\u0644\u0646\u0634\u0631...',
      posted_success: '\u062A\u0645 \u0627\u0644\u0646\u0634\u0631 \u0628\u0646\u062C\u0627\u062D',
      manage: '\u0625\u062F\u0627\u0631\u0629',
      delete: '\u062D\u0630\u0641',
      save: '\u062D\u0641\u0638',
      refresh: '\u062A\u062D\u062F\u064A\u062B',
      close: '\u0625\u063A\u0644\u0627\u0642',
      ok: '\u0645\u0648\u0627\u0641\u0642',
      create: '\u0625\u0646\u0634\u0627\u0621',
      approve: '\u0645\u0648\u0627\u0641\u0642\u0629',
      deny: '\u0631\u0641\u0636',
      copy: '\u0646\u0633\u062E',
      likes: '\u0625\u0639\u062C\u0627\u0628\u0627\u062A',
      dislikes: '\u0639\u062F\u0645 \u0625\u0639\u062C\u0627\u0628',
      request_renter: '\u0637\u0644\u0628 \u062D\u0633\u0627\u0628 \u0645\u0633\u062A\u0623\u062C\u0631',
      send_request: '\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0637\u0644\u0628',
      cancel: '\u0625\u0644\u063A\u0627\u0621',
      start_camera: '\u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0643\u0627\u0645\u064A\u0631\u0627',
      process_qr: '\u0645\u0639\u0627\u0644\u062C\u0629 QR',
      scan_qr: '\u0645\u0633\u062D \u0631\u0645\u0632 QR',
      search_users: '\u0627\u0628\u062D\u062B \u0628\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0627\u0644\u0628\u0631\u064A\u062F \u0623\u0648 \u0627\u0644\u0648\u062D\u062F\u0629',
      add_user: '\u0625\u0636\u0627\u0641\u0629 \u0645\u0633\u062A\u062E\u062F\u0645',
      users: '\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u0648\u0646',
      status: '\u0627\u0644\u062D\u0627\u0644\u0629',
      role: '\u0627\u0644\u062F\u0648\u0631',
      active: '\u0646\u0634\u0637',
      banned: '\u0645\u062D\u0638\u0648\u0631',
      timeout: '\u0625\u064A\u0642\u0627\u0641 \u0645\u0624\u0642\u062A',
      timeout_days: '\u0627\u0644\u0625\u064A\u0642\u0627\u0641 (\u0628\u0627\u0644\u0623\u064A\u0627\u0645)',
      timeout_until: '\u0627\u0646\u062A\u0647\u0627\u0621 \u0627\u0644\u0625\u064A\u0642\u0627\u0641',
      guest_qr: 'QR \u0627\u0644\u0636\u064A\u0641',
      id_badge_access: '\u0635\u0644\u0627\u062D\u064A\u0629 \u0647\u0648\u064A\u0629 QR',
      enabled: '\u0645\u0641\u0639\u0644',
      disabled: '\u0645\u0639\u0637\u0644',
      generate_guest_qr: '\u0625\u0646\u0634\u0627\u0621 QR \u0627\u0644\u0636\u064A\u0641',
      generating: '\u062C\u0627\u0631\u064A \u0627\u0644\u0625\u0646\u0634\u0627\u0621...',
      download_guest_pass: '\u062A\u062D\u0645\u064A\u0644 \u062A\u0635\u0631\u064A\u062D \u0627\u0644\u0636\u064A\u0641',
      badge_daily_hint: '\u062A\u062A\u063A\u064A\u0631 \u0647\u0648\u064A\u0629 QR \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0643\u0644 \u064A\u0648\u0645',
      guest_expire_hint: '\u062A\u0646\u062A\u0647\u064A \u0635\u0644\u0627\u062D\u064A\u0629 QR \u0627\u0644\u0636\u064A\u0641 \u062E\u0644\u0627\u0644 24 \u0633\u0627\u0639\u0629',
      guest_name: '\u0627\u0633\u0645 \u0627\u0644\u0636\u064A\u0641',
      vehicle_id: '\u0631\u0642\u0645 \u0627\u0644\u0645\u0631\u0643\u0628\u0629 (\u0627\u0644\u0644\u0648\u062D\u0629)',
      gate_pass: '\u062A\u0635\u0631\u064A\u062D \u0627\u0644\u0628\u0648\u0627\u0628\u0629',
      beach_pass: '\u062A\u0635\u0631\u064A\u062D \u0627\u0644\u0634\u0627\u0637\u0626',
      no_community_posts: '\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0646\u0634\u0648\u0631\u0627\u062A \u062D\u062A\u0649 \u0627\u0644\u0622\u0646.',
      manual_qr_entry: '\u0625\u062F\u062E\u0627\u0644 QR \u064A\u062F\u0648\u064A',
      invalid_qr: 'QR \u063A\u064A\u0631 \u0635\u0627\u0644\u062D',
      access_denied: '\u0631\u0641\u0636 \u0627\u0644\u062F\u062E\u0648\u0644',
      access_granted: '\u0627\u0644\u0633\u0645\u0627\u062D \u0628\u0627\u0644\u062F\u062E\u0648\u0644',
      lease_ended: '\u0627\u0646\u062A\u0647\u062A \u0627\u0644\u0639\u0642\u062F',
      badge_blocked: '\u0644\u064A\u0633 \u0644\u062F\u064A\u0643 \u0635\u0644\u0627\u062D\u064A\u0629 \u0644\u0647\u0648\u064A\u0629 QR.',
      assigned_gate: '\u0627\u0644\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0645\u0639\u064A\u0646\u0629',
      no_photo: '\u0644\u0627 \u062A\u0648\u062C\u062F \u0635\u0648\u0631\u0629 \u0641\u064A \u0627\u0644\u0645\u0644\u0641.',
      verify_identity: '\u062A\u0645 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0645\u0637\u0627\u0628\u0642\u0629 \u0627\u0644\u0634\u062E\u0635 \u0644\u0644\u0647\u0648\u064A\u0629.',
      security_live: '\u0645\u0631\u0643\u0632 \u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u0645\u0628\u0627\u0634\u0631',
      security_live_sub: '\u0645\u0633\u062D \u0641\u0648\u0631\u064A \u0648\u062A\u062D\u0642\u0642 \u064A\u062F\u0648\u064A.',
      shift_checklist: '\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u0647\u0627\u0645',
      shift_checklist_sub: '\u0627\u0645\u0633\u062D \u0627\u0644\u062A\u0635\u0631\u064A\u062D \u0648\u0631\u0627\u062C\u0639 \u0627\u0644\u0645\u0644\u0641 \u062B\u0645 \u0627\u062E\u062A\u0631 \u0633\u0645\u0627\u062D \u0623\u0648 \u0631\u0641\u0636.',
      live_notes: '\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u062D\u064A\u0629',
      live_notes_sub: '\u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0627\u0644\u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629 \u062A\u0633\u062C\u0644 \u062A\u0644\u0642\u0627\u0626\u064A\u0627 \u0644\u0644\u062A\u062F\u0642\u064A\u0642.'
    }
  };

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    document.body && document.body.setAttribute('data-theme', theme);
  }

  function syncBrandAssets(theme) {
    const favicon = document.getElementById('appFavicon');
    const appleIcon = document.getElementById('appAppleTouchIcon');
    const href = theme === 'dark' ? FAVICON_DARK : FAVICON_LIGHT;
    if (favicon) {
      favicon.setAttribute('href', href);
      favicon.setAttribute('type', 'image/png');
    }
    if (appleIcon) appleIcon.setAttribute('href', href);
  }

  function translatePage(lang) {
    const map = DICT[lang] || DICT.en;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (map[key]) el.textContent = map[key];
    });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
      const key = el.getAttribute('data-i18n-ph');
      if (map[key]) el.setAttribute('placeholder', map[key]);
    });
  }

  function applyLang(lang) {
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    translatePage(lang);
  }

  function getCookie(name){
    const parts = document.cookie.split(';').map(p=>p.trim());
    for(const p of parts){
      if(p.startsWith(name + '=')) return decodeURIComponent(p.slice(name.length + 1));
    }
    return '';
  }

  function setCookie(name, value, days){
    const maxAge = days ? `; max-age=${days*24*60*60}` : '';
    document.cookie = `${name}=${encodeURIComponent(value)}${maxAge}; path=/; SameSite=Lax`;
  }

  function getTheme() {
    try{
      const v = localStorage.getItem(THEME_KEY);
      if(v) return v;
    } catch(_e){}
    const cookieVal = getCookie(THEME_KEY);
    return cookieVal || 'light';
  }

  function getLang() {
    return localStorage.getItem(LANG_KEY) || 'en';
  }

  function setTheme(theme) {
    try{
      localStorage.setItem(THEME_KEY, theme);
    } catch(_e){}
    setCookie(THEME_KEY, theme, 365);
    applyTheme(theme);
    syncBrandAssets(theme);
    const el = document.getElementById('themeToggle');
    if (el) el.title = theme === 'dark' ? t('light_mode') : t('dark_mode');
  }

  function setLang(lang) {
    localStorage.setItem(LANG_KEY, lang);
    applyLang(lang);
    const el = document.getElementById('langToggle');
    if (el) el.textContent = lang === 'ar' ? 'EN' : 'AR';
    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn) themeBtn.title = getTheme() === 'dark' ? t('light_mode') : t('dark_mode');
    const langBtn = document.getElementById('langToggle');
    if (langBtn) langBtn.title = t('language');
    window.dispatchEvent(new CustomEvent('smartgate:lang-changed', { detail: { lang } }));
  }

  let motionMounted = false;

  function decorateMotionTargets(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('.card, .news-card, .sidebar, .header, .modal').forEach((el) => {
      if (!el.classList.contains('reveal')) el.classList.add('reveal');
    });
  }

  function mountMotion() {
    if (motionMounted) return;
    motionMounted = true;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (document.body) document.body.classList.add('ui-ready');
    decorateMotionTargets(document);

    if (prefersReduced) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -42px 0px' }
    );

    function observePending(root) {
      if (!root || !root.querySelectorAll) return;
      root.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => observer.observe(el));
    }

    observePending(document);

    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        m.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          decorateMotionTargets(node);
          if (node.matches && node.matches('.reveal:not(.is-visible)')) observer.observe(node);
          observePending(node);
        });
      });
    });

    if (document.body) mutationObserver.observe(document.body, { childList: true, subtree: true });

    window.addEventListener(
      'beforeunload',
      () => {
        mutationObserver.disconnect();
        observer.disconnect();
      },
      { once: true }
    );
  }

  window.t = function t(key) {
    const lang = getLang();
    const map = DICT[lang] || DICT.en;
    return map[key] || key;
  };

  window.initAppUI = function initAppUI() {
    setTheme(getTheme());
    setLang(getLang());
    const themeBtn = document.getElementById('themeToggle');
    const langBtn = document.getElementById('langToggle');
    if (themeBtn) themeBtn.onclick = () => setTheme(getTheme() === 'dark' ? 'light' : 'dark');
    if (langBtn) langBtn.onclick = () => setLang(getLang() === 'ar' ? 'en' : 'ar');
    mountMotion();
  };
})();
