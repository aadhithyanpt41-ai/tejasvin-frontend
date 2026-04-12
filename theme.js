// ═══════════════════════════════════════════════════════════════════
// TEJASVIN THEME ENGINE — Global color theme system
// Loads BEFORE everything else to prevent flash of wrong theme
// ═══════════════════════════════════════════════════════════════════

(function() {
    'use strict';

    const THEME_KEY = 'tejasvin_theme';
    const MODE_KEY  = 'tejasvin_theme_mode';

    // ═══ THEME PRESETS ═══
    const THEMES = {
        gold: {
            name: 'Royal Gold',
            accent: '201,162,77',
            accentHex: '#c9a24d',
            gradient: 'linear-gradient(135deg, #c9a24d 0%, #b58a34 100%)',
            preview: ['#c9a24d', '#b58a34']
        },
        emerald: {
            name: 'Emerald Night',
            accent: '76,175,125',
            accentHex: '#4caf7d',
            gradient: 'linear-gradient(135deg, #4caf7d 0%, #2d8a5e 100%)',
            preview: ['#4caf7d', '#2d8a5e']
        },
        sapphire: {
            name: 'Sapphire Blue',
            accent: '91,156,214',
            accentHex: '#5b9cd6',
            gradient: 'linear-gradient(135deg, #5b9cd6 0%, #3a7abf 100%)',
            preview: ['#5b9cd6', '#3a7abf']
        },
        rose: {
            name: 'Rose Quartz',
            accent: '219,112,147',
            accentHex: '#db7093',
            gradient: 'linear-gradient(135deg, #db7093 0%, #c44d76 100%)',
            preview: ['#db7093', '#c44d76']
        },
        violet: {
            name: 'Royal Violet',
            accent: '155,100,210',
            accentHex: '#9b64d2',
            gradient: 'linear-gradient(135deg, #9b64d2 0%, #7c3aed 100%)',
            preview: ['#9b64d2', '#7c3aed']
        },
        crimson: {
            name: 'Crimson Fire',
            accent: '220,80,70',
            accentHex: '#dc5046',
            gradient: 'linear-gradient(135deg, #dc5046 0%, #b33830 100%)',
            preview: ['#dc5046', '#b33830']
        },
        teal: {
            name: 'Ocean Teal',
            accent: '56,178,172',
            accentHex: '#38b2ac',
            gradient: 'linear-gradient(135deg, #38b2ac 0%, #2c8f8a 100%)',
            preview: ['#38b2ac', '#2c8f8a']
        },
        amber: {
            name: 'Sunset Amber',
            accent: '245,158,11',
            accentHex: '#f59e0b',
            gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            preview: ['#f59e0b', '#d97706']
        }
    };

    // ═══ APPLY THEME ═══
    function applyTheme(themeId) {
        const theme = THEMES[themeId];
        if (!theme) return;

        const root = document.documentElement;
        root.style.setProperty('--accent-rgb', `rgb(${theme.accent})`);
        root.style.setProperty('--accent-hex', theme.accentHex);
        root.style.setProperty('--accent-r', theme.accent.split(',')[0]);
        root.style.setProperty('--accent-g', theme.accent.split(',')[1]);
        root.style.setProperty('--accent-b', theme.accent.split(',')[2]);

        // Update color references used throughout the site
        const r = theme.accent.split(',').map(Number);
        root.style.setProperty('--accent-gradient', theme.gradient);

        // Recolor key elements dynamically
        const styleId = 'tej-theme-override';
        let styleEl = document.getElementById(styleId);
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = styleId;
            document.head.appendChild(styleEl);
        }

        styleEl.textContent = `
            :root {
                --accent-rgb: rgb(${theme.accent}) !important;
            }
            /* Header gold overrides */
            .header__icon:hover { background: rgba(${theme.accent},0.1) !important; }
            .header__icon:focus-visible { outline-color: rgba(${theme.accent},0.6) !important; }
            
            /* Buttons & accents */
            .button, .profile-btn, #aiChatSend, .cart-drawer__checkout {
                background: ${theme.gradient} !important;
            }
            .price-item--sale, .rv-card__price, .wishlist-page-hero .wishlist-count { 
                color: rgb(${theme.accent}) !important; 
            }
            
            /* AI Chat */
            #aiChatBtn {
                background: ${theme.gradient} !important;
                box-shadow: 0 4px 24px rgba(${theme.accent},0.45), 0 0 0 0 rgba(${theme.accent},0.3) !important;
            }
            .ai-panel__badge, .ai-panel__title span:first-child {
                color: rgb(${theme.accent}) !important;
            }
            .ai-msg--ai {
                background: rgba(${theme.accent},0.1) !important;
                border-color: rgba(${theme.accent},0.18) !important;
            }
            #aiChatInput:focus {
                border-color: rgba(${theme.accent},0.5) !important;
                box-shadow: 0 0 0 2px rgba(${theme.accent},0.12) !important;
            }
            
            /* Nav AI sparkle */
            .header__icon--ai { color: rgb(${theme.accent}) !important; }
            .header__icon--ai::after { color: rgb(${theme.accent}) !important; }
            
            /* Sticky bar */
            .sticky-add-bar__btn { background: ${theme.gradient} !important; }
            
            /* Stock badge pulse */
            .stock-badge--critical .stock-pulse-dot { background: rgb(${theme.accent}) !important; }
            
            /* Cart badge */
            .cart-count-badge { background: rgb(${theme.accent}) !important; }
            
            /* Footer gold line */
            .footer::before { background: linear-gradient(90deg, transparent, rgb(${theme.accent}), transparent) !important; }
            
            /* Quick add buttons */
            .rv-card__quick-add:hover { background: rgb(${theme.accent}) !important; border-color: rgb(${theme.accent}) !important; }
            .rv-card__quick-add { color: rgb(${theme.accent}) !important; border-color: rgba(${theme.accent},0.25) !important; }
            
            /* Exit popup */
            .exit-popup__submit { background: ${theme.gradient} !important; }
        `;

        localStorage.setItem(THEME_KEY, themeId);
    }

    // ═══ APPLY MODE (dark / light) ═══
    function applyMode(mode) {
        const root = document.documentElement;
        const styleId = 'tej-mode-override';
        let styleEl = document.getElementById(styleId);
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = styleId;
            document.head.appendChild(styleEl);
        }

        if (mode === 'light') {
            styleEl.textContent = `
                :root {
                    --bg-page: #FAF9F6;
                    --bg-surface: #FFFFFF;
                    --text-main: #121212;
                    --text-muted: #555555;
                    --border-base: rgba(0,0,0,0.08);
                }
                body, .gradient, #MainContent {
                    background: var(--bg-page) !important;
                    color: var(--text-main) !important;
                }
                .header-wrapper, .color-scheme-3 {
                    background: rgba(250,249,246,0.92) !important;
                    backdrop-filter: blur(20px) saturate(180%) !important;
                    -webkit-backdrop-filter: blur(20px) saturate(180%) !important;
                    border-bottom: 1px solid var(--border-base) !important;
                }
                .header__icon, .header__menu-item span, .list-menu__item {
                    color: var(--text-main) !important;
                }
                .header__active-menu-item { border-bottom-color: var(--text-main) !important; }
                
                .footer { 
                    background: #111111 !important; 
                    color: #FFFFFF !important;
                }
                .footer h1, .footer h2, .footer h3, .footer p, .footer a { color: #FFFFFF !important; }

                /* Cards & Containers */
                .card-wrapper, .product__info-container, .order-card,
                .profile-card, .settings-card, .user-topbar, .form-input, .cart-drawer {
                    background: var(--bg-surface) !important;
                    border: 1px solid var(--border-base) !important;
                    box-shadow: 0 10px 40px rgba(0,0,0,0.04) !important;
                    color: var(--text-main) !important;
                }
                .form-input { background: #fbfbfb !important; }
                .form-label { color: var(--text-muted) !important; }
                
                /* Typography */
                h1, h2, h3, h4, h5, h6, .full-unstyled-link, .card__heading a,
                .header__heading-link, .product__title, .user-topbar__email,
                .order-id-value, .cart-drawer__title, .collection-page-title,
                .banner__heading, .recently-viewed__title, .footer-block__heading,
                .tai-welcome__heading, .tai-msg-role, .tai-sidebar__brand-name { 
                    color: var(--text-main) !important; 
                }
                .card__information, p, .product__description, .banner__text,
                .user-topbar__label, .footer-block__details-content, .newsletter-form__label,
                .rte p, .rte ul, .rte li, .list-menu__item--link, .trust-item__text,
                .price-item--regular, .product-count, .tai-msg-text, .tai-welcome__sub,
                .tai-sidebar__link, .tai-history-item__text, .tai-input-disclaimer { 
                    color: var(--text-muted) !important; 
                }
                
                /* Specific links & buttons */
                .link--text, .section-link, .footer__copyright a { color: var(--text-main) !important; }
                .list-social__link { color: var(--text-muted) !important; }
                
                /* Overlays & Drawers */
                .menu-drawer { background: var(--bg-page) !important; }
                .menu-drawer__menu-item { color: var(--text-main) !important; }
                .menu-drawer-overlay, .cart-overlay, .modal-overlay { background: rgba(0,0,0,0.3) !important; }
                
                /* AI Interface */
                #aiChatPanel, .tai-main, .tai-messages { background: var(--bg-page) !important; }
                .ai-msg--user { 
                    background: #f0f0f0 !important; 
                    border-color: rgba(0,0,0,0.05) !important; 
                    color: var(--text-main) !important; 
                }
                .tai-msg-row:nth-child(even) { background: rgba(0,0,0,0.015) !important; }
                .ai-msg--ai, .tai-welcome__sub, .tai-input-disclaimer { color: var(--text-main) !important; }
                #aiChatInput, .tai-input { 
                    background: #fbfbfb !important; 
                    color: var(--text-main) !important;
                    border-color: var(--border-base) !important;
                }
                .tai-sidebar { background: #fdfcfb !important; border-right: 1px solid var(--border-base) !important; }
                .tai-sidebar__brand-name, .tai-sidebar__history-label, .tai-sidebar__link { color: var(--text-main) !important; }
                
                /* Modals */
                .search-modal__content { background: var(--bg-page) !important; }
                .search__input { color: var(--text-main) !important; background: var(--bg-surface) !important; }
                .field__label { color: var(--text-muted) !important; }
                
                /* Product Grid */
                .rv-card { background: var(--bg-surface) !important; box-shadow: 0 4px 12px rgba(0,0,0,0.03) !important; }
                .rv-card__name { color: var(--text-main) !important; }
            `;
            document.body.classList.add('tej-light-mode');
            document.body.classList.remove('tej-dark-mode');
        } else {
            styleEl.textContent = '';
            document.body.classList.remove('tej-light-mode');
            document.body.classList.add('tej-dark-mode');
        }

        localStorage.setItem(MODE_KEY, mode);
    }

    // ═══ INIT ON PAGE LOAD ═══
    const savedTheme = localStorage.getItem(THEME_KEY);
    const savedMode  = localStorage.getItem(MODE_KEY);

    // Apply theme immediately (before paint)
    if (savedTheme && THEMES[savedTheme]) {
        applyTheme(savedTheme);
    }
    if (savedMode === 'light') {
        // Apply on DOMContentLoaded to ensure body exists
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => applyMode('light'));
        } else {
            applyMode('light');
        }
    }

    // Expose globally for settings page
    window.TejTheme = {
        THEMES,
        apply: applyTheme,
        applyMode,
        getCurrent: () => localStorage.getItem(THEME_KEY) || 'gold',
        getMode: () => localStorage.getItem(MODE_KEY) || 'dark'
    };
})();
