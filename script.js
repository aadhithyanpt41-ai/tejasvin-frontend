// ===== TEJASVIN SCRIPT.JS =====
// Requires cart.js to be loaded before this file.
// Requires Firebase SDK for Auth features on order-tracking and auth pages.

// ── WISHLIST MODULE ───────────────────────────────────────────────────────────
const Wishlist = {
    _key: 'tejasvin_wishlist',
    get() { try { return JSON.parse(localStorage.getItem(this._key) || '[]'); } catch (e) { return []; } },
    save(ids) { localStorage.setItem(this._key, JSON.stringify(ids)); },
    has(id) { return this.get().includes(id); },
    add(id) { const ids = this.get(); if (!ids.includes(id)) { ids.push(id); this.save(ids); } },
    remove(id) { this.save(this.get().filter(x => x !== id)); },
    toggle(id) { if (this.has(id)) { this.remove(id); return false; } else { this.add(id); return true; } },
    count() { return this.get().length; }
};

// ── VIEW HISTORY (for recommendations) ────────────────────────────────────────
const ViewHistory = {
    _key: 'tejasvin_view_history',
    get() { try { return JSON.parse(localStorage.getItem(this._key) || '{}'); } catch(e) { return {}; } },
    track(id) {
        const h = this.get();
        h[id] = (h[id] || 0) + 1;
        // Keep only top 50 products to avoid localStorage bloat
        const sorted = Object.entries(h).sort((a,b) => b[1]-a[1]).slice(0, 50);
        localStorage.setItem(this._key, JSON.stringify(Object.fromEntries(sorted)));
    },
    getRecommended(excludeId, limit = 4) {
        const h = this.get();
        return Object.entries(h)
            .filter(([id]) => id !== excludeId)
            .sort((a,b) => b[1]-a[1])
            .slice(0, limit)
            .map(([id]) => id);
    }
};

// ── PRODUCTS DATA ─────────────────────────────────────────────────────────────
let PRODUCTS = [];

// ── STOCK BADGE HELPER ────────────────────────────────────────────────────────
function getStockBadge(stock) {
    const s = parseInt(stock) || 0;
    if (s <= 0)  return { text: 'Sold Out', class: 'badge--sold-out', level: 'out' };
    if (s <= 3)  return { text: `Only ${s} Left!`, class: 'badge--low-stock', level: 'critical' };
    if (s <= 10) return { text: 'Selling Fast', class: 'badge--selling-fast', level: 'warning' };
    return { text: '', class: '', level: 'ok' };
}

// ── FETCH PRODUCTS FROM API ──────────────────────────────────────────────────
let _initialFetchCompleted = false;

async function fetchProducts() {
  if (typeof db === 'undefined') return;

  return new Promise((resolve) => {
    db.ref('products').on('value', (snapshot) => {
      const data = snapshot.val();
      if (!data) {
          if (!_initialFetchCompleted) { _initialFetchCompleted = true; resolve(); }
          return;
      }

      const legacyIds = ['abhimanyu', 'bheeman', 'bhishma', 'krishna', 'calm'];
      const currentCount = PRODUCTS.length;
      
      PRODUCTS = Object.keys(data)
          .filter(key => {
              const p = data[key];
              const isLegacy = legacyIds.includes(key.toLowerCase());
              const hasMultipleImages = Array.isArray(p.images) && p.images.length > 0;
              const isFirebaseId = key.startsWith('-');
              return hasMultipleImages || (isFirebaseId && !isLegacy);
          })
          .map(key => {
              const p = data[key];
              return {
                  id: key,
                  name: p.title,
                  price: parseFloat(p.price),
                  originalPrice: parseFloat(p.price) + 500,
                  href: `/product.html?id=${key}`,
                  images: Array.isArray(p.images) ? p.images : (p.image ? [p.image] : []),
                  img1: Array.isArray(p.images) && p.images[0] ? p.images[0] : (p.image || ""),
                  img2: Array.isArray(p.images) && p.images[1] ? p.images[1] : (p.image || ""), 
                  description: p.description || `${p.title}`,
                  stock: p.stock || 0,
                  sizes: p.sizes || 'S, M, L, XL, XXL',
                  badge: (p.stock > 0) ? "New" : "Sold Out",
                  stockBadge: getStockBadge(p.stock)
              };
          });

      // Update product counts globally
      document.querySelectorAll('.product-count').forEach(el => {
          el.innerText = `${PRODUCTS.length} products`;
      });

      // Update Grids
      const homeGrid = document.getElementById('productGrid');
      if (homeGrid) renderProducts(homeGrid, PRODUCTS.slice(0, 4));

      const newDropGrid = document.getElementById('newDropGrid');
      if (newDropGrid) renderProducts(newDropGrid, PRODUCTS.slice(-4)); 

      const catGrid = document.getElementById('catalogGrid');
      if (catGrid) renderProducts(catGrid, PRODUCTS);

      // Product Page elements
      if (window.location.pathname.includes('product.html')) {
          if (!_initialFetchCompleted) {
              loadDynamicProduct();
              renderRelatedProducts();
              const loader = document.getElementById('pageLoader');
              if (loader) setTimeout(() => loader.classList.add('fade-out'), 200);
          } else {
              // Smart update of current product stock if currently viewing
              const pid = new URLSearchParams(window.location.search).get('id');
              const currentProd = PRODUCTS.find(p => p.id === pid);
              const stockEl = document.getElementById('productStockStatus');
              if (currentProd && stockEl) {
                  const sb = currentProd.stockBadge;
                  if (sb.level === 'out') stockEl.innerHTML = `<span class="stock-badge badge--sold-out">Sold Out</span>`;
                  else if (sb.level === 'critical') stockEl.innerHTML = `<span class="stock-badge badge--low-stock"><span class="stock-badge__dot"></span>${sb.text}</span>`;
                  else if (sb.level === 'warning') stockEl.innerHTML = `<span class="stock-badge badge--selling-fast">${sb.text}</span> <span style="color:var(--cream-70);font-weight:500;font-size:1.3rem;margin-left:0.6rem">${currentProd.stock} in stock</span>`;
                  else stockEl.innerHTML = `<span style="color:var(--accent-rgb)">In Stock</span> <span style="color:var(--cream-40);font-weight:500;font-size:1.3rem;margin-left:0.4rem">(${currentProd.stock} available)</span>`;
              }
          }
      }

      // Update catalog specific stock badges
      document.querySelectorAll('[data-product-stock-id]').forEach(el => {
          const id = el.getAttribute('data-product-stock-id');
          const product = PRODUCTS.find(p => p.id === id);
          if (!product) return;
          const sb = product.stockBadge;
          if (sb && sb.text) {
              el.innerHTML = `<span class="stock-badge ${sb.class}">${sb.level === 'critical' ? '<span class="stock-badge__dot"></span>' : ''}${sb.text}</span>`;
              el.style.display = '';
          } else { el.innerHTML = ''; el.style.display = 'none'; }
      });

      if (!_initialFetchCompleted) {
          _initialFetchCompleted = true;
          resolve();
      }
    });
  });
}

// initRealtimeStockListener is removed as fetchProducts now actively listens to all changes

function renderRelatedProducts() {
    const relatedGrid = document.getElementById('relatedProductsGrid');
    if (!relatedGrid) return;
    
    const urlParams = new URLSearchParams(window.location.search);
    const currentId = urlParams.get('id');
    
    // Smart recommendation: use view history first, fall back to random
    const recommendedIds = ViewHistory.getRecommended(currentId, 4);
    let recommended = recommendedIds
        .map(id => PRODUCTS.find(p => p.id === id))
        .filter(Boolean);
    
    // Fill remaining spots with other products (by newest) if not enough history
    if (recommended.length < 4) {
        const already = new Set([currentId, ...recommended.map(p => p.id)]);
        const fill = PRODUCTS
            .filter(p => !already.has(p.id))
            .sort(() => 0.5 - Math.random())
            .slice(0, 4 - recommended.length);
        recommended = [...recommended, ...fill];
    }
        
    renderProducts(relatedGrid, recommended);
    
    // Also render personalized "For You" section if it exists
    const forYouGrid = document.getElementById('forYouGrid');
    if (forYouGrid) {
        const forYouIds = ViewHistory.getRecommended(currentId, 8);
        let forYou = forYouIds.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean);
        if (forYou.length < 4) {
            const already = new Set([currentId, ...forYou.map(p => p.id)]);
            const fill = PRODUCTS.filter(p => !already.has(p.id)).slice(0, 8 - forYou.length);
            forYou = [...forYou, ...fill];
        }
        renderProducts(forYouGrid, forYou.slice(0, 4));
    }
}

// Fetch ASAP
fetchProducts();

// ── RENDER PRODUCTS GRID ──────────────────────────────────────────────────────
function renderProducts(gridElement, productsToRender) {
    if (!gridElement || !productsToRender) return;
    gridElement.innerHTML = ''; // Clear hardcoded HTML
    
    productsToRender.forEach(product => {
        const isWishlisted = Wishlist.has(product.id);
        const item = document.createElement('li');
        item.className = 'grid__item section-fade-in';
        item.setAttribute('data-price', product.price);
        item.setAttribute('data-product-id', product.id);
        
        item.innerHTML = `
            <div class="card-wrapper product-card-wrapper" style="position:relative;">
                <!-- Wishlist heart -->
                <button class="card-wishlist-btn ${isWishlisted ? 'is-wishlisted' : ''}" data-id="${product.id}" aria-label="${isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}" title="${isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}">
                    <svg viewBox="0 0 24 24" fill="${isWishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                    </svg>
                </button>
                <div class="card card--standard card--media">
                    <div class="card__inner color-scheme-3 gradient ratio" style="--ratio-percent: 128.3%;">
                        <div class="card__media">
                            <a href="${product.href}" style="display:block;position:absolute;inset:0;z-index:1;">
                                <div class="media media--transparent media--hover-effect">
                                    <img src="${product.img1}" alt="${product.name}" class="motion-reduce" loading="lazy" width="682" height="875" onerror="this.style.display='none';this.parentElement.style.background='#141414'">
                                    ${product.img2 ? `<img src="${product.img2}" alt="Alternative view" class="motion-reduce" loading="lazy" width="682" height="875" onerror="this.style.display='none'">` : ''}
                                </div>
                            </a>
                        </div>
                        <div class="card__content">
                            <div class="card__badge bottom left">
                                ${product.badge ? `<span class="badge ${product.badge.toLowerCase() === 'sold out' ? 'badge--sold-out' : ''}">${product.badge}</span>` : ''}
                            </div>
                            ${product.stockBadge && product.stockBadge.text ? `<div class="card__stock-badge top right" data-product-stock-id="${product.id}"><span class="stock-badge ${product.stockBadge.class}">${product.stockBadge.level === 'critical' ? '<span class="stock-badge__dot"></span>' : ''}${product.stockBadge.text}</span></div>` : ''}
                        </div>
                    </div>
                    <div class="card__content">
                        <div class="card__information">
                            <h3 class="card__heading h5">
                                <a href="${product.href}" class="full-unstyled-link">${product.name}</a>
                            </h3>
                            <div class="card-information">
                                <div class="price price--on-sale">
                                    <div class="price__container">
                                        <div class="price__sale">
                                            <span><s class="price-item price-item--regular">Rs. ${product.originalPrice.toFixed(0)}</s></span>
                                            <span class="price-item price-item--sale">Rs. ${product.price.toFixed(0)}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        gridElement.appendChild(item);
    });
    
    // Bind wishlist buttons
    gridElement.querySelectorAll('.card-wishlist-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const id = btn.getAttribute('data-id');
            const added = Wishlist.toggle(id);
            const svg = btn.querySelector('svg path');
            if (added) {
                btn.classList.add('is-wishlisted');
                if (svg) svg.setAttribute('fill', 'currentColor');
                showToast('Saved to Wishlist ♥');
            } else {
                btn.classList.remove('is-wishlisted');
                if (svg) svg.setAttribute('fill', 'none');
                showToast('Removed from Wishlist');
            }
            updateWishlistBadge();
        });
    });
    
    // Re-init intersection observers for new items
    initScrollAnimations();
}

// ── BACKEND URL ───────────────────────────────────────────────────────────────
const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.protocol === 'file:';
const ADMIN_BACKEND = isLocal ? 'http://localhost:5000' : 'https://tejasvin-costumers.onrender.com';
const AI_BACKEND = 'https://tejasvin-ai.onrender.com/';

// ── TOAST SYSTEM ──────────────────────────────────────────────────────────────
function showToast(message, type = 'success', duration = 3000) {
    let toast = document.getElementById('globalToast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'globalToast';
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = 'toast' + (type === 'error' ? ' toast--error' : '');
    requestAnimationFrame(() => {
        toast.classList.add('show');
    });
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
        toast.classList.remove('show');
    }, duration);
}

// ── CART BADGE ────────────────────────────────────────────────────────────────
function updateCartBadge() {
    const badge = document.getElementById('cartBadge');
    if (!badge) return;
    const count = Cart.count();
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
}

// ── WISHLIST BADGE ────────────────────────────────────────────────────────────
function updateWishlistBadge() {
    const badge = document.getElementById('wishlistBadge');
    if (!badge) return;
    const count = Wishlist.count();
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
}

// ── TEJASVIN AI CHAT ──────────────────────────────────────────────────────────
function initTejasvinAI() {
    const btn = document.getElementById('aiChatBtn');
    const panel = document.getElementById('aiChatPanel');
    const closeBtn = document.getElementById('aiChatClose');
    const input = document.getElementById('aiChatInput');
    const sendBtn = document.getElementById('aiChatSend');
    const messages = document.getElementById('aiChatMessages');
    if (!btn || !panel) return;

    // Build the payload lazily (called at send time, not init time)
    // Reads from the PRODUCTS array which is already populated by Firebase
    function buildPayload(userQuestion = null) {
        // Get product from PRODUCTS array via URL param (most reliable source)
        const urlParams = new URLSearchParams(window.location.search);
        const productId = urlParams.get('id');
        const product = PRODUCTS.find(p => p.id === productId);

        const name = product?.name
            || document.querySelector('.product__title')?.textContent?.trim()
            || 'TEJASVIN Product';
        const rawPrice = product?.price
            || document.getElementById('productPriceSale')?.textContent?.replace('Rs.', '').trim()
            || '0';
        const desc = product?.description
            || document.getElementById('productDescription')?.textContent?.trim()
            || 'Premium Indian cultural streetwear.';
        const sizes = product?.sizes
            ? product.sizes.split(',').map(s => s.trim())
            : ['S', 'M', 'L', 'XL', 'XXL'];
        const stock = product?.stock != null ? String(product.stock) : '';

        const payload = {
            name,
            price: String(rawPrice),
            description: desc.slice(0, 500),
            fabric: '240 GSM 100% bio-washed premium cotton',
            sizes,
            stock,
            category: 'Cultural Streetwear'
        };

        // Pass question as a clean separate field — backend handles it differently
        if (userQuestion) payload.question = userQuestion.trim();

        return payload;
    }

    let isOpen = false;
    let hasAutoExplained = false;

    function openChat() {
        isOpen = true;
        panel.classList.add('is-open');
        btn.classList.add('is-active');
        input?.focus();

        // Show welcome + auto-explain the product on first open
        if (messages && messages.children.length === 0) {
            let greeting = '✦ Namaste! I am Tejasvin AI. Let me explain this product for you...';
            try {
                const savedUser = JSON.parse(localStorage.getItem('tejasvin_user') || 'null');
                const userName = savedUser?.name || savedUser?.email?.split('@')[0];
                if (userName) {
                    greeting = `✦ Welcome back, ${userName}! Let me explain this product for you...`;
                }
            } catch(_) {}
            appendMessage('ai', greeting);

            // Auto-fetch product explanation on first open
            if (!hasAutoExplained) {
                hasAutoExplained = true;
                getExplanation(null);
            }
        }
    }

    function closeChat() {
        isOpen = false;
        panel.classList.remove('is-open');
        btn.classList.remove('is-active');
    }

    btn.addEventListener('click', () => isOpen ? closeChat() : openChat());
    closeBtn?.addEventListener('click', closeChat);

    async function getExplanation(userQuestion) {
        const payload = buildPayload(userQuestion);
        const typing = appendMessage('ai', '...', true);
        try {
            const res = await fetch('https://tejasvin-ai.onrender.com/explain-product', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            typing.remove();
            if (data.success && data.explanation) {
                appendMessage('ai', data.explanation);
            } else {
                // Log exact backend error to console for debugging
                console.error('[Tejasvin AI] Backend error:', data);
                appendMessage('ai', data.detail || 'The AI could not process this request. Please try again.');
            }
        } catch (err) {
            typing.remove();
            console.error('[Tejasvin AI] Network error:', err);
            appendMessage('ai', 'Connection error — the AI server may be waking up (Render free tier sleeps). Please try again in 30 seconds.');
        }
    }

    async function sendMessage() {
        const text = input?.value?.trim();
        if (!text) return;
        input.value = '';
        appendMessage('user', text);
        await getExplanation(text);
    }

    sendBtn?.addEventListener('click', sendMessage);
    input?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } });

    function appendMessage(role, text, isTyping = false) {
        const el = document.createElement('div');
        el.className = `ai-msg ai-msg--${role}${isTyping ? ' ai-msg--typing' : ''}`;
        el.innerHTML = isTyping
            ? '<span class="ai-typing-dot"></span><span class="ai-typing-dot"></span><span class="ai-typing-dot"></span>'
            : escapeHtml(text);
        messages?.appendChild(el);
        messages?.scrollTo({ top: messages.scrollHeight, behavior: 'smooth' });
        return el;
    }

    function escapeHtml(str) {
        return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/\n/g,'<br>');
    }
}

// ── WISHLIST PAGE ─────────────────────────────────────────────────────────────
function initWishlistPage() {
    const container = document.getElementById('wishlistGrid');
    if (!container) return;
    // Always render from localStorage — no auth required
    renderWishlistItems(container);
}

function renderWishlistItems(container) {
    const ids = Wishlist.get();
    if (!PRODUCTS.length) {
        // Wait for products to load
        const poll = setInterval(() => {
            if (PRODUCTS.length) { clearInterval(poll); renderWishlistItems(container); }
        }, 200);
        return;
    }
    const items = ids.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean);
    if (!items.length) {
        container.innerHTML = `<div class="wishlist-empty">
            <div class="wishlist-empty__icon">♡</div>
            <h2>Your Wishlist is Empty</h2>
            <p>Explore our collection and save looks you love.</p>
            <a href="/catalog/" class="button button--primary" style="margin-top:2rem;display:inline-flex;">Shop Collection</a>
        </div>`;
        return;
    }
    const grid = document.createElement('ul');
    grid.className = 'grid product-grid grid--4-col-desktop grid--2-col-tablet-down';
    grid.setAttribute('role', 'list');
    container.appendChild(grid);
    renderProducts(grid, items);
}

// ── CART DRAWER RENDERER ──────────────────────────────────────────────────────
function renderCartDrawer() {
    const itemsEl = document.getElementById('cartDrawerItems');
    const subtotalEl = document.getElementById('cartDrawerSubtotal');
    if (!itemsEl) return;

    const items = Cart.get();

    if (items.length === 0) {
        itemsEl.innerHTML = '<p class="cart-drawer__empty">Your cart is empty.</p>';
    } else {
        itemsEl.innerHTML = items.map((item, idx) => `
            <div class="cart-drawer__item">
                ${item.image ? `<img class="cart-drawer__item-img" src="${item.image}" alt="${item.name}" loading="lazy">` : '<div class="cart-drawer__item-img" style="background:#111;"></div>'}
                <div class="cart-drawer__item-info">
                    <div class="cart-drawer__item-name">${item.name}</div>
                    <div class="cart-drawer__item-meta">Size: ${item.size || '—'} &nbsp;·&nbsp; Qty: ${item.qty || 1}</div>
                    <div class="cart-drawer__item-price">Rs. ${(item.price * (item.qty || 1)).toFixed(0)}</div>
                    <button class="cart-drawer__item-remove" data-index="${idx}">Remove</button>
                </div>
            </div>
        `).join('');

        // Attach remove listeners
        itemsEl.querySelectorAll('.cart-drawer__item-remove').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-index'));
                Cart.remove(idx);
                updateCartBadge();
                renderCartDrawer();
            });
        });
    }

    if (subtotalEl) {
        subtotalEl.textContent = `Rs. ${Cart.totalRupees().toFixed(0)}`;
    }
}

// ── CART DRAWER TOGGLE ────────────────────────────────────────────────────────
function openCartDrawer() {
    const overlay = document.getElementById('cartOverlay');
    const drawer = document.getElementById('cartDrawer');
    renderCartDrawer();
    if (overlay) overlay.classList.add('is-open');
    if (drawer) drawer.classList.add('is-open');
    document.body.style.overflow = 'hidden';
}

function closeCartDrawer() {
    const overlay = document.getElementById('cartOverlay');
    const drawer = document.getElementById('cartDrawer');
    if (overlay) overlay.classList.remove('is-open');
    if (drawer) drawer.classList.remove('is-open');
    document.body.style.overflow = '';
}

// ── MOBILE MENU ───────────────────────────────────────────────────────────────
function initMobileMenu() {
    try {
        const btn = document.getElementById('mobileMenuBtn');
        const drawer = document.getElementById('menuDrawer');
        const overlay = document.getElementById('menuOverlay');
        if (!btn || !drawer) {
            console.warn('Mobile menu elements not found');
            return;
        }

        const hamburger = btn.querySelector('.icon-hamburger');
        const closeIcon = btn.querySelector('.icon-close');

        function openMenu() {
            drawer.classList.add('is-open');
            if (overlay) overlay.classList.add('is-open');
            if (hamburger) hamburger.classList.add('hidden');
            if (closeIcon) closeIcon.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
            drawer.style.left = '0';
        }

        function closeMenu() {
            drawer.classList.remove('is-open');
            if (overlay) overlay.classList.remove('is-open');
            if (hamburger) hamburger.classList.remove('hidden');
            if (closeIcon) closeIcon.classList.add('hidden');
            document.body.style.overflow = '';
            drawer.style.left = '-100%';
        }

        btn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (drawer.classList.contains('is-open')) closeMenu();
            else openMenu();
        };

        if (overlay) {
            overlay.onclick = closeMenu;
        }

        // Close on escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeMenu();
        });
    } catch (err) {
        console.error('Error initializing mobile menu:', err);
    }
}

// ── SEARCH MODAL ──────────────────────────────────────────────────────────────
function initSearch() {
    const searchBtn = document.getElementById('searchBtn');
    const modal = document.getElementById('searchModal');
    const closeBtn = document.getElementById('searchClose');
    const overlay = document.getElementById('searchOverlay');
    if (!searchBtn || !modal) return;

    searchBtn.addEventListener('click', () => modal.classList.add('is-open'));
    if (closeBtn) closeBtn.addEventListener('click', () => modal.classList.remove('is-open'));
    if (overlay) overlay.addEventListener('click', () => modal.classList.remove('is-open'));
}

// ── SCROLL HEADER ─────────────────────────────────────────────────────────────
function initHeaderScroll() {
    const wrapper = document.querySelector('.header-wrapper');
    if (!wrapper) return;
    window.addEventListener('scroll', () => {
        wrapper.style.boxShadow = window.scrollY > 50 ? '0 4px 20px rgba(0,0,0,0.5)' : '';
    }, { passive: true });
}

// ── SCROLL ANIMATIONS ─────────────────────────────────────────────────────────
function initScrollAnimations() {
    const els = document.querySelectorAll('.grid__item, .card-wrapper');
    if (!els.length || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08 });

    els.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(24px)';
        el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        observer.observe(el);
    });
}

// ── NEWSLETTER ────────────────────────────────────────────────────────────────
function initNewsletter() {
    const form = document.getElementById('newsletterForm');
    if (!form) return;
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        showToast('Thank you for subscribing!');
        form.reset();
    });
}

// ── PRODUCT PAGE ──────────────────────────────────────────────────────────────
function loadDynamicProduct() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    if (!id) return;

    const product = PRODUCTS.find(p => p.id === id);
    if (!product) {
        document.querySelector('.product__title').textContent = "Product Not Found";
        return;
    }

    // Update Meta Title
    document.title = `${product.name} — TEJASVIN`;

    // Update Hidden Data via Data attributes on Add To Cart
    const addToCartBtn = document.getElementById('addToCartBtn');
    const buyNowBtn = document.getElementById('buyNowBtn');
    
    if (addToCartBtn) {
        addToCartBtn.dataset.name = product.name;
        addToCartBtn.dataset.price = product.price;
        addToCartBtn.dataset.image = product.img1;
    }
    if (buyNowBtn) {
        buyNowBtn.dataset.name = product.name;
        buyNowBtn.dataset.price = product.price;
        buyNowBtn.dataset.image = product.img1;
    }

    // Update Visual UI Elements
    const titleEl = document.querySelector('.product__title');
    if (titleEl) titleEl.textContent = product.name;

    // Use unique IDs for bulletproof targeting
    const priceSaleEl = document.getElementById('productPriceSale');
    const priceRegEl = document.getElementById('productPriceRegular');
    const numPrice = parseFloat(product.price);
    const numOriginal = parseFloat(product.originalPrice);
    if (priceSaleEl) priceSaleEl.textContent = `Rs. ${isNaN(numPrice) ? '—' : numPrice.toFixed(0)}`;
    if (priceRegEl) priceRegEl.textContent = `Rs. ${isNaN(numOriginal) ? '—' : numOriginal.toFixed(0)}`;

    const mainImg = document.getElementById('mainProductImage');
    if (mainImg) {
        mainImg.src = product.img1 || (product.images && product.images.length > 0 ? product.images[0] : '');
        mainImg.alt = product.name;
    }

    const scroller = document.getElementById('thumbnailScroller');
    if (scroller && product.images && product.images.length > 0) {
        scroller.innerHTML = product.images.map((img, idx) => `
            <button class="thumbnail-btn ${idx === 0 ? 'active' : ''}" data-src="${img}" aria-label="View image ${idx + 1}">
                <img src="${img}" alt="${product.name} view ${idx + 1}" loading="lazy">
            </button>
        `).join('');
    }

    const breadcrumb = document.querySelector('.breadcrumbs li[aria-current="page"]');
    if (breadcrumb) breadcrumb.textContent = product.name;

    // Update Stock Status with badge
    const stockEl = document.getElementById('productStockStatus');
    if (stockEl) {
        const sb = getStockBadge(product.stock);
        if (sb.level === 'out') {
            stockEl.innerHTML = `<span class="stock-badge badge--sold-out">Sold Out</span>`;
        } else if (sb.level === 'critical') {
            stockEl.innerHTML = `<span class="stock-badge badge--low-stock"><span class="stock-badge__dot"></span>${sb.text}</span>`;
        } else if (sb.level === 'warning') {
            stockEl.innerHTML = `<span class="stock-badge badge--selling-fast">${sb.text}</span> <span style="color:var(--cream-70);font-weight:500;font-size:1.3rem;margin-left:0.6rem">${product.stock} in stock</span>`;
        } else {
            stockEl.innerHTML = `<span style="color:var(--accent-rgb)">In Stock</span> <span style="color:var(--cream-40);font-weight:500;font-size:1.3rem;margin-left:0.4rem">(${product.stock} available)</span>`;
        }
    }

    // Update Description
    const descEl = document.getElementById('productDescription');
    if (descEl) descEl.textContent = product.description;

    // Update Size Options
    const sizeContainer = document.getElementById('sizeOptionsContainer');
    if (sizeContainer && product.sizes) {
        const sizeList = product.sizes.split(',').map(s => s.trim());
        sizeContainer.innerHTML = sizeList.map(size => `
            <button class="size-btn" data-size="${size}">${size}</button>
        `).join('');
        initProductPage(); // Re-bind listeners for new buttons
    }
}

function initProductPage() {
    // Size buttons
    document.querySelectorAll('.size-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });

    // Quantity buttons
    const qtyInput = document.getElementById('quantity');
    if (qtyInput) {
        const minus = document.querySelector('.qty-btn.minus');
        const plus = document.querySelector('.qty-btn.plus');
        if (minus) minus.addEventListener('click', () => {
            const v = parseInt(qtyInput.value);
            if (v > 1) qtyInput.value = v - 1;
        });
        if (plus) plus.addEventListener('click', () => {
            qtyInput.value = parseInt(qtyInput.value) + 1;
        });
    }

    // Thumbnail gallery
    const mainImg = document.getElementById('mainProductImage');
    if (mainImg) {
        document.querySelectorAll('.thumbnail-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const src = btn.getAttribute('data-src');
                if (src) mainImg.src = src;
                document.querySelectorAll('.thumbnail-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }

    // Add to Cart
    const addToCartBtn = document.getElementById('addToCartBtn');
    if (addToCartBtn) {
        addToCartBtn.onclick = (e) => {
            e.preventDefault();
            const btn = e.currentTarget; // ALWAYS the button, never a child text node
            const activeSize = document.querySelector('.size-btn.selected');
            if (!activeSize) {
                showToast('Please select a size first.', 'error');
                return;
            }
            const name = btn.dataset.name || 'Product';
            const price = parseFloat(btn.dataset.price);
            const qty = parseInt(document.getElementById('quantity')?.value || 1);
            const size = activeSize.getAttribute('data-size') || activeSize.textContent.trim();
            const image = btn.dataset.image || '';

            if (!price || price <= 0) {
                showToast('Price not loaded yet — please wait a moment and try again.', 'error');
                return;
            }

            // User requested that only the "decided product" should be in the order summary.
            // We clear the cart first before adding the new product.
            Cart.clear();
            Cart.add({ name, price, qty, size, image });
            updateCartBadge();
            showToast(`"${name}" added to cart!`);
        };
    }

    // Buy Now
    const buyNowBtn = document.getElementById('buyNowBtn');
    if (buyNowBtn) {
        buyNowBtn.onclick = (e) => {
            e.preventDefault();
            const btn = e.currentTarget; // ALWAYS the button, never a child text node
            const activeSize = document.querySelector('.size-btn.selected');
            if (!activeSize) {
                showToast('Please select a size first.', 'error');
                return;
            }
            const name = btn.dataset.name || 'Product';
            const price = parseFloat(btn.dataset.price);
            const qty = parseInt(document.getElementById('quantity')?.value || 1);
            const size = activeSize.getAttribute('data-size') || activeSize.textContent.trim();
            const image = btn.dataset.image || '';

            if (!price || price <= 0) {
                showToast('Price not loaded yet — please wait a moment and try again.', 'error');
                return;
            }

            // User requested that only the "decided product" should be in the order summary.
            // We clear the cart first before adding the new product.
            Cart.clear(); 
            Cart.add({ name, price, qty, size, image });
            updateCartBadge();
            window.location.href = '/checkout/';
        };
    }
}

// ── STICKY ADD TO CART BAR ────────────────────────────────────────────────────
function initStickyAtcBar() {
    const bar = document.getElementById('stickyAtcBar');
    const titleEl = document.querySelector('.product__title');
    if (!bar || !titleEl) return;

    const nameEl = document.getElementById('stickyAtcName');
    const sizeEl = document.getElementById('stickyAtcSize');
    const priceEl = document.getElementById('stickyAtcPrice');
    const btnEl = document.getElementById('stickyAtcBtn');

    // ── Populate bar with product data ──
    function updateBarData() {
        const urlParams = new URLSearchParams(window.location.search);
        const id = urlParams.get('id');
        const product = PRODUCTS.find(p => p.id === id);
        if (!product) return;

        if (nameEl) nameEl.textContent = product.name;
        if (priceEl) priceEl.textContent = `Rs. ${parseFloat(product.price).toFixed(0)}`;
    }

    // ── Sync size from main selector ──
    function syncSelectedSize() {
        const selectedBtn = document.querySelector('.size-btn.selected');
        if (sizeEl) {
            if (selectedBtn) {
                const size = selectedBtn.getAttribute('data-size') || selectedBtn.textContent.trim();
                sizeEl.textContent = size;
                sizeEl.classList.remove('no-size');
            } else {
                sizeEl.textContent = '—';
                sizeEl.classList.add('no-size');
            }
        }
    }

    // Listen for size button clicks on the main page (use event delegation)
    const sizeContainer = document.getElementById('sizeOptionsContainer');
    if (sizeContainer) {
        sizeContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.size-btn');
            if (btn) {
                // Small delay so the .selected class is applied first
                requestAnimationFrame(syncSelectedSize);
            }
        });
    }

    // ── Scroll handler: show/hide bar ──
    let isBarVisible = false;
    let ticking = false;

    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            const titleRect = titleEl.getBoundingClientRect();
            // Show the bar when the title scrolls out of view (above the viewport)
            const shouldShow = titleRect.bottom < 0;

            if (shouldShow !== isBarVisible) {
                isBarVisible = shouldShow;
                if (shouldShow) {
                    bar.classList.add('is-visible');
                    bar.setAttribute('aria-hidden', 'false');
                } else {
                    bar.classList.remove('is-visible');
                    bar.setAttribute('aria-hidden', 'true');
                }
            }
            ticking = false;
        });
    }

    window.addEventListener('scroll', onScroll, { passive: true });

    // ── Add to Cart click handler ──
    if (btnEl) {
        btnEl.addEventListener('click', () => {
            const activeSize = document.querySelector('.size-btn.selected');
            if (!activeSize) {
                showToast('Please select a size first.', 'error');
                // Scroll back up to size selector
                const sizeSection = document.querySelector('.product-form__input');
                if (sizeSection) {
                    sizeSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
                return;
            }

            const addToCartBtn = document.getElementById('addToCartBtn');
            if (!addToCartBtn) return;

            const name = addToCartBtn.dataset.name || 'Product';
            const price = parseFloat(addToCartBtn.dataset.price);
            const qty = parseInt(document.getElementById('quantity')?.value || 1);
            const size = activeSize.getAttribute('data-size') || activeSize.textContent.trim();
            const image = addToCartBtn.dataset.image || '';

            if (!price || price <= 0) {
                showToast('Price not loaded yet — please wait a moment.', 'error');
                return;
            }

            Cart.clear();
            Cart.add({ name, price, qty, size, image });
            updateCartBadge();
            showToast(`"${name}" added to cart!`);
        });
    }

    // ── Initial data population ──
    // Wait for PRODUCTS to be populated (they load async from Firebase)
    const waitForProducts = setInterval(() => {
        if (PRODUCTS.length > 0) {
            clearInterval(waitForProducts);
            updateBarData();
            syncSelectedSize();
        }
    }, 200);
}

// ── CHECKOUT PAGE ─────────────────────────────────────────────────────────────
function initCheckoutPage() {
    if (!document.body.classList.contains('checkout-page')) return;

    const payBtn = document.getElementById('payNowBtn');
    if (!payBtn) return;

    // The cart items are rendered by the inline script in checkout/index.html.
    // This function ONLY wires up the Razorpay payment flow.
    payBtn.addEventListener('click', async (e) => {
        e.preventDefault();

        // Validate required fields
        const required = document.querySelectorAll('#checkoutForm [required]');
        let valid = true;
        required.forEach(field => {
            const errorEl = field.parentElement.querySelector('.form-error-text');
            if (!field.value.trim()) {
                field.classList.add('error');
                if (errorEl) errorEl.style.display = 'block';
                valid = false;
            } else {
                field.classList.remove('error');
                if (errorEl) errorEl.style.display = 'none';
            }
        });

        if (!valid) {
            showToast('Please fill out all required fields.', 'error');
            return;
        }

        if (Cart.count() === 0) {
            showToast('Your cart is empty.', 'error');
            return;
        }

        // Read amount fresh from cart at payment time
        const totalRupees = Cart.totalRupees();
        const totalPaise = Math.round(totalRupees * 100);

        payBtn.disabled = true;
        payBtn.textContent = 'Processing…';

        const name = document.getElementById('checkoutName')?.value || '';
        const email = document.getElementById('checkoutEmail')?.value || '';
        const phone = document.getElementById('checkoutPhone')?.value || '';
        const address = document.getElementById('checkoutAddress')?.value || '';
        const city = document.getElementById('checkoutCity')?.value || '';
        const pincode = document.getElementById('checkoutPincode')?.value || '';
        const state = document.getElementById('checkoutState')?.value || '';

        try {
            await openRazorpay({
                amount: totalPaise,
                description: 'TEJASVIN Order',
                prefill: { name, email, contact: phone },
                onSuccess: async (response) => {
                    const orderPayload = {
                        customer: name,
                        email,
                        phone,
                        address: `${address}, ${city}, ${state} - ${pincode}`,
                        items: Cart.get().map(item => ({
                            name: item.name,
                            size: item.size,
                            qty: item.qty || 1,
                            price: item.price,
                            image: item.image || ''
                        })),
                        total: totalRupees,
                        paymentId: response.razorpay_payment_id || ''
                    };
                    try {
                        const res = await fetch(`${ADMIN_BACKEND}/api/orders`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(orderPayload)
                        });
                        const result = await res.json();
                        const orderId = result.order_id || '';
                        // Mirror to Firebase RTDB for real-time admin notification
                        try {
                            const rtdb = (typeof firebase !== 'undefined' && firebase.apps.length) ? firebase.database() : null;
                            if (rtdb) {
                                const fbOrderId = orderId || 'order_' + Date.now();
                                await rtdb.ref(`orders/${fbOrderId}`).set({
                                    ...orderPayload,
                                    id: fbOrderId,
                                    status: 'Processing',
                                    date: new Date().toISOString(),
                                    ts: firebase.database.ServerValue.TIMESTAMP
                                });
                            }
                        } catch (_) {}
                        Cart.clear();
                        updateCartBadge();
                        window.location.href = `/?payment=success&order=${orderId}`;
                    } catch (err) {
                        console.warn('Could not save order to backend:', err);
                        Cart.clear();
                        updateCartBadge();
                        window.location.href = '/?payment=success';
                    }
                },
                onDismiss: () => {
                    payBtn.disabled = false;
                    payBtn.textContent = `Pay Rs. ${Cart.totalRupees().toFixed(0)} →`;
                }
            });
        } catch (err) {
            showToast('Payment failed. Please try again.', 'error');
            payBtn.disabled = false;
            payBtn.textContent = `Pay Rs. ${Cart.totalRupees().toFixed(0)} →`;
        }
    });
}

// ── CATALOG PAGE ──────────────────────────────────────────────────────────────
function initCatalogPage() {
    const sortSelect = document.getElementById('sortSelect');
    if (!sortSelect) return;

    sortSelect.addEventListener('change', () => {
        const grid = document.getElementById('catalogGrid');
        if (!grid) return;
        const items = Array.from(grid.querySelectorAll('.grid__item'));
        const sort = sortSelect.value;

        items.sort((a, b) => {
            const priceA = parseFloat(a.getAttribute('data-price') || 0);
            const priceB = parseFloat(b.getAttribute('data-price') || 0);
            if (sort === 'price-asc') return priceA - priceB;
            if (sort === 'price-desc') return priceB - priceA;
            return 0;
        });

        items.forEach(item => grid.appendChild(item));
    });
}

// ── PAYMENT SUCCESS CHECK ─────────────────────────────────────────────────────
function checkPaymentSuccess() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') === 'success') {
        const orderId = params.get('order');
        const msg = orderId
            ? `🎉 Payment successful! Order ${orderId} placed. Track at /orders/?id=${orderId}`
            : '🎉 Payment successful! Your order has been placed.';
        showToast(msg, 'success', 6000);
        // Strip param from URL
        const clean = window.location.pathname;
        window.history.replaceState({}, '', clean);
    }
}

// ── USER ACTIVITY TRACKING (non-PII) ─────────────────────────────────────────
function trackActivity(event, data = {}) {
    try {
        const payload = {
            event,
            page: window.location.pathname,
            timestamp: new Date().toISOString(),
            ...data
        };
        fetch(`${ADMIN_BACKEND}/api/activity`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }).catch(() => {}); // silently fail
    } catch (_) {}
}

// ── MAIN INITIALIZATION ──────────────────────────────────────────────────────
function initTejasvin() {
    try {
        // 1. Critical UI first
        initMobileMenu();
        initSearch();
        initHeaderScroll();
        
        // 2. Data & Logic
        // Ensure Firebase DB is available
        if (typeof firebase !== 'undefined' && !window.db) {
            window.db = firebase.database();
        }
        initScrollAnimations();
        initNewsletter();
        updateCartBadge();
        updateWishlistBadge();

        // Real-time stock badge listener
        try { initRealtimeStockListener(); } catch(e) { console.error("Stock listener error:", e); }

        // Inject AI button into navbar on every page
        try { initNavbarAiButton(); } catch(e) { console.error("AI button injection error:", e); }

        // Cart drawer
        const cartBtn = document.getElementById('cartBtn');
        const cartClose = document.getElementById('cartCloseBtn');
        const cartOverlay = document.getElementById('cartOverlay');

        if (cartBtn) cartBtn.addEventListener('click', (e) => { e.preventDefault(); openCartDrawer(); });
        if (cartClose) cartClose.addEventListener('click', closeCartDrawer);
        if (cartOverlay) cartOverlay.addEventListener('click', closeCartDrawer);

        // Page-specific
        if (document.getElementById('addToCartBtn') || document.getElementById('buyNowBtn')) {
            initProductPage();
        }
        if (document.getElementById('stickyAtcBar')) {
            initStickyAtcBar();
        }

        // Track product view + init AI (check element existence, not pathname)
        if (document.getElementById('aiChatBtn')) {
            const urlParams = new URLSearchParams(window.location.search);
            const pid = urlParams.get('id');
            if (pid) ViewHistory.track(pid);
            // Wait until product details are loaded into DOM, then init
            const tryInitAI = (tries = 0) => {
                if (document.getElementById('aiChatMessages')) {
                    initTejasvinAI();
                } else if (tries < 15) {
                    setTimeout(() => tryInitAI(tries + 1), 200);
                }
            };
            tryInitAI();
        }

        // Wishlist page
        if (document.getElementById('wishlistGrid')) {
            initWishlistPage();
        }

        initCheckoutPage();
        initCatalogPage();
        checkPaymentSuccess();

        // Recently Viewed Products (catalog + product pages)
        initRecentlyViewed();

        // AI Maximize button
        initAiMaximize();

        // Track page view
        trackActivity('page_view');

        // Exit Intent Popup (all pages except checkout/admin)
        initExitIntentPopup();
    } catch(e) {
        console.error("Critical Init Error:", e);
    }
}

// Global robust initialization
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTejasvin);
} else {
    initTejasvin();
}

// ── IMAGE GALLERY (global for inline onclick) ─────────────────────────────────
function updateMainImage(src) {
    const mainImg = document.getElementById('mainProductImage');
    if (mainImg) mainImg.src = src;
    document.querySelectorAll('.thumbnail-btn').forEach(b => b.classList.remove('active'));
    event.currentTarget?.classList?.add('active');
}

// ── RECENTLY VIEWED PRODUCTS ──────────────────────────────────────────────────
const RecentlyViewed = {
    _key: 'tejasvin_recently_viewed',
    get() {
        try { return JSON.parse(localStorage.getItem(this._key) || '[]'); }
        catch(e) { return []; }
    },
    add(id) {
        let list = this.get().filter(x => x !== id); // Remove if already exists
        list.unshift(id); // Add to front
        list = list.slice(0, 8); // Keep max 8
        localStorage.setItem(this._key, JSON.stringify(list));
    },
    getLast(count = 4, excludeId = null) {
        return this.get().filter(id => id !== excludeId).slice(0, count);
    }
};

function initRecentlyViewed() {
    // Track current product view
    const urlParams = new URLSearchParams(window.location.search);
    const currentId = urlParams.get('id');
    if (currentId && window.location.pathname.includes('product.html')) {
        RecentlyViewed.add(currentId);
    }

    // Wait for PRODUCTS to be loaded
    const tryRender = setInterval(() => {
        if (PRODUCTS.length > 0) {
            clearInterval(tryRender);
            renderRecentlyViewed(currentId);
        }
    }, 300);
}

function renderRecentlyViewed(excludeId) {
    const ids = RecentlyViewed.getLast(4, excludeId);
    if (ids.length === 0) return;

    const products = ids.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean);
    if (products.length === 0) return;

    // Find injection point — the footer on catalog/product pages
    const footer = document.querySelector('footer.footer');
    if (!footer) return;

    // Build the section HTML
    const section = document.createElement('section');
    section.className = 'recently-viewed color-scheme-3 gradient';
    section.innerHTML = `
        <div class="page-width">
            <div class="recently-viewed__header">
                <h2 class="recently-viewed__title">
                    <span class="recently-viewed__title-icon">◷</span>
                    Recently Viewed
                </h2>
            </div>
            <div class="recently-viewed__scroll" id="recentlyViewedScroll">
                ${products.map(p => `
                    <div class="rv-card" data-product-id="${p.id}">
                        <a href="${p.href}" class="rv-card__img-wrap">
                            <img class="rv-card__img" src="${p.img1}" alt="${p.name}" loading="lazy" onerror="this.style.display='none'">
                        </a>
                        <div class="rv-card__body">
                            <a href="${p.href}" class="rv-card__name">${p.name}</a>
                            <span class="rv-card__price">Rs. ${parseFloat(p.price).toFixed(0)}</span>
                            <button class="rv-card__quick-add" data-id="${p.id}" data-name="${p.name}" data-price="${p.price}" data-image="${p.img1}" type="button">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                                Quick Add
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    // Insert before footer
    footer.parentNode.insertBefore(section, footer);

    // Bind quick-add buttons
    section.querySelectorAll('.rv-card__quick-add').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const name = btn.dataset.name;
            const price = parseFloat(btn.dataset.price);
            const image = btn.dataset.image || '';
            if (!price || price <= 0) return;

            Cart.clear();
            Cart.add({ name, price, qty: 1, size: 'M', image }); // Default size M for quick-add
            updateCartBadge();
            showToast(`"${name}" added to cart (Size M)!`);
        });
    });
}

// ── AI CHAT MAXIMIZE / FULL PAGE ──────────────────────────────────────────────
function initAiMaximize() {
    const panel = document.getElementById('aiChatPanel');
    const header = panel?.querySelector('.ai-panel__header');
    const closeBtn = document.getElementById('aiChatClose');
    if (!panel || !header || !closeBtn) return;

    // Wrap close button in a container with maximize button
    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'ai-panel__header-actions';

    // Create maximize button
    const maxBtn = document.createElement('button');
    maxBtn.className = 'ai-panel__maximize';
    maxBtn.setAttribute('aria-label', 'Open full AI chat');
    maxBtn.setAttribute('title', 'Open full Tejasvin AI');
    maxBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`;

    // Move close button into actions container
    actionsWrap.appendChild(maxBtn);
    actionsWrap.appendChild(closeBtn);
    header.appendChild(actionsWrap);

    // On maximize click — save context and navigate to full AI page
    maxBtn.addEventListener('click', () => {
        // Save current chat messages to sessionStorage for the full page to pick up
        const messages = document.getElementById('aiChatMessages');
        if (messages) {
            const chatData = [];
            messages.querySelectorAll('.ai-msg').forEach(msg => {
                const role = msg.classList.contains('ai-msg--user') ? 'user' : 'ai';
                chatData.push({ role, text: msg.textContent || '' });
            });
            sessionStorage.setItem('tejasvin_ai_chat_context', JSON.stringify(chatData));
        }

        // Save current product context
        const urlParams = new URLSearchParams(window.location.search);
        const pid = urlParams.get('id');
        if (pid) {
            sessionStorage.setItem('tejasvin_ai_product_id', pid);
        }

        // Save return URL
        sessionStorage.setItem('tejasvin_ai_return_url', window.location.href);

        // Navigate to full AI page
        window.location.href = '/v3/tejasvinAI/';
    });
}

// ── NAVBAR AI BUTTON (injected on every page) ─────────────────────────────────
function initNavbarAiButton() {
    // 1. Don't show if we are ALREADY on the AI page
    if (window.location.pathname.includes('/v3/tejasvinAI/')) return;

    const inject = () => {
        try {
            const headerIcons = document.querySelector('.header__icons');
            if (!headerIcons) return false;
            
            // Don't add if already exists
            if (headerIcons.querySelector('.header__icon--ai')) return true;

            const aiLink = document.createElement('a');
            aiLink.href = '/v3/tejasvinAI/';
            aiLink.className = 'header__icon header__icon--ai link';
            aiLink.setAttribute('aria-label', 'Tejasvin AI');
            aiLink.setAttribute('title', 'Chat with Tejasvin AI');
            aiLink.innerHTML = '<span class="ai-nav-sparkle">✦</span>';

            const cartIcon = headerIcons.querySelector('.header__icon--cart');
            if (cartIcon) {
                headerIcons.insertBefore(aiLink, cartIcon);
            } else {
                headerIcons.appendChild(aiLink);
            }

            // Also inject into mobile drawer menu
            const mobileMenu = document.querySelector('.menu-drawer__menu');
            if (mobileMenu && !mobileMenu.querySelector('.menu-drawer__ai-link')) {
                const aiMenuItem = document.createElement('li');
                aiMenuItem.innerHTML = `<a href="/v3/tejasvinAI/" class="menu-drawer__menu-item list-menu__item link menu-drawer__ai-link" style="color:var(--accent-rgb);">✦ Tejasvin AI</a>`;
                mobileMenu.appendChild(aiMenuItem);
            }
            return true;
        } catch(e) {
            console.error("AI Button Injection Failed:", e);
            return false;
        }
    };

    // Try immediate
    if (inject()) return;

    // Use MutationObserver for robustness (handles dynamic headers/mounts)
    const observer = new MutationObserver((mutations, obs) => {
        if (inject()) {
            obs.disconnect();
        }
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    // Final fallback
    setTimeout(inject, 2000);
}

// ── EXIT INTENT POPUP ─────────────────────────────────────────────────────────
function initExitIntentPopup() {
    // Only show once per session
    if (sessionStorage.getItem('tejasvin_exit_shown')) return;
    // Don't show on checkout or admin pages
    if (window.location.pathname.includes('checkout') || window.location.pathname.includes('admin')) return;

    // Inject the popup HTML
    const popupHTML = `
    <div class="exit-popup-overlay" id="exitPopupOverlay">
        <div class="exit-popup">
            <button class="exit-popup__close" id="exitPopupClose" aria-label="Close popup">✕</button>
            <span class="exit-popup__emoji">👀</span>
            <h2 class="exit-popup__heading">Wait! Don't leave<br>empty-handed</h2>
            <p class="exit-popup__subtext">Here's an exclusive 10% off on your first order. Use the code below at checkout — it's our gift to you.</p>
            <div class="exit-popup__code-wrap">
                <span class="exit-popup__code" id="exitDiscountCode">LEGACY10</span>
                <button class="exit-popup__code-copy" id="exitCopyBtn" type="button">Copy</button>
            </div>
            <hr class="exit-popup__divider">
            <form class="exit-popup__form" id="exitPopupForm">
                <input type="email" class="exit-popup__input" id="exitEmailInput" placeholder="Enter your email" required autocomplete="email">
                <button type="submit" class="exit-popup__submit" id="exitSubmitBtn">Claim Discount</button>
            </form>
            <div class="exit-popup__success" id="exitPopupSuccess">
                <span class="exit-popup__success-icon">🎉</span>
                <p class="exit-popup__success-text">Discount code sent to your inbox!</p>
                <p class="exit-popup__success-sub">Use LEGACY10 at checkout for 10% off</p>
            </div>
            <p class="exit-popup__fine">No spam, ever. Unsubscribe anytime.</p>
        </div>
    </div>`;

    document.body.insertAdjacentHTML('beforeend', popupHTML);

    const overlay = document.getElementById('exitPopupOverlay');
    const closeBtn = document.getElementById('exitPopupClose');
    const form = document.getElementById('exitPopupForm');
    const emailInput = document.getElementById('exitEmailInput');
    const submitBtn = document.getElementById('exitSubmitBtn');
    const successEl = document.getElementById('exitPopupSuccess');
    const copyBtn = document.getElementById('exitCopyBtn');

    if (!overlay) return;

    // ── Show / Hide ──
    function showPopup() {
        if (sessionStorage.getItem('tejasvin_exit_shown')) return;
        sessionStorage.setItem('tejasvin_exit_shown', '1');
        overlay.classList.add('is-visible');
        document.body.style.overflow = 'hidden';
        emailInput?.focus();
    }

    function hidePopup() {
        overlay.classList.remove('is-visible');
        document.body.style.overflow = '';
    }

    // Close handlers
    closeBtn?.addEventListener('click', hidePopup);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) hidePopup();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && overlay.classList.contains('is-visible')) hidePopup();
    });

    // ── Copy discount code ──
    copyBtn?.addEventListener('click', () => {
        const code = document.getElementById('exitDiscountCode')?.textContent || 'LEGACY10';
        navigator.clipboard.writeText(code).then(() => {
            copyBtn.textContent = 'Copied!';
            copyBtn.classList.add('copied');
            setTimeout(() => {
                copyBtn.textContent = 'Copy';
                copyBtn.classList.remove('copied');
            }, 2000);
        }).catch(() => {
            // Fallback for older browsers
            const ta = document.createElement('textarea');
            ta.value = code;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            copyBtn.textContent = 'Copied!';
            copyBtn.classList.add('copied');
            setTimeout(() => {
                copyBtn.textContent = 'Copy';
                copyBtn.classList.remove('copied');
            }, 2000);
        });
    });

    // ── Email submission ──
    form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = emailInput?.value?.trim();
        if (!email) return;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving...';

        try {
            // Save to Firebase RTDB under /exit_leads/
            if (typeof db !== 'undefined') {
                await db.ref('exit_leads').push({
                    email: email,
                    discount_code: 'LEGACY10',
                    page: window.location.pathname,
                    timestamp: new Date().toISOString(),
                    user_agent: navigator.userAgent.substring(0, 150)
                });
            }
        } catch (err) {
            console.warn('Could not save exit lead:', err);
        }

        // Show success state
        form.style.display = 'none';
        successEl?.classList.add('is-shown');

        // Auto-close after 4 seconds
        setTimeout(hidePopup, 4000);
    });

    // ── Trigger: Desktop — exit intent (mouse leaves viewport at top) ──
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
                     || window.innerWidth <= 768;

    if (!isMobile) {
        let armed = false;
        // Wait 5 seconds before arming (don't trigger on accidental early movement)
        setTimeout(() => { armed = true; }, 5000);

        document.addEventListener('mouseleave', (e) => {
            if (!armed) return;
            // Only trigger when mouse exits through the top of the page
            if (e.clientY <= 0) {
                showPopup();
            }
        });
    } else {
        // ── Trigger: Mobile — 30 seconds of inactivity ──
        let inactivityTimer = null;
        const INACTIVITY_MS = 30000; // 30 seconds

        function resetInactivityTimer() {
            clearTimeout(inactivityTimer);
            inactivityTimer = setTimeout(() => {
                showPopup();
            }, INACTIVITY_MS);
        }

        // Start tracking after a small delay
        setTimeout(() => {
            // Reset on any interaction
            ['touchstart', 'scroll', 'click'].forEach(evt => {
                document.addEventListener(evt, resetInactivityTimer, { passive: true });
            });
            resetInactivityTimer();
        }, 5000);
    }
}
