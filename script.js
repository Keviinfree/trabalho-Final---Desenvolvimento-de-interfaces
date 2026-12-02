/* =========================================================
   LACROSSE BRASIL — Comportamento do site (JavaScript puro)
   Módulos: armazenamento · acessibilidade · menu · carrossel ·
   abas · formulários · login · efeitos de página
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Armazenamento seguro (localStorage pode falhar) ---------- */
  const store = {
    get(key, fallback = null) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : v; }
      catch { return fallback; }
    },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* ignora */ } },
    remove(key) { try { localStorage.removeItem(key); } catch { /* ignora */ } }
  };
  const KEYS = {
    theme: 'lacrossebr-theme',
    font: 'lacrossebr-font-size',
    contrast: 'lacrossebr-contrast',
    spacing: 'lacrossebr-spacing',
    session: 'lacrossebr-session',
    leads: 'lacrossebr-inscricoes'
  };

  /* =========================================================
     1. ACESSIBILIDADE GLOBAL (tema, fonte, contraste, espaçamento)
     ========================================================= */
  const DEFAULT_FONT = 16, MIN_FONT = 12, MAX_FONT = 22, FONT_STEP = 2;

  const el = {
    themeToggle: $('#theme-toggle'),
    setLight: $('#set-light-mode'),
    setDark: $('#set-dark-mode'),
    contrastBtn: $('#toggle-contrast'),
    spacingBtn: $('#toggle-spacing'),
    themeStatus: $('#theme-status'),
    fontStatus: $('#font-status'),
    readingStatus: $('#reading-status')
  };

  function applyTheme(theme, persist = true) {
    const isDark = theme === 'dark';
    document.body.classList.toggle('dark-mode', isDark);
    document.body.classList.toggle('light-mode', !isDark);   // fixa o claro mesmo se o sistema for escuro
    if (persist) store.set(KEYS.theme, isDark ? 'dark' : 'light');

    if (el.themeToggle) el.themeToggle.textContent = isDark ? '☀️ Modo Claro' : '🌙 Modo Escuro';
    if (el.setLight && el.setDark) {
      el.setLight.classList.toggle('active-option', !isDark);
      el.setDark.classList.toggle('active-option', isDark);
      el.setLight.setAttribute('aria-pressed', String(!isDark));
      el.setDark.setAttribute('aria-pressed', String(isDark));
    }
    if (el.themeStatus) {
      el.themeStatus.textContent = isDark ? 'Tema atual: Modo Escuro ativado.' : 'Tema atual: Modo Claro ativado.';
    }
  }

  // Sem preferência salva, respeita o tema do sistema
  const savedTheme = store.get(KEYS.theme);
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(savedTheme || (systemDark ? 'dark' : 'light'), false);

  el.themeToggle?.addEventListener('click', () =>
    applyTheme(document.body.classList.contains('dark-mode') ? 'light' : 'dark'));
  el.setLight?.addEventListener('click', () => applyTheme('light'));
  el.setDark?.addEventListener('click', () => applyTheme('dark'));

  /* Tamanho da fonte (altera o font-size raiz; todo o CSS usa rem) */
  let fontSize = Number.parseInt(store.get(KEYS.font), 10) || DEFAULT_FONT;

  function updateFontSize(size) {
    fontSize = Math.min(MAX_FONT, Math.max(MIN_FONT, size));
    document.documentElement.style.fontSize = `${fontSize}px`;
    store.set(KEYS.font, String(fontSize));
    if (el.fontStatus) {
      el.fontStatus.textContent =
        `Tamanho atual da fonte: ${fontSize}px (${Math.round((fontSize / DEFAULT_FONT) * 100)}%).`;
    }
  }
  updateFontSize(fontSize);

  ['#font-increase', '#panel-font-increase'].forEach(s => $(s)?.addEventListener('click', () => updateFontSize(fontSize + FONT_STEP)));
  ['#font-decrease', '#panel-font-decrease'].forEach(s => $(s)?.addEventListener('click', () => updateFontSize(fontSize - FONT_STEP)));
  ['#font-reset', '#panel-font-reset'].forEach(s => $(s)?.addEventListener('click', () => updateFontSize(DEFAULT_FONT)));

  /* Alto contraste e espaçamento ampliado */
  function updateReadingPreferences() {
    const highContrast = store.get(KEYS.contrast) === 'true';
    const wideSpacing = store.get(KEYS.spacing) === 'true';

    document.body.classList.toggle('high-contrast', highContrast);
    document.body.classList.toggle('wide-spacing', wideSpacing);

    [[el.contrastBtn, highContrast], [el.spacingBtn, wideSpacing]].forEach(([btn, on]) => {
      if (!btn) return;
      btn.classList.toggle('active-option', on);
      btn.setAttribute('aria-pressed', String(on));
    });

    if (el.readingStatus) {
      const active = [];
      if (highContrast) active.push('Alto Contraste');
      if (wideSpacing) active.push('Espaçamento Ampliado');
      el.readingStatus.textContent = active.length ? `Ativo: ${active.join(' + ')}` : 'Configuração padrão de leitura.';
    }
  }
  updateReadingPreferences();

  const toggleFlag = (key) => { store.set(key, String(store.get(key) !== 'true')); updateReadingPreferences(); };
  el.contrastBtn?.addEventListener('click', () => toggleFlag(KEYS.contrast));
  el.spacingBtn?.addEventListener('click', () => toggleFlag(KEYS.spacing));

  $('#reset-all')?.addEventListener('click', () => {
    [KEYS.theme, KEYS.font, KEYS.contrast, KEYS.spacing].forEach(k => store.remove(k));
    applyTheme(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', false);
    updateFontSize(DEFAULT_FONT);
    updateReadingPreferences();
    if (el.themeStatus) el.themeStatus.textContent = 'Todas as preferências foram restauradas.';
  });

  /* =========================================================
     2. MENU RESPONSIVO
     ========================================================= */
  const menuToggle = $('#menu-toggle');
  const mainNav = $('#main-nav');

  if (menuToggle && mainNav) {
    const setMenu = (open) => {
      mainNav.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
      menuToggle.textContent = open ? '✕' : '☰';
    };
    menuToggle.addEventListener('click', () => setMenu(!mainNav.classList.contains('open')));
    $$('a', mainNav).forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mainNav.classList.contains('open')) { setMenu(false); menuToggle.focus(); }
    });
    document.addEventListener('click', (e) => {
      if (mainNav.classList.contains('open') && !mainNav.contains(e.target) && !menuToggle.contains(e.target)) setMenu(false);
    });
    window.matchMedia('(min-width: 880px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  }

  /* =========================================================
     3. CARROSSEL (indicadores, pausa, teclado, toque, reduced-motion)
     ========================================================= */
  const carousel = $('.carousel-container');
  const slides = $$('.carousel-slide');

  if (carousel && slides.length) {
    const indicatorsBox = $('#carousel-indicators');
    const pauseBtn = $('#carousel-pause');
    const live = $('#carousel-live');
    const INTERVAL = 6000;
    let current = 0;
    let timer = null;
    let userPaused = prefersReducedMotion;   // sem autoplay se o usuário pede menos movimento

    const dots = slides.map((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'indicator-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', `Ir para o slide ${i + 1} de ${slides.length}`);
      dot.addEventListener('click', () => { show(i); });
      indicatorsBox?.appendChild(dot);
      return dot;
    });

    function show(index, announce = true) {
      current = (index + slides.length) % slides.length;
      slides.forEach((s, i) => {
        const active = i === current;
        s.classList.toggle('active', active);
        s.setAttribute('aria-hidden', String(!active));
        $$('a, button', s).forEach(f => f.tabIndex = active ? 0 : -1);   // foco só no slide visível
      });
      dots.forEach((d, i) => {
        d.classList.toggle('active', i === current);
        d.setAttribute('aria-current', String(i === current));
      });
      if (announce && live && userPaused) {
        live.textContent = `Slide ${current + 1} de ${slides.length}: ${$('h1, h2', slides[current])?.textContent ?? ''}`;
      }
    }

    function start() {
      stop();
      if (!userPaused && !document.hidden) timer = setInterval(() => show(current + 1, false), INTERVAL);
    }
    function stop() { clearInterval(timer); timer = null; }

    function setPaused(paused) {
      userPaused = paused;
      if (pauseBtn) {
        pauseBtn.textContent = paused ? '▶ Reproduzir' : '⏸ Pausar';
        pauseBtn.setAttribute('aria-pressed', String(paused));
      }
      paused ? stop() : start();
    }

    $('#next-slide')?.addEventListener('click', () => { show(current + 1); start(); });
    $('#prev-slide')?.addEventListener('click', () => { show(current - 1); start(); });
    pauseBtn?.addEventListener('click', () => setPaused(!userPaused));

    carousel.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { show(current + 1); start(); }
      if (e.key === 'ArrowLeft')  { show(current - 1); start(); }
    });

    // Pausa ao passar o mouse ou focar; retoma ao sair
    carousel.addEventListener('mouseenter', stop);
    carousel.addEventListener('mouseleave', start);
    carousel.addEventListener('focusin', stop);
    carousel.addEventListener('focusout', start);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

    // Gesto de arrastar (toque)
    let touchX = null;
    carousel.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    carousel.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) { show(current + (dx < 0 ? 1 : -1)); start(); }
      touchX = null;
    });

    show(0, false);
    setPaused(userPaused);
  }

  /* =========================================================
     4. ABAS (ARIA + navegação por setas, Home e End)
     ========================================================= */
  const tabs = $$('.tab-btn');
  const panes = $$('.tab-pane');

  if (tabs.length) {
    const activate = (tab, focus = false) => {
      tabs.forEach(t => {
        const on = t === tab;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      panes.forEach(p => {
        const on = p.id === tab.dataset.tab;
        p.classList.toggle('active', on);
        p.hidden = !on;
      });
      if (focus) tab.focus();
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (e) => {
        const keyMap = {
          ArrowRight: (i + 1) % tabs.length,
          ArrowLeft: (i - 1 + tabs.length) % tabs.length,
          Home: 0,
          End: tabs.length - 1
        };
        if (e.key in keyMap) { e.preventDefault(); activate(tabs[keyMap[e.key]], true); }
      });
    });
  }

  /* =========================================================
     5. FORMULÁRIOS — validação acessível (cor + ícone + texto)
     ========================================================= */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setFieldState(input, message) {
    const group = input.closest('.form-group');
    const errorEl = document.getElementById(input.getAttribute('aria-describedby')?.split(' ')[0] ?? '');
    const invalid = Boolean(message);
    group?.classList.toggle('has-error', invalid);
    group?.classList.toggle('is-valid', !invalid && input.value.trim() !== '');
    input.setAttribute('aria-invalid', String(invalid));
    if (errorEl?.classList.contains('field-error')) errorEl.textContent = message || '';
    return !invalid;
  }

  const validators = {
    nome: (v) => !v ? 'Informe seu nome completo.' : v.length < 3 ? 'O nome precisa ter ao menos 3 caracteres.' : '',
    email: (v) => !v ? 'Informe seu e-mail.' : !EMAIL_RE.test(v) ? 'Digite um e-mail válido, como nome@exemplo.com.' : '',
    mensagem: (v) => !v ? 'Conte-nos um pouco sobre seu interesse.' : v.length < 10 ? 'Escreva ao menos 10 caracteres.' : '',
    'login-email': (v) => !v ? 'Informe seu e-mail.' : !EMAIL_RE.test(v) ? 'Digite um e-mail válido.' : '',
    'login-senha': (v) => !v ? 'Informe sua senha.' : v.length < 6 ? 'A senha precisa ter ao menos 6 caracteres.' : ''
  };

  function validateInput(input) {
    const rule = validators[input.id];
    return rule ? setFieldState(input, rule(input.value.trim())) : true;
  }

  function wireForm(form, fieldIds, onValid) {
    const inputs = fieldIds.map(id => document.getElementById(id));
    inputs.forEach(input => {
      input.addEventListener('blur', () => { if (input.value !== '' || input.closest('.has-error')) validateInput(input); });
      input.addEventListener('input', () => { if (input.closest('.has-error')) validateInput(input); });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const results = inputs.map(validateInput);
      if (results.every(Boolean)) onValid(inputs);
      else inputs[results.indexOf(false)].focus();   // leva o foco ao primeiro erro
    });
  }

  function feedback(node, type, text) {
    node.className = `feedback-msg ${type}`;
    node.textContent = text;
  }

  /* 5.1 Contato */
  const contactForm = $('#contact-form');
  const formFeedback = $('#form-feedback');

  if (contactForm && formFeedback) {
    const msg = $('#mensagem');
    const counter = $('#mensagem-count');
    msg?.addEventListener('input', () => { counter.textContent = `${msg.value.length}/${msg.maxLength}`; });

    wireForm(contactForm, ['nome', 'email', 'mensagem'], ([nome, email, mensagem]) => {
      const submit = $('button[type="submit"]', contactForm);
      submit.disabled = true;
      submit.textContent = 'Enviando…';

      setTimeout(() => {   // simula envio (sem backend)
        let leads = [];
        try { leads = JSON.parse(store.get(KEYS.leads, '[]')); } catch { leads = []; }
        leads.push({
          nome: nome.value.trim(), email: email.value.trim(), mensagem: mensagem.value.trim(),
          experiencia: $('#experiencia')?.value, data: new Date().toISOString()
        });
        store.set(KEYS.leads, JSON.stringify(leads));

        const primeiroNome = nome.value.trim().split(/\s+/)[0];
        contactForm.reset();
        $$('.form-group', contactForm).forEach(g => g.classList.remove('is-valid', 'has-error'));
        if (counter) counter.textContent = `0/${msg.maxLength}`;
        submit.disabled = false;
        submit.textContent = 'Enviar Inscrição';
        feedback(formFeedback, 'ok', `Inscrição enviada com sucesso, ${primeiroNome}! Em breve enviaremos os detalhes do treino.`);
      }, 600);
    });
  }

  /* 5.2 Login / Área do Atleta (demonstração, sem servidor) */
  const loginForm = $('#login-form');
  const loginFeedback = $('#login-feedback');
  const athletePanel = $('#athlete-panel');

  if (loginForm && loginFeedback) {
    const showPanel = (email) => {
      loginForm.style.display = 'none';
      if (athletePanel) {
        athletePanel.classList.add('show');
        const name = email.split('@')[0].replace(/[._-]+/g, ' ');
        $('#athlete-title').textContent = `Olá, ${name.charAt(0).toUpperCase() + name.slice(1)}!`;
        $('#athlete-email').textContent = email;
        $('#athlete-title').focus?.();
      }
    };

    wireForm(loginForm, ['login-email', 'login-senha'], ([email]) => {
      store.set(KEYS.session, email.value.trim());
      feedback(loginFeedback, 'ok', 'Autenticação validada! Bem-vindo à Área do Atleta.');
      setTimeout(() => { showPanel(email.value.trim()); $('#athlete-title')?.setAttribute('tabindex', '-1'); $('#athlete-title')?.focus(); }, 500);
    });

    const pwInput = $('#login-senha');
    const pwToggle = $('#pw-toggle');
    pwToggle?.addEventListener('click', () => {
      const show = pwInput.type === 'password';
      pwInput.type = show ? 'text' : 'password';
      pwToggle.textContent = show ? 'Ocultar' : 'Mostrar';
      pwToggle.setAttribute('aria-pressed', String(show));
    });

    $('#logout-btn')?.addEventListener('click', () => {
      store.remove(KEYS.session);
      athletePanel.classList.remove('show');
      loginForm.reset();
      loginForm.style.display = '';
      feedback(loginFeedback, '', '');
      $$('.form-group', loginForm).forEach(g => g.classList.remove('is-valid', 'has-error'));
      $('#login-email').focus();
    });

    const session = store.get(KEYS.session);
    if (session) showPanel(session);
  }

  /* =========================================================
     6. EFEITOS DE PÁGINA (revelar, contadores, scrollspy, topo)
     ========================================================= */
  // Revelar ao rolar + contadores animados
  const reveals = $$('.reveal');
  const animateCount = (node) => {
    const target = Number(node.dataset.count);
    const finalText = node.textContent;
    if (!target || prefersReducedMotion) return;
    const t0 = performance.now(), dur = 1100;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      node.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick); else node.textContent = finalText;
    };
    requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    let ioFired = false;
    const io = new IntersectionObserver((entries) => {
      ioFired = true;
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        const counter = $('[data-count]', entry.target);
        if (counter) animateCount(counter);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    reveals.forEach(r => io.observe(r));
    // Rede de segurança: se o observador nunca disparar, nada fica escondido
    setTimeout(() => { if (!ioFired) reveals.forEach(r => r.classList.add('in')); }, 3000);
  } else {
    reveals.forEach(r => r.classList.add('in'));
  }

  // Scrollspy: marca o link da seção visível (apenas na página inicial)
  const onHome = /(^|\/)(index\.html)?$/.test(location.pathname);
  if (onHome && 'IntersectionObserver' in window) {
    const navLinks = $$('.main-nav a[href*="#"]');
    const byId = new Map(navLinks.map(a => [a.hash.slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(a => a.removeAttribute('aria-current'));
        byId.get(entry.target.id)?.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    byId.forEach((_, id) => { const sec = document.getElementById(id); if (sec) spy.observe(sec); });
  }

  // Botão "voltar ao topo"
  const toTop = $('#to-top');
  if (toTop) {
    const onScroll = () => toTop.classList.toggle('show', window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' }));
  }

  // Ao seguir um link âncora, move o foco para a seção (ajuda leitores de tela e teclado)
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target) { if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
  });
});
