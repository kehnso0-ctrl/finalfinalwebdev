/**
 * NexusArena - Shared Main JavaScript
 * Handles Navigation, Mobile Drawer, Session Status, Toasts, and UI Lifecycle
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initAuthHeader();
  initFooterYear();
  initAmbientBackdrop();
  initHeaderScrollState();
  initWaterRipples();
  initPageTransitions();
  initCardSpotlights();
  initScrollReveals();
  initMetricCounters();
});

// Highlight Current Page in Navigation Bar
function initNavigation() {
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  const navLinks = document.querySelectorAll('.nav-link');

  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (!href) return;

    const linkPath = href.split('/').pop();
    // Check match for root or specific filename
    if (linkPath === currentPath || (currentPath === '' && linkPath === 'index.html') || (currentPath === 'index.html' && (href === '/' || href === 'index.html'))) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Mobile Menu Toggle
  const mobileToggleBtn = document.getElementById('mobileMenuToggle');
  const mobileNav = document.getElementById('mobileNav');

  if (mobileToggleBtn && mobileNav) {
    mobileToggleBtn.addEventListener('click', () => {
      mobileNav.classList.toggle('open');
      const isOpen = mobileNav.classList.contains('open');
      mobileToggleBtn.setAttribute('aria-expanded', isOpen);
      mobileToggleBtn.innerHTML = isOpen
        ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`
        : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>`;
    });

    // Close when clicking outside or on a link
    mobileNav.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        mobileNav.classList.remove('open');
      });
    });
  }
}

// Display Authenticated User State in the Top Bar Contract
function initAuthHeader() {
  const authContainer = document.getElementById('headerAuth');
  if (!authContainer) return;

  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;

  if (user) {
    authContainer.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.75rem;">
        <span style="font-size: 0.85rem; color: var(--text-secondary); display: inline-flex; align-items: center; gap: 0.4rem;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
          <strong style="color: var(--text-primary); font-weight: 600;">${user.fullName || user.username}</strong>
        </span>
        <button id="logoutBtn" class="btn btn-secondary btn-sm" title="Sign out of student account">Sign Out</button>
      </div>
    `;

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm("Are you sure you want to log out of your session?")) {
          logoutUser();
        }
      });
    }
  } else {
    authContainer.innerHTML = `
      <a href="login.html" class="btn btn-secondary btn-sm">Sign In</a>
      <a href="signup.html" class="btn btn-primary btn-sm">Sign Up</a>
    `;
  }
}

function initFooterYear() {
  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

// Global Toast Utility for Feedback Messages
function showToast(message, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  let icon = ``;
  if (type === 'success') {
    icon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#047857" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  } else if (type === 'error') {
    icon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#b91c1c" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
  } else {
    icon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#132642" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
  }

  toast.innerHTML = `
    <span style="display: flex; align-items: center; flex-shrink: 0;">${icon}</span>
    <span style="flex: 1; line-height: 1.4;">${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 4000);
}

// ==========================================================================
// Ambient Depth, Water Ripples, Smooth Page Transitions & Living Reveals
// ==========================================================================
function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function initAmbientBackdrop() {
  if (!document.querySelector('.ambient-backdrop-glow')) {
    const glow = document.createElement('div');
    glow.className = 'ambient-backdrop-glow';
    glow.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(glow, document.body.firstChild);
  }

  document
    .querySelectorAll('main section:first-child .card img, .details-hero img')
    .forEach((img) => {
      img.classList.add('hero-ambient-img');
    });
}

function initHeaderScrollState() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  function updateHeader() {
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  }

  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
}

function initWaterRipples() {
  const RIPPLE_SELECTOR = [
    'button',
    '.btn',
    '.filter-tab',
    '.counter-btn',
    '.demo-account-pill',
    '.chatbot-fab',
    '.chatbot-send-btn',
    '.chatbot-quick-btn',
    '.chatbot-icon-btn',
    '.mobile-menu-btn',
    '.input-addon-right',
    '[role="button"]'
  ].join(', ');

  function spawnWaterRipple(target, clientX, clientY) {
    if (!target || target.disabled || target.getAttribute('aria-disabled') === 'true') return;
    if (prefersReducedMotion()) return;

    const now = performance.now();
    if (target._lastRippleTs && now - target._lastRippleTs < 65) return;
    target._lastRippleTs = now;

    target.classList.add('ripple-host');
    if (window.getComputedStyle(target).position === 'static') {
      target.classList.add('ripple-relative');
    }

    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height, 40) * 2.25;
    const x = typeof clientX === 'number' && clientX > 0 ? clientX - rect.left : rect.width / 2;
    const y = typeof clientY === 'number' && clientY > 0 ? clientY - rect.top : rect.height / 2;

    const ripple = document.createElement('span');
    ripple.className = 'water-ripple';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;

    target.appendChild(ripple);

    const cleanup = () => {
      if (ripple.parentNode) ripple.remove();
    };
    ripple.addEventListener('animationend', cleanup, { once: true });
    setTimeout(cleanup, 720);
  }

  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target.closest(RIPPLE_SELECTOR);
    if (target) {
      spawnWaterRipple(target, e.clientX, e.clientY);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const target = e.target.closest(RIPPLE_SELECTOR);
    if (target) {
      spawnWaterRipple(target);
    }
  });
}

function initPageTransitions() {
  let curtain = document.getElementById('nexusPageCurtain');
  if (!curtain) {
    curtain = document.createElement('div');
    curtain.id = 'nexusPageCurtain';
    curtain.className = 'page-transition-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(curtain);
  }

  let bar = document.getElementById('nexusPageBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'nexusPageBar';
    bar.className = 'page-transition-bar is-entering';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    setTimeout(() => {
      bar.classList.remove('is-entering');
    }, 600);
  }

  let isNavigating = false;

  function resetTransitionState() {
    isNavigating = false;
    const main = document.querySelector('.main-content');
    if (main) main.classList.remove('is-leaving');
    curtain.classList.remove('is-active');
    bar.classList.remove('is-exiting');
  }

  window.nexusNavigate = function (targetUrl) {
    if (!targetUrl || isNavigating) return;
    if (prefersReducedMotion()) {
      window.location.href = targetUrl;
      return;
    }

    isNavigating = true;
    const mobileNav = document.getElementById('mobileNav');
    if (mobileNav) mobileNav.classList.remove('open');

    const main = document.querySelector('.main-content');
    if (main) main.classList.add('is-leaving');
    curtain.classList.add('is-active');
    bar.classList.remove('is-entering');
    bar.classList.add('is-exiting');

    setTimeout(() => {
      window.location.href = targetUrl;
    }, 230);
  };

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;

    const rawHref = link.getAttribute('href');
    if (
      !rawHref ||
      rawHref.startsWith('#') ||
      rawHref.startsWith('mailto:') ||
      rawHref.startsWith('tel:') ||
      rawHref.startsWith('javascript:')
    ) {
      return;
    }

    let resolvedUrl;
    try {
      resolvedUrl = new URL(rawHref, window.location.href);
    } catch (err) {
      return;
    }

    if (resolvedUrl.origin !== window.location.origin) return;

    const sameDocument =
      resolvedUrl.pathname === window.location.pathname &&
      resolvedUrl.search === window.location.search;
    if (sameDocument && resolvedUrl.hash) return;

    e.preventDefault();
    window.nexusNavigate(resolvedUrl.href);
  });

  window.addEventListener('pageshow', resetTransitionState);
}

function initCardSpotlights() {
  if (prefersReducedMotion()) return;

  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    card.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, { passive: true });
}

function initScrollReveals() {
  const TARGET_SELECTOR = '.main-content section, .main-content .card, .main-content .auth-card, .main-content .timeline-item';

  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    return;
  }

  let batchIndex = 0;
  let batchResetTimer = null;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const delay = Math.min(batchIndex * 55, 220);
        batchIndex += 1;
        clearTimeout(batchResetTimer);
        batchResetTimer = setTimeout(() => {
          batchIndex = 0;
        }, 120);

        el.style.setProperty('--reveal-delay', `${delay}ms`);
        el.classList.remove('reveal-pending');
        el.classList.add('is-revealed');
        observer.unobserve(el);
      });
    },
    { threshold: 0.06, rootMargin: '0px 0px -20px 0px' }
  );

  function registerElements(root) {
    const candidates = root.querySelectorAll
      ? root.querySelectorAll(TARGET_SELECTOR)
      : [];

    candidates.forEach((el) => {
      if (el.dataset.revealInit) return;
      if (el.closest('#nexusChatWidget') || el.closest('.modal-backdrop')) return;
      el.dataset.revealInit = '1';

      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.classList.add('reveal-item', 'is-revealed');
      } else {
        el.classList.add('reveal-item', 'reveal-pending');
        observer.observe(el);
      }
    });
  }

  registerElements(document);

  const eventsGrid = document.getElementById('eventsGrid');
  if (eventsGrid && typeof MutationObserver !== 'undefined') {
    const mut = new MutationObserver(() => {
      eventsGrid.querySelectorAll('.card').forEach((card) => {
        if (card.dataset.revealInit) return;
        card.dataset.revealInit = '1';
        card.classList.add('reveal-item', 'reveal-pending');
        observer.observe(card);
      });
    });
    mut.observe(eventsGrid, { childList: true });
  }

  setTimeout(() => {
    document.querySelectorAll('.reveal-item.reveal-pending').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight) {
        el.classList.remove('reveal-pending');
        el.classList.add('is-revealed');
      }
    });
  }, 650);
}

function initMetricCounters() {
  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return;

  const metricCandidates = Array.from(document.querySelectorAll('.card-body div')).filter((el) => {
    if (el.children.length > 0) return false;
    const text = el.textContent.trim();
    if (!/^(\$?)([\d,]+)([+%]*)$/.test(text)) return false;
    const font = window.getComputedStyle(el).fontFamily || '';
    return font.toLowerCase().includes('mono');
  });

  if (metricCandidates.length === 0) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        observer.unobserve(el);
        if (el.dataset.counted) return;
        el.dataset.counted = '1';

        const raw = el.textContent.trim();
        const match = raw.match(/^(\$?)([\d,]+)([+%]*)$/);
        if (!match) return;

        const prefix = match[1];
        const targetVal = parseInt(match[2].replace(/,/g, ''), 10);
        const suffix = match[3];
        const useCommas = match[2].includes(',');
        const duration = 850;
        const start = performance.now();

        function step(now) {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = Math.round(targetVal * eased);
          const formatted = useCommas ? current.toLocaleString('en-US') : String(current);
          el.textContent = `${prefix}${formatted}${suffix}`;
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            el.textContent = raw;
          }
        }

        requestAnimationFrame(step);
      });
    },
    { threshold: 0.35 }
  );

  metricCandidates.forEach((el) => observer.observe(el));
}

