// --- GA4 Event Tracking Module ---
const Analytics = {
    // Send event to GA4
    track: function(eventName, params = {}) {
        if (typeof gtag === 'function') {
            gtag('event', eventName, {
                ...params,
                page_path: window.location.pathname,
                page_title: document.title
            });
            if (window.DEBUG) console.log('[GA4]', eventName, params);
        }
    },

    // Track CTA button clicks
    trackCTA: function(ctaName, destination) {
        this.track('cta_click', {
            cta_name: ctaName,
            destination: destination,
            event_category: 'engagement'
        });
    },

    // Track external link clicks
    trackExternalLink: function(url, linkText) {
        this.track('external_link_click', {
            link_url: url,
            link_text: linkText,
            event_category: 'outbound'
        });
    },

    // Track FAQ interactions
    trackFAQ: function(question, action) {
        this.track('faq_interaction', {
            question: question.substring(0, 100),
            action: action, // 'expand' or 'collapse'
            event_category: 'engagement'
        });
    },

    // Track language changes
    trackLanguageChange: function(fromLang, toLang) {
        this.track('language_change', {
            from_language: fromLang,
            to_language: toLang,
            event_category: 'preferences'
        });
    },

    // Track scroll depth
    trackScrollDepth: function(percentage) {
        this.track('scroll_depth', {
            depth_percentage: percentage,
            event_category: 'engagement'
        });
    },

    // Track form submissions
    trackFormSubmit: function(formName, success) {
        this.track('form_submit', {
            form_name: formName,
            success: success,
            event_category: 'conversion'
        });
    },

    // Track navigation clicks
    trackNavigation: function(linkText, destination) {
        this.track('navigation_click', {
            link_text: linkText,
            destination: destination,
            event_category: 'navigation'
        });
    },

    // Track modal opens
    trackModalOpen: function(modalName) {
        this.track('modal_open', {
            modal_name: modalName,
            event_category: 'engagement'
        });
    },

    // Track page section views (intersection observer)
    trackSectionView: function(sectionId) {
        this.track('section_view', {
            section_id: sectionId,
            event_category: 'engagement'
        });
    },

    // Track conversion funnel events
    trackFunnelStep: function(stepName, details) {
        this.track(stepName, {
            ...details,
            event_category: 'conversion'
        });
    },

    // Track video interactions (play, pause, ended, progress milestones)
    trackVideo: function(action, videoSrc, details) {
        this.track('video_interaction', {
            video_action: action,
            video_src: videoSrc,
            ...details,
            event_category: 'engagement'
        });
    },

    // Track section engagement time (seconds spent in a section)
    trackSectionEngagement: function(sectionId, seconds) {
        this.track('section_engagement', {
            section_id: sectionId,
            engagement_seconds: seconds,
            event_category: 'engagement'
        });
    },

    // Track Web Vitals performance metrics
    trackWebVital: function(metric, value, rating) {
        this.track('web_vital', {
            metric_name: metric,
            metric_value: Math.round(value),
            metric_rating: rating,
            event_category: 'performance'
        });
    },

    // Track pricing card interactions
    trackPricingCard: function(action, cardType, details) {
        this.track('pricing_card_interaction', {
            card_action: action,
            card_type: cardType,
            ...details,
            event_category: 'conversion'
        });
    },

    // Track JS errors
    trackError: function(message, source, line) {
        this.track('js_error', {
            error_message: (message || '').substring(0, 150),
            error_source: (source || '').substring(0, 100),
            error_line: line,
            event_category: 'error'
        });
    },

    // Set GA4 user properties for journey tracking
    setUserProperty: function(name, value) {
        if (typeof gtag === 'function') {
            gtag('set', 'user_properties', { [name]: value });
        }
    }
};

// Scroll depth tracking state
const scrollState = {
    milestones: [25, 50, 75, 100],
    reached: new Set()
};

// Initialize scroll depth tracking
function initScrollTracking() {
    window.addEventListener('scroll', () => {
        const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
        const scrollPercent = Math.round((window.scrollY / scrollHeight) * 100);

        scrollState.milestones.forEach(milestone => {
            if (scrollPercent >= milestone && !scrollState.reached.has(milestone)) {
                scrollState.reached.add(milestone);
                Analytics.trackScrollDepth(milestone);
            }
        });
    }, { passive: true });
}

// Initialize section view tracking with Intersection Observer
function initSectionTracking() {
    const sections = document.querySelectorAll('section[id]');

    if (sections.length === 0 || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                Analytics.trackSectionView(entry.target.id);
                observer.unobserve(entry.target); // Only track once
            }
        });
    }, { threshold: 0.3 });

    sections.forEach(section => observer.observe(section));
}

// --- Video Interaction Tracking ---
function initVideoTracking() {
    const videos = document.querySelectorAll('video');
    if (videos.length === 0) return;

    videos.forEach(video => {
        const src = video.querySelector('source')?.src || video.src || 'unknown';
        const fileName = src.split('/').pop();
        const progressMilestones = new Set();

        video.addEventListener('play', () => {
            Analytics.trackVideo('play', fileName, {
                video_current_time: Math.round(video.currentTime)
            });
        });

        video.addEventListener('pause', () => {
            if (!video.ended) {
                Analytics.trackVideo('pause', fileName, {
                    video_current_time: Math.round(video.currentTime),
                    video_percent: Math.round((video.currentTime / video.duration) * 100)
                });
            }
        });

        video.addEventListener('ended', () => {
            Analytics.trackVideo('complete', fileName, {
                video_duration: Math.round(video.duration)
            });
        });

        video.addEventListener('timeupdate', () => {
            if (!video.duration) return;
            const percent = Math.round((video.currentTime / video.duration) * 100);
            [25, 50, 75].forEach(milestone => {
                if (percent >= milestone && !progressMilestones.has(milestone)) {
                    progressMilestones.add(milestone);
                    Analytics.trackVideo('progress', fileName, {
                        video_percent: milestone
                    });
                }
            });
        });
    });
}

// --- Section Engagement Time Tracking ---
function initSectionEngagementTracking() {
    const sections = document.querySelectorAll('section[id]');
    if (sections.length === 0 || !('IntersectionObserver' in window)) return;

    const sectionTimers = {};

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            const id = entry.target.id;
            if (entry.isIntersecting) {
                sectionTimers[id] = Date.now();
            } else if (sectionTimers[id]) {
                const seconds = Math.round((Date.now() - sectionTimers[id]) / 1000);
                if (seconds >= 3) {
                    Analytics.trackSectionEngagement(id, seconds);
                }
                delete sectionTimers[id];
            }
        });
    }, { threshold: 0.3 });

    sections.forEach(section => observer.observe(section));

    // Send remaining timers on page unload
    window.addEventListener('beforeunload', () => {
        Object.keys(sectionTimers).forEach(id => {
            const seconds = Math.round((Date.now() - sectionTimers[id]) / 1000);
            if (seconds >= 3) {
                Analytics.trackSectionEngagement(id, seconds);
            }
        });
    });
}

// --- Web Vitals Tracking ---
function initWebVitalsTracking() {
    // Largest Contentful Paint (LCP)
    if ('PerformanceObserver' in window) {
        try {
            const lcpObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                const lastEntry = entries[entries.length - 1];
                const lcp = lastEntry.startTime;
                const rating = lcp <= 2500 ? 'good' : lcp <= 4000 ? 'needs_improvement' : 'poor';
                Analytics.trackWebVital('LCP', lcp, rating);
            });
            lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
        } catch (e) { /* unsupported */ }

        // First Input Delay (FID) / Interaction to Next Paint (INP)
        try {
            const fidObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach(entry => {
                    const fid = entry.processingStart - entry.startTime;
                    const rating = fid <= 100 ? 'good' : fid <= 300 ? 'needs_improvement' : 'poor';
                    Analytics.trackWebVital('FID', fid, rating);
                });
                fidObserver.disconnect();
            });
            fidObserver.observe({ type: 'first-input', buffered: true });
        } catch (e) { /* unsupported */ }

        // Cumulative Layout Shift (CLS)
        try {
            let clsValue = 0;
            const clsObserver = new PerformanceObserver((list) => {
                list.getEntries().forEach(entry => {
                    if (!entry.hadRecentInput) {
                        clsValue += entry.value;
                    }
                });
            });
            clsObserver.observe({ type: 'layout-shift', buffered: true });

            // Report CLS on page hide
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') {
                    const rating = clsValue <= 0.1 ? 'good' : clsValue <= 0.25 ? 'needs_improvement' : 'poor';
                    Analytics.trackWebVital('CLS', clsValue * 1000, rating);
                    clsObserver.disconnect();
                }
            });
        } catch (e) { /* unsupported */ }
    }
}

// --- Pricing Card Interaction Tracking ---
function initPricingCardTracking() {
    const path = window.location.pathname;
    if (!path.includes('pricing')) return;

    const freeCard = document.querySelector('[data-i18n="price_free_title"]')?.closest('.rounded-2xl, .rounded-xl, [class*="border"]');
    const proCard = document.querySelector('[data-i18n="price_pro_title"]')?.closest('.rounded-2xl, .rounded-xl, [class*="border"]');

    const cardTimers = {};

    [['free', freeCard], ['pro', proCard]].forEach(([type, card]) => {
        if (!card) return;

        card.addEventListener('mouseenter', () => {
            cardTimers[type] = Date.now();
        });

        card.addEventListener('mouseleave', () => {
            if (cardTimers[type]) {
                const seconds = Math.round((Date.now() - cardTimers[type]) / 1000);
                if (seconds >= 2) {
                    Analytics.trackPricingCard('hover', type, { hover_seconds: seconds });
                }
                delete cardTimers[type];
            }
        });

        card.addEventListener('click', (e) => {
            const clickTarget = e.target.closest('a, button')?.textContent?.trim().substring(0, 50) || 'card_body';
            Analytics.trackPricingCard('click', type, { click_target: clickTarget });
        });
    });
}

// --- Cross-Page Journey Tracking (User Properties) ---
function initJourneyTracking() {
    // Set entry page (only on first visit in session)
    if (!sessionStorage.getItem('entry_page')) {
        sessionStorage.setItem('entry_page', window.location.pathname);
        Analytics.setUserProperty('entry_page', window.location.pathname);
    }

    // Track visited pages count
    const visited = JSON.parse(sessionStorage.getItem('visited_pages') || '[]');
    if (!visited.includes(window.location.pathname)) {
        visited.push(window.location.pathname);
        sessionStorage.setItem('visited_pages', JSON.stringify(visited));
    }
    Analytics.setUserProperty('visited_pages_count', String(visited.length));
    Analytics.setUserProperty('page_language', document.documentElement.lang || 'zh-TW');

    // Track referrer source
    if (document.referrer && !document.referrer.includes(window.location.hostname)) {
        Analytics.setUserProperty('referrer_source', new URL(document.referrer).hostname);
    }
}

// --- JS Error Tracking ---
function initErrorTracking() {
    window.addEventListener('error', (e) => {
        Analytics.trackError(e.message, e.filename, e.lineno);
    });

    window.addEventListener('unhandledrejection', (e) => {
        Analytics.trackError(
            'Unhandled Promise: ' + (e.reason?.message || String(e.reason)).substring(0, 100),
            window.location.pathname,
            0
        );
    });
}

// Export Analytics for global use
window.Analytics = Analytics;

// --- Component Loader ---

// Detect language from URL path
function getLangFromPath() {
    const p = window.location.pathname;
    if (p.startsWith('/zh-TW/') || p === '/zh-TW') return 'zh-TW';
    if (p.startsWith('/ja/') || p === '/ja') return 'ja';
    if (p.startsWith('/ko/') || p === '/ko') return 'ko';
    if (p.startsWith('/es/') || p === '/es') return 'es';
    if (p.startsWith('/de/') || p === '/de') return 'de';
    return 'en';
}

// Load shared components (header & footer)
// The footer language row ships with links to the six language home pages so crawlers can
// reach every edition without JS; once loaded, point each link at this page's own translation.
function localizeFooterLanguageLinks() {
    const prefixMap = { 'en': '', 'zh-TW': '/zh-TW', 'ja': '/ja', 'ko': '/ko', 'es': '/es', 'de': '/de' };
    let basePath = window.location.pathname.replace(/^\/(zh-TW|ja|ko|es|de)(?=\/|$)/, '') || '/';
    if (basePath.endsWith('/index.html')) basePath = basePath.slice(0, -'index.html'.length);
    document.querySelectorAll('#footer-lang-links a[data-lang]').forEach(a => {
        const prefix = prefixMap[a.dataset.lang];
        if (prefix !== undefined) a.setAttribute('href', prefix + basePath);
        a.addEventListener('click', () => {
            try { localStorage.setItem('gmd_lang_pref', a.dataset.lang); } catch (e) {}
        });
    });
}

async function loadComponents() {
    try {
        const lang = getLangFromPath();
        const suffix = lang === 'en' ? '' : `-${lang}`;

        // Load header
        const headerResponse = await fetch(`/components/header${suffix}.html`);
        if (headerResponse.ok) {
            const headerHTML = await headerResponse.text();
            const headerEl = document.getElementById('header-placeholder');
            if (headerEl) {
                headerEl.innerHTML = headerHTML;
                if (/\/success(\.html|\/)?$/i.test(window.location.pathname)) {
                    headerEl.querySelectorAll('button[onclick*="openCheckout"]').forEach(btn => btn.remove());
                }
            }
        }

        // Load footer
        const footerResponse = await fetch(`/components/footer${suffix}.html`);
        if (footerResponse.ok) {
            const footerHTML = await footerResponse.text();
            const footerEl = document.getElementById('footer-placeholder');
            if (footerEl) {
                footerEl.innerHTML = footerHTML;
            }
        }

        // Initialize components after loading
        initializeComponents();
        localizeFooterLanguageLinks();
    } catch (error) {
        console.error('Error loading components:', error);
    }
}

// Initialize interactive components
function initializeComponents() {
    // Initialize Lucide icons
    if (window.lucide) {
        lucide.createIcons();
    }

    // Setup mobile menu toggle
    setupMobileMenu();

    // Setup FAQ toggles
    setupFAQToggles();

    // Highlight current page in navigation
    highlightCurrentPage();

    // Setup navigation tracking
    setupNavigationTracking();

    // Initialize scroll depth tracking
    initScrollTracking();

    // Initialize section view tracking
    initSectionTracking();

    // Initialize video interaction tracking
    initVideoTracking();

    // Initialize section engagement time tracking
    initSectionEngagementTracking();

    // Initialize pricing card interaction tracking
    initPricingCardTracking();
}

// Mobile Menu Toggle
function setupMobileMenu() {
    const btn = document.getElementById('mobile-menu-btn');
    const menu = document.getElementById('mobile-menu');

    if (btn && menu) {
        btn.addEventListener('click', () => {
            menu.classList.toggle('hidden');
        });
    }
}

// FAQ Toggle Logic (details/summary native)
function setupFAQToggles() {
    const faqDetails = document.querySelectorAll('details');

    faqDetails.forEach(detail => {
        detail.addEventListener('toggle', () => {
            // Track FAQ interaction
            const summary = detail.querySelector('summary');
            const questionText = summary?.querySelector('span')?.textContent || summary?.textContent || '';
            Analytics.trackFAQ(questionText.trim(), detail.open ? 'expand' : 'collapse');
        });
    });
}

// Setup navigation link tracking
function setupNavigationTracking() {
    const navLinks = document.querySelectorAll('nav a[href], #mobile-menu a[href]');

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            const linkText = link.textContent.trim();
            const destination = link.getAttribute('href');
            Analytics.trackNavigation(linkText, destination);
        });
    });
}

// Highlight current page in navigation
function highlightCurrentPage() {
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll('nav a[href]');

    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        // Match exact path or index variants
        if (href === currentPath ||
            (currentPath.endsWith('/') && href === currentPath + 'index.html') ||
            (currentPath.endsWith('/index.html') && href === currentPath.replace('/index.html', '/'))) {
            link.classList.add('text-pink-400');
            link.classList.remove('text-slate-300');
        }
    });
}

// Language dropdown menu toggle
function toggleLangMenu() {
    const menu = document.getElementById('lang-menu');
    if (menu) menu.classList.toggle('hidden');
}

// Close language menu when clicking outside
document.addEventListener('click', function(e) {
    const dropdown = document.getElementById('lang-dropdown');
    const menu = document.getElementById('lang-menu');
    if (dropdown && menu && !dropdown.contains(e.target)) {
        menu.classList.add('hidden');
    }
});

// Toast Notification Logic
function showToast(messageKey) {
    const message = window.i18n ? window.i18n.getTranslation(messageKey) : messageKey;

    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'bg-slate-800 border border-slate-700 text-white px-6 py-4 rounded-lg shadow-2xl flex items-center gap-3 transform transition-all duration-300 translate-y-10 opacity-0';
    toast.innerHTML = `
        <i data-lucide="shopping-cart" class="text-pink-400 w-5 h-5"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);
    if (window.lucide) lucide.createIcons();

    requestAnimationFrame(() => {
        toast.classList.remove('translate-y-10', 'opacity-0');
    });

    setTimeout(() => {
        toast.classList.add('translate-y-10', 'opacity-0');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// --- Modal Functions ---
// Homepage explainer: autoplays muted; this button restarts it with sound (user gesture → allowed).
function toggleExplainerSound() {
    const video = document.getElementById('explainer-video');
    const btn = document.getElementById('explainer-sound');
    if (!video || !btn) return;
    const label = btn.querySelector('span');
    if (video.muted) {
        video.muted = false;
        video.currentTime = 0;
        video.play().catch(() => {});
        btn.setAttribute('aria-pressed', 'true');
        if (label) label.textContent = btn.dataset.labelOff;
        Analytics.trackCTA('explainer_sound_on', 'homepage_explainer');
    } else {
        video.muted = true;
        btn.setAttribute('aria-pressed', 'false');
        if (label) label.textContent = btn.dataset.labelOn;
    }
}

function openPrivacyModal() {
    const modal = document.getElementById('privacy-modal');
    if (modal) {
        modal.classList.remove('hidden');
        if (window.lucide) lucide.createIcons();
        Analytics.trackModalOpen('privacy');
    }
}

function closePrivacyModal() {
    const modal = document.getElementById('privacy-modal');
    if (modal) modal.classList.add('hidden');
}

function openTermsModal() {
    const modal = document.getElementById('terms-modal');
    if (modal) {
        modal.classList.remove('hidden');
        if (window.lucide) lucide.createIcons();
        Analytics.trackModalOpen('terms');
    }
}

function closeTermsModal() {
    const modal = document.getElementById('terms-modal');
    if (modal) modal.classList.add('hidden');
}

// --- External Links ---
// Chrome Store links use <a href> for SEO crawlability.
// This listener adds UTM params and GA4 tracking on click.
document.addEventListener('click', function(e) {
    const link = e.target.closest('a[href*="chromewebstore.google.com/detail/grok-media-downloader"]');
    if (!link) return;

    e.preventDefault();
    const page = window.location.pathname;
    // Prefer the UTM already on the link (one utm_source per site, utm_content = button position);
    // fall back to the generic tag for links that carry none.
    const target = new URL(link.href);
    if (!target.searchParams.has('utm_source')) {
        target.search = new URLSearchParams({
            utm_source: 'grokmedia_site',
            utm_medium: 'website',
            utm_campaign: 'install_cta',
            utm_content: page
        }).toString();
    }
    const url = target.toString();
    Analytics.trackCTA('chrome_store', url);
    Analytics.trackExternalLink(url, 'Chrome Web Store');
    Analytics.trackFunnelStep('click_install_chrome', {
        page: page
    });
    showToast('toast_chrome');
    setTimeout(() => {
        window.open(url, '_blank');
    }, 800);
});

// Standard GA4 e-commerce item for funnel tracking
const PRO_ITEM = {
    item_id: 'pro_lifetime',
    item_name: 'GrokMediaDownloader PRO Lifetime',
    price: 4.99,
    quantity: 1
};

// --- Checkout ---
// Single source of truth for the license API origin. The success page (js/success.js) reads
// window.CHECKOUT_API_BASE so the dev preview URL / production domain is swapped in one place.
// Local dev (python3 -m http.server) talks to a stub on 127.0.0.1:8787 instead.
// On localhost, localStorage.gmd_api_base (e.g. the Vercel dev preview) overrides the local stub.
const IS_LOCALHOST = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
const CHECKOUT_API_BASE = IS_LOCALHOST
    ? ((function () { try { return localStorage.getItem('gmd_api_base'); } catch (e) { return null; } })() || 'http://127.0.0.1:8787')
    : 'https://api.kario-studio.com';
window.CHECKOUT_API_BASE = CHECKOUT_API_BASE;

// Cache GA4 client_id / session_id asynchronously as a backup to first-party cookies
// when forwarding to api.kario-studio.com/api/checkout (never blocks checkout if unavailable).
const GMD_GA4_ID = 'G-6YPN8563C6';
const gmdGaIds = { clientId: '', sessionId: '' };
function refreshGmdGaIds() {
    if (typeof gtag !== 'function') return;
    try {
        gtag('get', GMD_GA4_ID, 'client_id', function (val) {
            const s = (typeof val === 'string' || typeof val === 'number') ? String(val).trim() : '';
            if (/^\d+\.\d+$/.test(s)) gmdGaIds.clientId = s;
        });
        gtag('get', GMD_GA4_ID, 'session_id', function (val) {
            const s = (typeof val === 'string' || typeof val === 'number') ? String(val).trim() : '';
            if (/^\d+$/.test(s)) gmdGaIds.sessionId = s;
        });
    } catch (e) { /* never block checkout */ }
}
refreshGmdGaIds();

// Stripe Checkout via the license API: GET /api/checkout?product=gmd&lang=… answers 303 to Stripe,
// which returns the buyer to /{lang}/success/?session_id=… (cancel → /{lang}/pricing/).
// Same-tab navigation on purpose: the buyer comes back to this origin with the same GA4 client_id,
// and no popup is involved (window.open after a timeout can be blocked).
function openCheckout() {
    const lang = (typeof getLangFromPath === 'function') ? getLangFromPath() : (document.documentElement.lang || 'en');
    const baseUrl = CHECKOUT_API_BASE + '/api/checkout?product=gmd&lang=' + encodeURIComponent(lang);
    if (!gmdGaIds.clientId || !gmdGaIds.sessionId) refreshGmdGaIds();
    Analytics.trackCTA('purchase_pro', baseUrl);
    Analytics.trackExternalLink(baseUrl, 'Stripe Checkout');

    // GA4 e-commerce: add_to_cart → begin_checkout (standard format for funnel)
    if (typeof gtag === 'function') {
        gtag('event', 'add_to_cart', {
            currency: 'USD',
            value: 4.99,
            items: [PRO_ITEM]
        });
        gtag('event', 'begin_checkout', {
            currency: 'USD',
            value: 4.99,
            items: [PRO_ITEM],
            payment_type: 'stripe_checkout'
        });
    }

    showToast('toast_checkout');
    setTimeout(() => {
        let finalUrl = baseUrl;
        if (gmdGaIds.clientId) finalUrl += '&ga_client_id=' + encodeURIComponent(gmdGaIds.clientId);
        if (gmdGaIds.sessionId) finalUrl += '&ga_session_id=' + encodeURIComponent(gmdGaIds.sessionId);
        window.location.assign(finalUrl);
    }, 800);
}

// Legacy Lemon Squeezy checkout — kept for one release as a rollback path. Not wired to any button.
function openLemonSqueezy() {
    const url = 'https://kariostudio.lemonsqueezy.com/buy/4c60a74b-e0ea-4522-a989-d1d1aac08927';
    Analytics.trackCTA('purchase_pro', url);
    Analytics.trackExternalLink(url, 'Lemon Squeezy Checkout');

    // GA4 e-commerce: add_to_cart → begin_checkout (standard format for funnel)
    gtag('event', 'add_to_cart', {
        currency: 'USD',
        value: 4.99,
        items: [PRO_ITEM]
    });
    gtag('event', 'begin_checkout', {
        currency: 'USD',
        value: 4.99,
        items: [PRO_ITEM]
    });

    showToast('toast_checkout');
    setTimeout(() => {
        window.open(url, '_blank');
    }, 800);
}

// --- Conversion Funnel Tracking ---
function initConversionTracking() {
    const path = window.location.pathname;

    // Track pricing page view
    if (path.includes('pricing.html') || /\/pricing\/?$/.test(path)) {
        Analytics.trackFunnelStep('view_pricing', {
            page_language: document.documentElement.lang
        });
        // GA4 e-commerce: view_item (standard format for shopping funnel)
        gtag('event', 'view_item', {
            currency: 'USD',
            value: 4.99,
            items: [PRO_ITEM]
        });
    }

    // Track "View Plans & Pricing" link clicks in hero
    document.addEventListener('click', function(e) {
        const link = e.target.closest('a[href*="pricing.html"]');
        if (link) {
            const location = link.closest('section') ? 'section' : (link.closest('nav') ? 'nav' : 'footer');
            Analytics.trackFunnelStep('click_view_pricing', {
                link_location: location,
                link_text: link.textContent.trim().substring(0, 50)
            });
        }
    });
}

// Show feature-limit callout on pricing pages when arriving from the extension PRO gate
function initFeatureLimitBanner() {
    const banner = document.getElementById('feature-limit-banner');
    if (!banner) return;
    try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('utm_content') === 'feature_limit') {
            banner.hidden = false;
            banner.classList.add('is-visible');
        }
    } catch (e) {}
}

// Grok Media Manager cross-links (nav, footer, homepage section, success page card)
document.addEventListener('click', function(e) {
    const link = e.target.closest('a[href*="/manager/"]');
    if (!link) return;
    Analytics.track('gmm_link_click', {
        link_location: link.getAttribute('data-track') || 'other',
        link_text: link.textContent.trim().substring(0, 50)
    });
});

// Kario Image Library footer cross-link
document.addEventListener('click', function(e) {
    const link = e.target.closest('a[data-track="kil_footer"]');
    if (!link) return;
    Analytics.trackCTA('kil_footer', link.href);
});

// --- Cross-Domain Linker ---
// Enables session continuity between grokmedia.kario-studio.com and www.kario-studio.com
if (typeof gtag === 'function') {
    gtag('set', 'linker', {
        domains: ['grokmedia.kario-studio.com', 'www.kario-studio.com']
    });
}

// --- Initialization ---
window.addEventListener('DOMContentLoaded', () => {
    loadComponents();
    initFeatureLimitBanner();
    initConversionTracking();
    initWebVitalsTracking();
    initJourneyTracking();
    initErrorTracking();
});

// Export functions for global use
window.showToast = showToast;
window.openPrivacyModal = openPrivacyModal;
window.closePrivacyModal = closePrivacyModal;
window.openTermsModal = openTermsModal;
window.closeTermsModal = closeTermsModal;
window.openCheckout = openCheckout;
window.openLemonSqueezy = openLemonSqueezy; // legacy, rollback only
window.switchLanguage = function(targetLang) {
    if (window.i18n) {
        const currentLang = window.i18n.currentLang;
        window.i18n.switchLanguage(targetLang);
        Analytics.trackLanguageChange(currentLang, targetLang);
    }
};
window.toggleLangMenu = toggleLangMenu;
window.toggleExplainerSound = toggleExplainerSound;
