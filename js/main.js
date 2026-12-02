/**
 * NexusArena - Shared Main JavaScript
 * Handles Navigation, Mobile Slide-Over Sidebar, Settings Dropdown, Dark Navy Theme,
 * Simulated Account Management, Session Status, Toasts, and UI Lifecycle
 */

function escapeNexusHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

document.addEventListener('DOMContentLoaded', () => {
  initThemeSync();
  initLiveHeaderClock();
  initHomeFeaturedEvents();
  initNavigation();
  initSettingsMenu();
  initDeleteAccountModal();
  initAuthRequiredModal();
  initProtectedActionLinks();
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

function isCurrentUserAdmin() {
  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  if (!user) return false;
  return typeof isAdminUser === 'function' ? isAdminUser(user) : Boolean(user.isAdmin);
}

function initLiveHeaderClock() {
  const headerInner = document.querySelector('.site-header .header-inner');
  if (!headerInner || document.getElementById('headerLiveClock')) return;

  const brandLogo = headerInner.querySelector('.brand-logo');
  const leftGroup = document.createElement('div');
  leftGroup.className = 'header-left';

  const clockEl = document.createElement('div');
  clockEl.id = 'headerLiveClock';
  clockEl.className = 'header-live-clock';
  clockEl.setAttribute('aria-label', 'Current local date and time');
  clockEl.innerHTML = `
    <time id="headerClockTime" class="header-clock-time tabular-nums"></time>
    <span id="headerClockDate" class="header-clock-date"></span>
  `;

  leftGroup.appendChild(clockEl);
  if (brandLogo) {
    headerInner.insertBefore(leftGroup, brandLogo);
    leftGroup.appendChild(brandLogo);
  } else {
    headerInner.prepend(leftGroup);
  }

  const timeEl = document.getElementById('headerClockTime');
  const dateEl = document.getElementById('headerClockDate');

  function updateClock() {
    const now = new Date();
    if (timeEl) {
      timeEl.textContent = now.toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
      timeEl.setAttribute('datetime', now.toISOString());
    }
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString([], {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }
  }

  updateClock();
  const msUntilNextSecond = 1000 - (Date.now() % 1000);
  setTimeout(() => {
    updateClock();
    setInterval(updateClock, 1000);
  }, msUntilNextSecond);
}

function initHomeFeaturedEvents() {
  const grid = document.getElementById('featuredEventsGrid');
  if (!grid || typeof getEvents !== 'function') return;

  const eventsList = getEvents();
  if (!Array.isArray(eventsList) || eventsList.length === 0) return;

  const featured = eventsList.slice(0, 3);
  grid.innerHTML = featured.map((ev) => {
    const fee = Number(ev.feePerPerson) || 0;
    const isFree = fee === 0;
    const feeText = isFree ? 'FREE ENTRY' : `$${fee} / PERSON`;
    const openSlots = Math.max(0, (Number(ev.slotsTotal) || 0) - (Number(ev.slotsBooked) || 0));
    const slotLabel = ev.category === 'seminars'
      ? `${openSlots} Seats Open`
      : ev.category === 'tech'
        ? `${openSlots} Team Slots Open`
        : `${openSlots} Open Squad Slots`;

    return `
      <article class="card card-interactive event-card">
        <div class="event-image-wrap">
          <img
            src="${escapeNexusHtml(ev.image || '/assets/images/event_valorant.jpg')}"
            alt="${escapeNexusHtml(ev.title)}"
            class="event-image"
            referrerpolicy="no-referrer"
            onerror="this.src='/assets/images/hero_navy_esports_arena_1796009975609.jpg';"
          />
          <div class="event-fee-badge${isFree ? ' free' : ''}">${feeText}</div>
        </div>
        <div class="event-content">
          <div class="metadata-row">
            <span class="category-kicker ${escapeNexusHtml(ev.category || 'esports')}">${escapeNexusHtml(ev.categoryLabel || 'Campus Event')}</span>
            <span class="metadata-separator">·</span>
            <span>${escapeNexusHtml(ev.date || 'TBA')}</span>
          </div>
          <h3 class="event-title"><a href="details.html?id=${encodeURIComponent(ev.id)}">${escapeNexusHtml(ev.title)}</a></h3>
          <p class="event-desc">${escapeNexusHtml(ev.shortDesc || '')}</p>
          <div class="event-footer">
            <span class="tabular-nums" style="font-size: 0.8rem; color: var(--text-secondary);">${slotLabel}</span>
            <a href="details.html?id=${encodeURIComponent(ev.id)}" class="btn btn-outline btn-sm">Reserve Passes &rarr;</a>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function initThemeSync() {
  if (typeof getThemeMode === 'function' && typeof applyThemeMode === 'function') {
    applyThemeMode(getThemeMode());
  }
  syncThemeControls();
}

function isDarkModeActive() {
  if (typeof getThemeMode === 'function') {
    return getThemeMode() === 'dark';
  }
  return document.documentElement.classList.contains('dark');
}

function syncThemeControls() {
  const isDark = isDarkModeActive();
  const switches = document.querySelectorAll('#settingsDarkModeToggle, #mobileDarkModeToggle');
  switches.forEach((btn) => {
    btn.setAttribute('aria-checked', String(isDark));
    btn.classList.toggle('is-on', isDark);
    const stateLabel = btn.querySelector('.settings-switch-state');
    if (stateLabel) {
      stateLabel.textContent = isDark ? 'ON' : 'OFF';
    }
  });
}

function toggleDarkModePreference() {
  const nextMode = isDarkModeActive() ? 'light' : 'dark';
  if (typeof setThemeMode === 'function') {
    setThemeMode(nextMode);
  } else {
    document.documentElement.classList.toggle('dark', nextMode === 'dark');
  }
  syncThemeControls();
  showToast(
    nextMode === 'dark' ? 'Dark Navy Mode enabled.' : 'Blue & White Light Mode enabled.',
    'info'
  );
}

// Highlight Current Page & Build Collapsible Slide-Over Left Sidebar for Mobile
function initNavigation() {
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  const mobileToggleBtn = document.getElementById('mobileMenuToggle');
  const mobileNav = document.getElementById('mobileNav');

  // Collect primary page links from desktop nav or existing mobile nav
  const desktopLinks = Array.from(document.querySelectorAll('.site-nav .nav-link'));
  const primaryLinks = desktopLinks.length > 0
    ? desktopLinks.map((a) => ({
        href: a.getAttribute('href') || 'index.html',
        label: a.textContent.trim(),
      }))
    : [
        { href: 'index.html', label: 'Home' },
        { href: 'about.html', label: 'About' },
        { href: 'events.html', label: 'Events & Tickets' },
        { href: 'details.html?id=valorant-collegiate-championship', label: 'Featured Event' },
        { href: 'contact.html', label: 'Contact & Register' },
      ];

  function isLinkActive(href) {
    const cleanHref = (href || '').split('?')[0].split('/').pop();
    const cleanCurrent = currentPath.split('?')[0];
    return (
      cleanHref === cleanCurrent ||
      (cleanCurrent === '' && cleanHref === 'index.html') ||
      (cleanCurrent === 'index.html' && (href === '/' || cleanHref === 'index.html'))
    );
  }

  document.querySelectorAll('.site-nav .nav-link').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href) return;
    link.classList.toggle('active', isLinkActive(href));
  });

  if (mobileToggleBtn && mobileNav) {
    mobileToggleBtn.setAttribute('aria-controls', 'mobileNav');
    mobileToggleBtn.setAttribute('aria-expanded', 'false');
    mobileToggleBtn.setAttribute('title', 'Show navigation menu');

    // Create dimmed backdrop scrim for left slide-over sidebar
    let backdrop = document.getElementById('mobileNavBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'mobileNavBackdrop';
      backdrop.className = 'mobile-nav-backdrop';
      backdrop.setAttribute('aria-hidden', 'true');
      document.body.appendChild(backdrop);
    }

    mobileNav.setAttribute('aria-label', 'Mobile navigation sidebar');
    mobileNav.setAttribute('aria-hidden', 'true');

    mobileNav.innerHTML = `
      <div class="mobile-sidebar-header">
        <a href="index.html" class="brand-logo" style="font-size: 1.1rem;">
          <div class="brand-icon"><img src="/assets/aistudio/nexusarenalogo_6cfb3c5e.png" alt="NexusArena Logo" /></div>
          <span>NexusArena</span>
        </a>
        <button type="button" id="mobileNavCloseBtn" class="mobile-sidebar-close-btn" aria-label="Hide navigation menu" title="Hide menu">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>
      <nav class="mobile-sidebar-nav" aria-label="Primary pages">
        <div class="mobile-sidebar-section-label">Menu</div>
        ${primaryLinks
          .map(
            (item) =>
              `<a href="${escapeNexusHtml(item.href)}" class="nav-link${isLinkActive(item.href) ? ' active' : ''}">${escapeNexusHtml(item.label)}</a>`
          )
          .join('')}
      </nav>
      <div id="mobileSidebarFooter" class="mobile-sidebar-footer">
        <div class="mobile-sidebar-section-label">Preferences & Account</div>
        <button type="button" id="mobileDarkModeToggle" class="settings-item settings-switch-row" role="switch" aria-checked="false">
          <span class="settings-item-text">
            <span class="settings-item-title">Dark Navy Mode</span>
            <span class="settings-item-desc">Switch light / navy theme</span>
          </span>
          <span class="settings-switch-control">
            <span class="settings-switch-state">OFF</span>
            <span class="settings-switch-track"><span class="settings-switch-thumb"></span></span>
          </span>
        </button>
        <div id="mobileSidebarAccount" class="mobile-sidebar-account"></div>
      </div>
    `;

    const mobileDarkBtn = document.getElementById('mobileDarkModeToggle');
    if (mobileDarkBtn) {
      mobileDarkBtn.addEventListener('click', toggleDarkModePreference);
    }

    function setSidebarOpen(open) {
      mobileNav.classList.toggle('open', open);
      backdrop.classList.toggle('open', open);
      document.body.classList.toggle('sidebar-open', open);
      mobileNav.setAttribute('aria-hidden', String(!open));
      mobileToggleBtn.setAttribute('aria-expanded', String(open));
      mobileToggleBtn.setAttribute('title', open ? 'Hide navigation menu' : 'Show navigation menu');
      mobileToggleBtn.innerHTML = open
        ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`
        : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>`;

      if (open) {
        closeSettingsDropdown();
      }
    }

    window.closeMobileSidebar = function () {
      setSidebarOpen(false);
    };

    mobileToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setSidebarOpen(!mobileNav.classList.contains('open'));
    });

    const closeBtn = document.getElementById('mobileNavCloseBtn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        setSidebarOpen(false);
        mobileToggleBtn.focus();
      });
    }

    backdrop.addEventListener('click', () => {
      setSidebarOpen(false);
    });

    mobileNav.querySelectorAll('.nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        setSidebarOpen(false);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNav.classList.contains('open')) {
        setSidebarOpen(false);
        mobileToggleBtn.focus();
      }
    });

    renderMobileSidebarAuth();
    syncThemeControls();
  }
}

function renderMobileSidebarAuth() {
  const container = document.getElementById('mobileSidebarAccount');
  if (!container) return;

  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  const isAdmin = isCurrentUserAdmin();
  const currentFile = window.location.pathname.split('/').pop() || 'index.html';
  if (user) {
    const safeName = escapeNexusHtml(user.fullName || user.username);
    const safeEmail = escapeNexusHtml(user.email || 'Campus Member');
    const safeId = escapeNexusHtml(user.studentId || 'Student Pass');
    const safeRole = escapeNexusHtml(isAdmin ? 'Officer Admin' : (user.role || 'Student Member'));
    const userTickets = typeof getUserTicketHistory === 'function' ? getUserTicketHistory(user) : [];
    const activeTicketCount = userTickets.filter(t => t.status !== 'Cancelled').length;

    container.innerHTML = `
      <div class="sidebar-user-card">
        <div class="sidebar-user-name">${safeName}</div>
        <div class="sidebar-user-meta">${safeRole} · ${safeId}</div>
        <div class="sidebar-user-meta">${safeEmail}</div>
      </div>
      <div class="sidebar-auth-actions">
        <a href="profile.html" class="btn btn-outline btn-block${currentFile === 'profile.html' ? ' active' : ''}">Profile &amp; Ticket History (${activeTicketCount})</a>
        ${isAdmin ? '<a href="admin.html" class="btn btn-primary btn-block">Officer Admin Dashboard</a>' : ''}
        <button type="button" id="mobileLogoutBtn" class="btn btn-secondary btn-block">Log Out</button>
        <button type="button" id="mobileDeleteAccountBtn" class="btn btn-danger-outline btn-block">Delete Account</button>
      </div>
    `;

    const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
    if (mobileLogoutBtn) {
      mobileLogoutBtn.addEventListener('click', () => {
        handleSessionLogout();
      });
    }

    const mobileDeleteBtn = document.getElementById('mobileDeleteAccountBtn');
    if (mobileDeleteBtn) {
      mobileDeleteBtn.addEventListener('click', () => {
        if (typeof window.closeMobileSidebar === 'function') window.closeMobileSidebar();
        openDeleteAccountModal();
      });
    }
  } else {
    container.innerHTML = `
      <div class="sidebar-auth-actions">
        <a href="login.html" class="btn btn-secondary btn-block">Sign In</a>
        <a href="signup.html" class="btn btn-primary btn-block">Sign Up</a>
      </div>
    `;
  }
}

// Header Settings Gear Button & Dropdown Panel
function closeSettingsDropdown() {
  const dropdown = document.getElementById('settingsDropdown');
  const trigger = document.getElementById('settingsToggleBtn');
  if (dropdown) dropdown.classList.remove('open');
  if (trigger) trigger.setAttribute('aria-expanded', 'false');
}

function initSettingsMenu() {
  const headerActions = document.querySelector('.header-actions');
  if (!headerActions || document.getElementById('settingsMenuWrap')) return;

  const wrap = document.createElement('div');
  wrap.id = 'settingsMenuWrap';
  wrap.className = 'settings-wrap';
  wrap.innerHTML = `
    <button type="button" id="settingsToggleBtn" class="settings-trigger-btn" aria-label="Open settings menu" aria-haspopup="true" aria-expanded="false" title="Settings">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3"></circle>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
      </svg>
    </button>
    <div id="settingsDropdown" class="settings-dropdown" role="menu" aria-label="Site and account settings">
      <div id="settingsAccountCard" class="settings-account-card"></div>
      <div id="settingsProfileSection" class="settings-section" style="display: none;">
        <a href="profile.html" id="settingsProfileLink" class="settings-item" role="menuitem">
          <span class="settings-item-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"></path><path d="M13 5v2"></path><path d="M13 17v2"></path><path d="M13 11v2"></path></svg>
          </span>
          <span class="settings-item-text">
            <span class="settings-item-title">Profile &amp; Ticket History</span>
            <span id="settingsProfileDesc" class="settings-item-desc">View passes &amp; booking codes</span>
          </span>
        </a>
        <div class="settings-divider"></div>
      </div>
      <div id="settingsAdminSection" class="settings-section" style="display: none;">
        <a href="admin.html" id="settingsAdminLink" class="settings-item" role="menuitem">
          <span class="settings-item-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
          </span>
          <span class="settings-item-text">
            <span class="settings-item-title">Admin Dashboard</span>
            <span class="settings-item-desc">Add & edit org events</span>
          </span>
        </a>
        <div class="settings-divider"></div>
      </div>
      <div class="settings-section">
        <button type="button" id="settingsDarkModeToggle" class="settings-item settings-switch-row" role="switch" aria-checked="false">
          <span class="settings-item-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
          </span>
          <span class="settings-item-text">
            <span class="settings-item-title">Dark Navy Mode</span>
            <span class="settings-item-desc">Navy & deep blue surfaces</span>
          </span>
          <span class="settings-switch-control">
            <span class="settings-switch-state">OFF</span>
            <span class="settings-switch-track"><span class="settings-switch-thumb"></span></span>
          </span>
        </button>
      </div>
      <div class="settings-divider"></div>
      <div class="settings-section">
        <button type="button" id="settingsLogoutBtn" class="settings-item" role="menuitem">
          <span class="settings-item-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
          </span>
          <span class="settings-item-text">
            <span class="settings-item-title">Log Out</span>
            <span id="settingsLogoutDesc" class="settings-item-desc">End current session</span>
          </span>
        </button>
        <button type="button" id="settingsDeleteAccountBtn" class="settings-item settings-item-danger" role="menuitem">
          <span class="settings-item-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
          </span>
          <span class="settings-item-text">
            <span class="settings-item-title">Delete Account</span>
            <span id="settingsDeleteDesc" class="settings-item-desc">Simulated local removal</span>
          </span>
        </button>
      </div>
    </div>
  `;

  const mobileToggle = document.getElementById('mobileMenuToggle');
  if (mobileToggle && mobileToggle.parentNode === headerActions) {
    headerActions.insertBefore(wrap, mobileToggle);
  } else {
    headerActions.appendChild(wrap);
  }

  const toggleBtn = document.getElementById('settingsToggleBtn');
  const dropdown = document.getElementById('settingsDropdown');
  const darkBtn = document.getElementById('settingsDarkModeToggle');
  const logoutBtn = document.getElementById('settingsLogoutBtn');
  const deleteBtn = document.getElementById('settingsDeleteAccountBtn');

  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = !dropdown.classList.contains('open');
    if (willOpen && typeof window.closeMobileSidebar === 'function') {
      window.closeMobileSidebar();
    }
    dropdown.classList.toggle('open', willOpen);
    toggleBtn.setAttribute('aria-expanded', String(willOpen));
  });

  dropdown.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  document.addEventListener('click', () => {
    if (dropdown.classList.contains('open')) {
      closeSettingsDropdown();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dropdown.classList.contains('open')) {
      closeSettingsDropdown();
      toggleBtn.focus();
    }
  });

  if (darkBtn) {
    darkBtn.addEventListener('click', toggleDarkModePreference);
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      closeSettingsDropdown();
      handleSessionLogout();
    });
  }

  if (deleteBtn) {
    deleteBtn.addEventListener('click', () => {
      closeSettingsDropdown();
      openDeleteAccountModal();
    });
  }

  updateSettingsDropdownUI();
  syncThemeControls();
}

function updateSettingsDropdownUI() {
  const accountCard = document.getElementById('settingsAccountCard');
  const profileSection = document.getElementById('settingsProfileSection');
  const profileDesc = document.getElementById('settingsProfileDesc');
  const adminSection = document.getElementById('settingsAdminSection');
  const logoutBtn = document.getElementById('settingsLogoutBtn');
  const deleteBtn = document.getElementById('settingsDeleteAccountBtn');
  const logoutDesc = document.getElementById('settingsLogoutDesc');
  const deleteDesc = document.getElementById('settingsDeleteDesc');

  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  const isAdmin = isCurrentUserAdmin();

  if (profileSection) {
    profileSection.style.display = user ? 'flex' : 'none';
  }
  if (profileDesc && user) {
    const userTickets = typeof getUserTicketHistory === 'function' ? getUserTicketHistory(user) : [];
    const activeCount = userTickets.filter(t => t.status !== 'Cancelled').length;
    profileDesc.textContent = activeCount === 1
      ? '1 active pass · Track history'
      : `${activeCount} active passes · Track history`;
  }

  if (adminSection) {
    adminSection.style.display = isAdmin ? 'flex' : 'none';
  }

  if (accountCard) {
    if (user) {
      const roleLabel = isAdmin ? 'Officer Admin' : 'Student Member';
      accountCard.innerHTML = `
        <div class="settings-account-label">Signed in · ${escapeNexusHtml(roleLabel)}</div>
        <div class="settings-account-name">${escapeNexusHtml(user.fullName || user.username)}</div>
        <div class="settings-account-meta">${escapeNexusHtml(user.email || '')}${user.studentId ? ' · ' + escapeNexusHtml(user.studentId) : ''}</div>
      `;
    } else {
      accountCard.innerHTML = `
        <div class="settings-account-label">Guest Session</div>
        <div class="settings-account-name">Not signed in</div>
        <div class="settings-account-meta"><a href="login.html" class="settings-signin-link">Sign in to manage account &rarr;</a></div>
      `;
    }
  }

  const hasUser = Boolean(user);
  if (logoutBtn) logoutBtn.classList.toggle('is-locked', !hasUser);
  if (deleteBtn) deleteBtn.classList.toggle('is-locked', !hasUser);
  if (logoutDesc) logoutDesc.textContent = hasUser ? 'End current session' : 'Sign in required';
  if (deleteDesc) deleteDesc.textContent = hasUser ? 'Simulated local removal' : 'Sign in required';
}

// Simulated Delete Account Confirmation Modal
function initDeleteAccountModal() {
  if (document.getElementById('deleteAccountModal')) return;

  const modal = document.createElement('div');
  modal.id = 'deleteAccountModal';
  modal.className = 'modal-backdrop';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'deleteModalTitle');

  modal.innerHTML = `
    <div class="modal-card" style="max-width: 460px;">
      <div class="modal-header">
        <h3 id="deleteModalTitle" style="font-size: 1.15rem; color: var(--text-primary); display: flex; align-items: center; gap: 0.55rem;">
          <span style="color: var(--accent-rose); display: inline-flex;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
          </span>
          Delete Simulated Account?
        </h3>
        <button type="button" id="closeDeleteModalBtn" aria-label="Close confirmation dialog" style="background: none; border: none; color: var(--text-muted); cursor: pointer; font-size: 1.5rem; line-height: 1; min-width: 40px; min-height: 40px; display: inline-flex; align-items: center; justify-content: center;">&times;</button>
      </div>
      <div class="modal-body">
        <div id="deleteModalAccountInfo" class="delete-account-summary"></div>
        <p style="font-size: 0.9rem; line-height: 1.6; color: var(--text-secondary); margin: 0;">
          This simulated action permanently removes your account record from this browser's local storage and ends your active session. You can register a fresh account anytime via Sign Up.
        </p>
      </div>
      <div class="modal-footer">
        <button type="button" id="cancelDeleteAccountBtn" class="btn btn-secondary">Cancel</button>
        <button type="button" id="confirmDeleteAccountBtn" class="btn btn-danger">Delete Account</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const closeBtn = document.getElementById('closeDeleteModalBtn');
  const cancelBtn = document.getElementById('cancelDeleteAccountBtn');
  const confirmBtn = document.getElementById('confirmDeleteAccountBtn');

  function closeDeleteModal() {
    modal.classList.remove('open');
  }

  closeBtn.addEventListener('click', closeDeleteModal);
  cancelBtn.addEventListener('click', closeDeleteModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeDeleteModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      closeDeleteModal();
    }
  });

  confirmBtn.addEventListener('click', () => {
    if (typeof deleteCurrentAccount === 'function') {
      const result = deleteCurrentAccount();
      closeDeleteModal();
      if (result && result.ok) {
        if (typeof window.refreshNexusSessionUI === 'function') {
          window.refreshNexusSessionUI();
        }
        showToast('Simulated account deleted and session ended.', 'success');
      } else {
        showToast((result && result.reason) || 'No active account to delete.', 'error');
      }
    }
  });
}

function openDeleteAccountModal() {
  const user = requireAuthenticatedUser('delete your simulated account');
  if (!user) return;

  const modal = document.getElementById('deleteAccountModal');
  const infoBox = document.getElementById('deleteModalAccountInfo');
  if (!modal || !infoBox) return;

  infoBox.innerHTML = `
    <div style="font-weight: 700; color: var(--text-primary); font-size: 0.95rem;">${escapeNexusHtml(user.fullName || user.username)}</div>
    <div style="font-size: 0.825rem; color: var(--text-secondary); margin-top: 0.2rem;">${escapeNexusHtml(user.email || '')}${user.studentId ? ' · ' + escapeNexusHtml(user.studentId) : ''}</div>
  `;

  modal.classList.add('open');
  const cancelBtn = document.getElementById('cancelDeleteAccountBtn');
  if (cancelBtn) cancelBtn.focus();
}

function handleSessionLogout() {
  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  if (!user) {
    requireAuthenticatedUser('log out of an account');
    return;
  }
  if (typeof logoutUser === 'function') {
    logoutUser({ noReload: true });
  }
  closeSettingsDropdown();
  if (typeof window.closeMobileSidebar === 'function') {
    window.closeMobileSidebar();
  }
  if (typeof window.refreshNexusSessionUI === 'function') {
    window.refreshNexusSessionUI();
  }
  showToast('You have been logged out.', 'info');
}

// Reusable Sign-In Required Error Modal & Guard
function initAuthRequiredModal() {
  if (document.getElementById('authRequiredModal')) return;

  const modal = document.createElement('div');
  modal.id = 'authRequiredModal';
  modal.className = 'modal-backdrop';
  modal.setAttribute('role', 'alertdialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'authRequiredModalTitle');

  modal.innerHTML = `
    <div class="modal-card" style="max-width: 460px;">
      <div class="modal-header">
        <h3 id="authRequiredModalTitle" style="font-size: 1.15rem; color: var(--text-primary); display: flex; align-items: center; gap: 0.55rem;">
          <span style="color: var(--accent-rose); display: inline-flex;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
          </span>
          Sign In Required
        </h3>
        <button type="button" id="closeAuthRequiredModalBtn" aria-label="Close error dialog" style="background: none; border: none; color: var(--text-muted); cursor: pointer; font-size: 1.5rem; line-height: 1; min-width: 40px; min-height: 40px; display: inline-flex; align-items: center; justify-content: center;">&times;</button>
      </div>
      <div class="modal-body">
        <div class="alert alert-error" style="margin-bottom: 1rem;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink: 0; margin-top: 2px;"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
          <div>
            <strong>Account Needed</strong>
            <div id="authRequiredMessage" style="font-size: 0.875rem; margin-top: 2px;">You need to log in first before completing this action.</div>
          </div>
        </div>
        <p style="font-size: 0.9rem; line-height: 1.6; color: var(--text-secondary); margin: 0;">
          Please sign in with your NexusArena student account or create a free campus account to reserve passes, register squads, and manage your account.
        </p>
      </div>
      <div class="modal-footer" style="flex-wrap: wrap;">
        <button type="button" id="cancelAuthRequiredBtn" class="btn btn-secondary btn-sm">Close</button>
        <button type="button" id="authModalSignupBtn" class="btn btn-outline btn-sm">Create Account</button>
        <button type="button" id="authModalLoginBtn" class="btn btn-primary btn-sm">Sign In Now &rarr;</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const closeBtn = document.getElementById('closeAuthRequiredModalBtn');
  const cancelBtn = document.getElementById('cancelAuthRequiredBtn');
  const loginBtn = document.getElementById('authModalLoginBtn');
  const signupBtn = document.getElementById('authModalSignupBtn');

  function closeModal() {
    modal.classList.remove('open');
  }

  function rememberReturnTarget() {
    try {
      const pageFile = window.location.pathname.split('/').pop() || 'index.html';
      if (pageFile !== 'login.html' && pageFile !== 'signup.html' && pageFile !== 'forgot-password.html') {
        sessionStorage.setItem('nexus_post_login_redirect', window.location.href);
      }
    } catch (e) {}
  }

  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      closeModal();
    }
  });

  loginBtn.addEventListener('click', () => {
    rememberReturnTarget();
    closeModal();
    if (typeof window.nexusNavigate === 'function') {
      window.nexusNavigate('login.html');
    } else {
      window.location.href = 'login.html';
    }
  });

  signupBtn.addEventListener('click', () => {
    rememberReturnTarget();
    closeModal();
    if (typeof window.nexusNavigate === 'function') {
      window.nexusNavigate('signup.html');
    } else {
      window.location.href = 'signup.html';
    }
  });
}

function openAuthRequiredModal(actionDescription) {
  initAuthRequiredModal();
  const modal = document.getElementById('authRequiredModal');
  const msgEl = document.getElementById('authRequiredMessage');
  if (!modal || !msgEl) return;

  const suffix = actionDescription ? ` to ${actionDescription}` : '';
  const fullMessage = `You need to log in first${suffix}.`;
  msgEl.textContent = fullMessage;

  closeSettingsDropdown();
  if (typeof window.closeMobileSidebar === 'function') {
    window.closeMobileSidebar();
  }

  modal.classList.add('open');
  const loginBtn = document.getElementById('authModalLoginBtn');
  if (loginBtn) loginBtn.focus();
}

function requireAuthenticatedUser(actionDescription) {
  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  if (user) return user;

  const suffix = actionDescription ? ` to ${actionDescription}` : '';
  showToast(`Error: You need to log in first${suffix}.`, 'error');
  openAuthRequiredModal(actionDescription);
  return null;
}

window.openAuthRequiredModal = openAuthRequiredModal;
window.requireAuthenticatedUser = requireAuthenticatedUser;

function initProtectedActionLinks() {
  document.querySelectorAll('.event-footer a[href*="details.html"]').forEach((link) => {
    if (link.dataset.protectedBound === '1') return;
    const text = (link.textContent || '').toLowerCase();
    if (!text.includes('reserve')) return;

    link.dataset.protectedBound = '1';
    link.addEventListener('click', (e) => {
      const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
      if (!user) {
        e.preventDefault();
        e.stopPropagation();
        requireAuthenticatedUser('reserve event passes');
      }
    });
  });
}

// Display Authenticated User State in the Top Bar Contract
function initAuthHeader() {
  const authContainer = document.getElementById('headerAuth');
  if (!authContainer) return;

  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  const isAdmin = isCurrentUserAdmin();
  const currentFile = window.location.pathname.split('/').pop() || 'index.html';

  if (user) {
    const userTickets = typeof getUserTicketHistory === 'function' ? getUserTicketHistory(user) : [];
    const activeTicketCount = userTickets.filter(t => t.status !== 'Cancelled').length;
    const adminBtnHtml = isAdmin
      ? `<a href="admin.html" class="btn btn-outline btn-sm${currentFile === 'admin.html' ? ' active' : ''}" title="Manage organization events">Admin</a>`
      : '';
    const roleSuffix = isAdmin
      ? ` <span style="font-size: 0.72rem; font-weight: 700; color: var(--accent-cyan); text-transform: uppercase; letter-spacing: 0.04em;">· Officer</span>`
      : '';

    authContainer.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.55rem;">
        <a href="profile.html" class="header-profile-link${currentFile === 'profile.html' ? ' active' : ''}" title="Open Profile & Ticket History">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
          <span class="header-profile-name">${escapeNexusHtml(user.fullName || user.username)}</span>${roleSuffix}
          <span class="header-profile-tickets tabular-nums">· ${activeTicketCount} ${activeTicketCount === 1 ? 'Ticket' : 'Tickets'}</span>
        </a>
        ${adminBtnHtml}
        <button id="logoutBtn" class="btn btn-secondary btn-sm" title="Sign out of account">Sign Out</button>
      </div>
    `;

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        handleSessionLogout();
      });
    }
  } else {
    authContainer.innerHTML = `
      <a href="login.html" class="btn btn-secondary btn-sm${currentFile === 'login.html' ? ' active' : ''}">Sign In</a>
      <a href="signup.html" class="btn btn-primary btn-sm${currentFile === 'signup.html' ? ' active' : ''}">Sign Up</a>
    `;
  }
}

window.refreshNexusSessionUI = function () {
  initAuthHeader();
  renderMobileSidebarAuth();
  updateSettingsDropdownUI();
  document.dispatchEvent(new CustomEvent('nexus:session-changed'));
};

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
  let iconColor = 'var(--accent-primary)';
  if (type === 'success') {
    iconColor = 'var(--accent-emerald)';
    icon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  } else if (type === 'error') {
    iconColor = 'var(--accent-rose)';
    icon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
  } else {
    icon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
  }

  toast.innerHTML = `
    <span style="display: flex; align-items: center; flex-shrink: 0; color: ${iconColor};">${icon}</span>
    <span style="flex: 1; line-height: 1.4;">${escapeNexusHtml(message)}</span>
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
    curtain.innerHTML = `
      <div id="nexusPageRipple" class="page-transition-ripple"></div>
      <div id="nexusPageRippleRing" class="page-transition-ripple-ring"></div>
      <div class="page-transition-logo-wrap">
        <div class="page-transition-logo-badge">
          <img src="/assets/aistudio/nexusarenalogo_6cfb3c5e.png" alt="NexusArena" />
        </div>
        <div class="page-transition-logo-label">NexusArena</div>
      </div>
    `;
    document.body.appendChild(curtain);
  }

  const rippleEl = document.getElementById('nexusPageRipple');
  const ringEl = document.getElementById('nexusPageRippleRing');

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

  function sizeRipple(originX, originY) {
    const vw = window.innerWidth || 1024;
    const vh = window.innerHeight || 768;
    const x = typeof originX === 'number' && Number.isFinite(originX) ? originX : vw / 2;
    const y = typeof originY === 'number' && Number.isFinite(originY) ? originY : vh / 2;
    const maxDist = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));
    const diameter = Math.ceil(maxDist * 2.15);

    if (rippleEl) {
      rippleEl.style.left = `${x}px`;
      rippleEl.style.top = `${y}px`;
      rippleEl.style.width = `${diameter}px`;
      rippleEl.style.height = `${diameter}px`;
    }
    if (ringEl) {
      ringEl.style.left = `${x}px`;
      ringEl.style.top = `${y}px`;
      ringEl.style.width = `${diameter}px`;
      ringEl.style.height = `${diameter}px`;
    }
  }

  let isNavigating = false;
  let navTimer = null;

  function resetTransitionState() {
    isNavigating = false;
    if (navTimer) {
      clearTimeout(navTimer);
      navTimer = null;
    }
    document.documentElement.classList.remove('nexus-entering');
    const main = document.querySelector('.main-content');
    if (main) main.classList.remove('is-leaving');
    curtain.classList.remove('is-active', 'is-revealing', 'is-done');
    bar.classList.remove('is-exiting');
  }

  // Smooth arrival reveal when arriving from another page's ripple + bobbing logo transition
  let wasTransitioning = false;
  try {
    if (sessionStorage.getItem('nexus_page_transition') === '1') {
      wasTransitioning = true;
      sessionStorage.removeItem('nexus_page_transition');
    }
  } catch (e) {}

  if (wasTransitioning && !prefersReducedMotion()) {
    sizeRipple(window.innerWidth / 2, window.innerHeight / 2);
    curtain.classList.add('is-revealing');
    document.documentElement.classList.remove('nexus-entering');

    setTimeout(() => {
      curtain.classList.add('is-done');
      setTimeout(() => {
        curtain.classList.remove('is-revealing', 'is-done');
      }, 360);
    }, 220);
  } else {
    document.documentElement.classList.remove('nexus-entering');
  }

  window.nexusNavigate = function (targetUrl, origin) {
    if (!targetUrl || isNavigating) return;
    if (prefersReducedMotion()) {
      window.location.href = targetUrl;
      return;
    }

    isNavigating = true;
    closeSettingsDropdown();
    if (typeof window.closeMobileSidebar === 'function') {
      window.closeMobileSidebar();
    } else {
      const mobileNav = document.getElementById('mobileNav');
      if (mobileNav) mobileNav.classList.remove('open');
    }

    sizeRipple(origin && origin.x, origin && origin.y);

    const main = document.querySelector('.main-content');
    if (main) main.classList.add('is-leaving');
    curtain.classList.remove('is-revealing', 'is-done');
    // Force reflow so ripple animation always restarts cleanly
    void curtain.offsetWidth;
    curtain.classList.add('is-active');
    bar.classList.remove('is-entering');
    bar.classList.add('is-exiting');

    try {
      sessionStorage.setItem('nexus_page_transition', '1');
    } catch (e) {}

    navTimer = setTimeout(() => {
      window.location.href = targetUrl;
    }, 680);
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
    const rect = link.getBoundingClientRect();
    const clickX = e.clientX || (rect.left + rect.width / 2);
    const clickY = e.clientY || (rect.top + rect.height / 2);
    window.nexusNavigate(resolvedUrl.href, { x: clickX, y: clickY });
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

