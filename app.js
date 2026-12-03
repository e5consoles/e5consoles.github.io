(() => {
  'use strict';

  const SAFE_IMG_RE = /^img\/[a-z0-9._-]+$/i;
  const SAFE_HTTPS_RE = /^https:\/\//i;
  const SAFE_HASH_RE = /^#[a-z0-9_-]+$/i;

  function setCaption(el, title, kind) {
    if (!el) return;
    const strong = document.createElement('strong');
    strong.textContent = title || '';
    const sep = document.createElement('span');
    sep.textContent = '|';
    const tail = document.createTextNode(kind || '');
    el.replaceChildren(strong, sep, tail);
  }

  // Relógio na barra superior
  const clock = document.getElementById('clock');
  if (clock) {
    const tick = () => {
      clock.textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    };
    tick();
    setInterval(tick, 30000);
  }

  // Fileira de módulos
  const apps = document.querySelectorAll('.shelf .app');
  const caption = document.getElementById('caption');
  function selectApp(app) {
    apps.forEach((a) => a.setAttribute('aria-current', a === app ? 'true' : 'false'));
    setCaption(caption, app.dataset.title, app.dataset.kind);
  }
  apps.forEach((a) => {
    a.addEventListener('focus', () => selectApp(a));
    a.addEventListener('mouseenter', () => selectApp(a));
  });

  // Abas superiores
  const tabs = document.querySelectorAll('.tabs a');
  function markTab() {
    const hash = location.hash || '#inicio';
    tabs.forEach((t) => {
      t.setAttribute('aria-current', t.getAttribute('href') === hash ? 'true' : 'false');
    });
  }
  window.addEventListener('hashchange', markTab);
  markTab();

  // Lightbox da galeria
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbCap = document.getElementById('lb-caption');
  const lbScroll = document.getElementById('lb-scroll');
  const lbClose = document.getElementById('lb-close');

  function openLb(fig) {
    if (!lb || !lbImg || !lbCap || !lbScroll) return;
    const img = fig.querySelector('img');
    if (!img) return;
    const fullSrc = img.dataset.full || img.getAttribute('src') || '';
    if (!SAFE_IMG_RE.test(fullSrc)) return;
    lbImg.src = fullSrc;
    lbImg.alt = img.alt || '';
    lbCap.textContent = (img.alt || 'Imagem') + ' · clique fora ou pressione Esc para fechar';
    lbScroll.scrollTop = 0;
    lb.showModal();
  }

  document.querySelectorAll('.games .game').forEach((g) => {
    g.addEventListener('click', () => openLb(g));
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLb(g);
      }
    });
  });
  if (lbClose && lb) {
    lbClose.addEventListener('click', () => lb.close());
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target === lbScroll) lb.close();
    });
  }

  // Carrossel 3D de módulos
  const carousel = document.getElementById('carousel');
  const cvItems = document.querySelectorAll('.cv-item');
  const cvTitle = document.getElementById('cv-title');
  const cvSub = document.getElementById('cv-sub');
  const cvPrev = document.getElementById('cv-prev');
  const cvNext = document.getElementById('cv-next');
  let cvIdx = 0;

  function cvLayout() {
    if (!cvItems.length) return;
    const w = cvItems[0].offsetWidth;
    const step = window.innerWidth <= 640 ? w * 0.92 : w * 1.25;
    cvItems.forEach((el, i) => {
      const off = i - cvIdx;
      const abs = Math.abs(off);
      const x = off * step;
      const z = abs === 0 ? 0 : -180 - abs * 40;
      const ry = off === 0 ? 0 : (off < 0 ? 42 : -42);
      const s = abs === 0 ? 1.25 : 0.82;
      el.style.transform = `translate(-50%,-50%) translateX(${x}px) translateZ(${z}px) rotateY(${ry}deg) scale(${s})`;
      el.style.opacity = abs > 2 ? '0' : (abs === 0 ? '1' : '0.6');
      el.style.zIndex = String(10 - abs);
      el.style.visibility = abs > 2 ? 'hidden' : 'visible';
      el.setAttribute('aria-current', off === 0 ? 'true' : 'false');
    });
    const cur = cvItems[cvIdx];
    if (cvTitle) cvTitle.textContent = cur.dataset.title || '';
    if (cvSub) cvSub.textContent = cur.dataset.sub || '';
    if (cvPrev) cvPrev.disabled = cvIdx === 0;
    if (cvNext) cvNext.disabled = cvIdx === cvItems.length - 1;
  }

  function cvGo(n) {
    cvIdx = Math.max(0, Math.min(cvItems.length - 1, n));
    cvLayout();
  }

  if (carousel && cvItems.length) {
    cvItems.forEach((el, i) => {
      el.addEventListener('click', () => {
        if (i === cvIdx) {
          const target = el.dataset.href || '';
          if (SAFE_HASH_RE.test(target)) location.hash = target;
        } else {
          cvGo(i);
        }
      });
    });
    if (cvPrev) cvPrev.addEventListener('click', () => cvGo(cvIdx - 1));
    if (cvNext) cvNext.addEventListener('click', () => cvGo(cvIdx + 1));
    carousel.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); cvGo(cvIdx - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); cvGo(cvIdx + 1); }
    });
    let touchX = 0;
    carousel.addEventListener('touchstart', (e) => {
      if (e.changedTouches && e.changedTouches[0]) touchX = e.changedTouches[0].clientX;
    }, { passive: true });
    carousel.addEventListener('touchend', (e) => {
      if (!e.changedTouches || !e.changedTouches[0]) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) cvGo(cvIdx + (dx < 0 ? 1 : -1));
    }, { passive: true });
    window.addEventListener('resize', cvLayout);
    cvLayout();
  }

  // Seletor de plataforma (Windows / Batocera) com manipulação segura de DOM
  const dlPlats = document.querySelectorAll('.dl-plat');
  const dlBtnText = document.getElementById('dl-btn-text');
  const dlBadge = document.getElementById('dl-badge');
  const dlDesc = document.getElementById('dl-desc');
  const dlIcoWin = document.getElementById('dl-ico-win');
  const dlIcoBato = document.getElementById('dl-ico-bato');
  const dlLink = document.getElementById('dl-link');
  const dlSize = document.getElementById('dl-size');
  const dlHashBox = document.getElementById('dl-hash-box');
  const dlHashCode = document.getElementById('dl-hash-code');
  const dlCopyBtn = document.getElementById('dl-copy-btn');
  const dlPlusToggle = document.getElementById('dl-plus-toggle');
  const dlDistrosCollapse = document.getElementById('dl-distros-collapse');

  const dlData = {
    windows: {
      badge: 'Nativo',
      text: 'Download direto (Windows)',
      desc: 'Aplicativo completo para Windows com as três abas e o simulador do EmulationStation.',
      href: 'https://github.com/Lin2127/E5-Consoles/releases/tag/v1.0',
      size: '',
      sha256: ''
    },
    batocera: {
      badge: '.AppImage',
      text: 'Download direto (.AppImage)',
      desc: 'Pacote portátil .AppImage para Batocera Linux e distros compatíveis (Ubuntu, Debian, Fedora, Linux Mint, Arch).',
      href: 'https://github.com/Lin2127/E5-Consoles/releases/tag/v1.0',
      size: '',
      sha256: ''
    }
  };

  let activePlat = 'windows';

  function renderPlatform(key) {
    const item = dlData[key];
    if (!item) return;
    activePlat = key;
    dlPlats.forEach((b) => b.setAttribute('aria-selected', b.dataset.plat === key ? 'true' : 'false'));
    if (dlBadge) dlBadge.textContent = item.badge;
    if (dlBtnText) dlBtnText.textContent = item.text;
    if (dlDesc) dlDesc.textContent = item.desc;
    if (dlIcoWin) dlIcoWin.classList.toggle('is-hidden', key !== 'windows');
    if (dlIcoBato) dlIcoBato.classList.toggle('is-hidden', key !== 'batocera');
    if (dlLink && SAFE_HTTPS_RE.test(item.href)) dlLink.href = item.href;
    if (dlSize) dlSize.textContent = item.size ? ` · ${item.size}` : '';
    if (dlHashBox && dlHashCode) {
      if (item.sha256) {
        dlHashCode.textContent = item.sha256;
        dlHashBox.classList.remove('is-hidden');
      } else {
        dlHashCode.textContent = '';
        dlHashBox.classList.add('is-hidden');
      }
    }
  }

  dlPlats.forEach((btn) => {
    btn.addEventListener('click', () => renderPlatform(btn.dataset.plat));
    btn.addEventListener('keydown', (e) => {
      if (e.target === btn && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        renderPlatform(btn.dataset.plat);
      }
    });
  });

  if (dlCopyBtn && dlHashCode) {
    dlCopyBtn.addEventListener('click', async () => {
      const value = dlHashCode.textContent || '';
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        dlCopyBtn.textContent = 'Copiado';
      } catch {
        dlCopyBtn.textContent = 'Erro';
      }
      setTimeout(() => { dlCopyBtn.textContent = 'Copiar'; }, 1500);
    });
  }

  if (dlPlusToggle && dlDistrosCollapse) {
    dlPlusToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      renderPlatform('batocera');
      const nextState = dlPlusToggle.getAttribute('aria-expanded') !== 'true';
      dlPlusToggle.setAttribute('aria-expanded', nextState ? 'true' : 'false');
      dlDistrosCollapse.setAttribute('aria-hidden', nextState ? 'false' : 'true');
      dlDistrosCollapse.classList.toggle('is-open', nextState);
    });
  }

  // Enriquecimento progressivo opcional via /api/catalog (quando servido por server.js)
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    fetch('/api/catalog', { headers: { Accept: 'application/json' }, credentials: 'omit' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || typeof data !== 'object') return;
        const list = Array.isArray(data.downloads) ? data.downloads : [];
        for (const d of list) {
          const plat = String(d.platform || '').toLowerCase();
          const target = plat.includes('win') ? 'windows' : (plat.includes('bato') || plat.includes('linux') ? 'batocera' : null);
          if (!target || !SAFE_HTTPS_RE.test(String(d.url || ''))) continue;
          dlData[target].href = d.url;
          if (d.label) dlData[target].text = d.label;
          if (d.size) dlData[target].size = d.size;
          if (d.sha256) dlData[target].sha256 = d.sha256;
        }
        renderPlatform(activePlat);

        const repo = data.repo || {};
        const repoLink = document.getElementById('repo-link');
        if (repoLink && SAFE_HTTPS_RE.test(String(repo.url || ''))) {
          repoLink.href = repo.url;
        }
      })
      .catch(() => {
        // Modo estático (ex.: GitHub Pages): mantém os links padrão embutidos no HTML.
      });
  }
})();
