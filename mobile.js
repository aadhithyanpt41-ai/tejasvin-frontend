/* ══════════════════════════════════════════════════════════════════
   TEJASVIN — mobile.js  v27.07-stable
   PWA fullscreen • Update notification • Shared mobile enhancements
   ══════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ─── 1. PWA / FULLSCREEN ──────────────────────────────────────── */
  function tryFullscreen() {
    const el = document.documentElement;
    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (!isMobile) return;

    const enterFS = el.requestFullscreen
      || el.webkitRequestFullscreen
      || el.mozRequestFullScreen
      || el.msRequestFullscreen;

    if (enterFS && !document.fullscreenElement) {
      // Only try on first user interaction to respect browser policy
      function doFS() {
        enterFS.call(el).catch(() => {});
        document.removeEventListener('touchstart', doFS);
        document.removeEventListener('click', doFS);
      }
      document.addEventListener('touchstart', doFS, { once: true, passive: true });
      document.addEventListener('click', doFS, { once: true });
    }
  }

  /* ─── 2. UPDATE NOTIFICATION ───────────────────────────────────── */
  const NOTIF_KEY = 'tj_update_notif_v2203';

  function showUpdateNotification() {
    if (localStorage.getItem(NOTIF_KEY)) return;

    const overlay = document.createElement('div');
    overlay.id = 'update-notification';
    overlay.innerHTML = `
      <div class="update-notif__card">
        <span class="update-notif__icon">⚡</span>
        <div class="update-notif__badge">✦ New Update · v27.07-stable</div>
        <h2 class="update-notif__title">TEJASVIN is now fully optimised for mobile</h2>
        <p class="update-notif__body">
          We've rebuilt the entire mobile experience from the ground up — 
          faster, smoother, and more beautiful than ever.
        </p>
        <div class="update-notif__features">
          <div class="update-notif__feature">
            <span class="update-notif__feature-icon">✦</span>
            Glass-morphism UI with dynamic card design
          </div>
          <div class="update-notif__feature">
            <span class="update-notif__feature-icon">✦</span>
            Full-screen immersive shopping experience
          </div>
          <div class="update-notif__feature">
            <span class="update-notif__feature-icon">✦</span>
            Smooth entrance animations on every page
          </div>
          <div class="update-notif__feature">
            <span class="update-notif__feature-icon">✦</span>
            Instant add-to-cart with one tap
          </div>
        </div>
        <button class="update-notif__dismiss" id="notifDismissBtn">Continue Shopping →</button>
      </div>
    `;

    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    document.getElementById('notifDismissBtn').addEventListener('click', function () {
      overlay.style.opacity = '0';
      overlay.style.transition = 'opacity 0.3s ease';
      setTimeout(function () {
        overlay.remove();
        document.body.style.overflow = '';
      }, 320);
      localStorage.setItem(NOTIF_KEY, '1');
    });
  }

  /* ─── 3. SCROLL PROGRESS BAR ───────────────────────────────────── */
  function initScrollProgress() {
    const bar = document.createElement('div');
    bar.id = 'scroll-progress-bar';
    document.body.appendChild(bar);

    window.addEventListener('scroll', function () {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const percent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      bar.style.width = percent + '%';
    }, { passive: true });
  }

  /* ─── 4. BACK TO TOP ───────────────────────────────────────────── */
  function initBackToTop() {
    const btn = document.createElement('a');
    btn.id = 'back-to-top';
    btn.href = '#';
    btn.title = 'Back to top';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '↑';

    document.body.appendChild(btn);

    window.addEventListener('scroll', function () {
      if (window.scrollY > 400) {
        btn.classList.add('visible');
      } else {
        btn.classList.remove('visible');
      }
    }, { passive: true });

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ─── 5. SCROLL-REVEAL ANIMATIONS ─────────────────────────────── */
  function initRevealAnimations() {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    function applyReveal() {
      document.querySelectorAll('.card-wrapper').forEach(function (el) {
        el.classList.add('reveal');
        observer.observe(el);
      });

      document.querySelectorAll('.section-header, .trust-bar, .banner__box').forEach(function (el) {
        el.classList.add('reveal');
        observer.observe(el);
      });

      // Staggered grid reveals
      document.querySelectorAll('.product-grid').forEach(function (grid) {
        grid.classList.add('reveal-grid');
      });
    }

    applyReveal();

    // Re-apply after dynamic content loads (Firebase products)
    const mutationObs = new MutationObserver(function () {
      applyReveal();
    });

    const grids = document.querySelectorAll('.product-grid');
    grids.forEach(function (grid) {
      mutationObs.observe(grid, { childList: true });
    });
  }

  /* ─── 6. MOBILE FILTER BUTTONS INJECTION ──────────────────────── */
  function injectMobileFilterButtons() {
    if (window.innerWidth > 749) return;
    const filterBar = document.querySelector('.collection-filter-bar');
    if (!filterBar) return;
    if (filterBar.querySelector('.mobile-filter-btn')) return;

    // Create two buttons
    const filterBtn = document.createElement('button');
    filterBtn.className = 'mobile-filter-btn';
    filterBtn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0">
        <path d="M3 6h18M7 12h10M11 18h2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>
      FILTER`;

    const sortBtn = document.createElement('button');
    sortBtn.className = 'mobile-sort-btn';
    sortBtn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0">
        <path d="M3 8l4-4 4 4M7 4v16M21 16l-4 4-4-4M17 20V4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      SORT BY`;

    // Sort button opens native select
    const existingSelect = filterBar.querySelector('select');
    sortBtn.addEventListener('click', function () {
      if (existingSelect) existingSelect.click();
    });

    filterBar.insertBefore(filterBtn, filterBar.firstChild);
    filterBar.insertBefore(sortBtn, filterBar.children[1]);
  }

  /* ─── 7. MOBILE CATALOG HERO BANNER INJECTION ──────────────────── */
  function injectCatalogHero() {
    if (window.innerWidth > 749) return;
    if (!document.querySelector('.collection-filter-bar')) return; // only catalog
    if (document.querySelector('.catalog-mobile-hero')) return;

    const hero = document.createElement('div');
    hero.className = 'catalog-mobile-hero';
    hero.innerHTML = `
      <div class="catalog-mobile-hero__text">
        <div class="catalog-mobile-hero__label">Collection</div>
        <div class="catalog-mobile-hero__title">Dharma<br>Collection</div>
      </div>
      <img
        src="/images/images/hero-banner.jpg"
        alt="Dharma Collection"
        class="catalog-mobile-hero__img"
        onerror="this.style.display='none'"
      >
    `;

    const mainContent = document.getElementById('MainContent');
    if (mainContent) {
      mainContent.insertBefore(hero, mainContent.firstChild);
    }
  }

  /* ─── 8. QUICK-ADD + BUTTON ON PRODUCT CARDS ───────────────────── */
  function injectQuickAddButtons() {
    function addButtons() {
      document.querySelectorAll('.card--standard').forEach(function (card) {
        const content = card.querySelector('.card__content');
        if (!content) return;
        if (content.querySelector('.card-quick-add')) return;

        const info = content.querySelector('.card__information');
        if (!info) return;

        // Wrap price + add button in a row
        const priceEl = info.querySelector('.price');
        if (!priceEl) return;

        const row = document.createElement('div');
        row.className = 'card-info-row';

        const priceClone = priceEl.cloneNode(true);
        const addBtn = document.createElement('button');
        addBtn.className = 'card-quick-add';
        addBtn.textContent = '+';
        addBtn.title = 'Quick add to cart';
        addBtn.setAttribute('aria-label', 'Add to cart');

        addBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();

          // Get product data from the card
          const cardWrapper = card.closest('.card-wrapper');
          const nameEl = card.querySelector('.card__heading');
          const name = nameEl ? nameEl.textContent.trim() : 'Product';
          const priceText = priceEl.querySelector('.price-item--sale');
          const priceStr = priceText ? priceText.textContent.trim() : '₹ 0';
          const price = parseInt(priceStr.replace(/[^\d]/g, '')) || 0;
          const imgEl = cardWrapper ? cardWrapper.querySelector('img') : null;
          const image = imgEl ? imgEl.src : '';

          // Animate button
          addBtn.style.background = 'rgba(201,162,77,0.5)';
          addBtn.style.transform = 'scale(1.15)';
          setTimeout(function () {
            addBtn.style.background = '';
            addBtn.style.transform = '';
          }, 250);

          // Use global addToCart if available
          if (typeof window.addToCart === 'function') {
            window.addToCart({ name, price, image, size: 'Default', qty: 1 });
          } else if (typeof window.cart !== 'undefined' && typeof window.cart.add === 'function') {
            window.cart.add({ name, price, image, size: 'Default', qty: 1 });
          }

          // Show toast
          if (typeof window.showToast === 'function') {
            window.showToast(name + ' added to cart!');
          }
        });

        priceEl.parentNode.replaceChild(row, priceEl);
        row.appendChild(priceClone);
        row.appendChild(addBtn);
      });
    }

    addButtons();

    // Re-run after Firebase loads products
    const observer = new MutationObserver(addButtons);
    document.querySelectorAll('.product-grid').forEach(function (grid) {
      observer.observe(grid, { childList: true });
    });
  }

  /* ─── 9. VERSION LINK IN FOOTER ────────────────────────────────── */
  function injectVersionLink() {
    const footerBottom = document.querySelector('.footer__content-bottom-wrapper');
    if (!footerBottom) return;
    if (footerBottom.querySelector('.version-link')) return;

    const link = document.createElement('a');
    link.href = '/webapp-version/';
    link.className = 'version-link';
    link.setAttribute('aria-label', 'View app version and changelog');
    link.innerHTML = `<span class="version-link__dot"></span> version 27.07-stable`;

    footerBottom.appendChild(link);
  }

  /* ─── INIT ──────────────────────────────────────────────────────── */
  function init() {
    tryFullscreen();
    initScrollProgress();
    initBackToTop();
    initRevealAnimations();
    injectMobileFilterButtons();
    injectCatalogHero();
    injectQuickAddButtons();
    injectVersionLink();
    showUpdateNotification();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
