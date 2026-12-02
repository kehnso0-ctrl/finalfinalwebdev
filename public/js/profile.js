/**
 * NexusArena - User Profile & Ticket History Tracker
 * Displays member identity, KPI totals, ticket reservation history, QR entry pass modal, and cancellations.
 */

let profileSearchQuery = '';
let profileStatusFilter = 'all';
let profileCategoryFilter = 'all';
let pendingCancelBookingCode = null;

document.addEventListener('DOMContentLoaded', () => {
  initProfilePage();
  bindProfileControls();
  document.addEventListener('nexus:session-changed', initProfilePage);
});

function escProfile(str) {
  return typeof escapeNexusHtml === 'function' ? escapeNexusHtml(str) : String(str || '');
}

function getMemberInitials(name) {
  const parts = String(name || 'NA').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatReservedDate(isoString) {
  if (!isoString) return 'Recorded locally';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return 'Recorded locally';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTierLabel(tier) {
  const t = String(tier || 'standard').toLowerCase();
  if (t === 'vip') return 'VIP Squad';
  if (t === 'spectator') return 'Spectator';
  return 'Standard';
}

function initProfilePage() {
  const gate = document.getElementById('profileAccessGate');
  const workspace = document.getElementById('profileWorkspace');
  if (!gate || !workspace) return;

  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  if (!user) {
    gate.style.display = 'block';
    workspace.style.display = 'none';
    return;
  }

  gate.style.display = 'none';
  workspace.style.display = 'block';

  const isAdmin = typeof isAdminUser === 'function' ? isAdminUser(user) : Boolean(user.isAdmin);
  const displayName = user.fullName || user.username || 'Campus Member';

  const avatarEl = document.getElementById('profileAvatarBadge');
  const roleKickerEl = document.getElementById('profileRoleKicker');
  const usernameEl = document.getElementById('profileUsernameMeta');
  const studentIdEl = document.getElementById('profileStudentIdMeta');
  const fullNameEl = document.getElementById('profileFullName');
  const emailEl = document.getElementById('profileEmailMeta');
  const adminLink = document.getElementById('profileAdminLink');

  if (avatarEl) avatarEl.textContent = getMemberInitials(displayName);
  if (roleKickerEl) {
    roleKickerEl.textContent = isAdmin ? 'Officer Admin' : (user.role || 'Student Member');
    roleKickerEl.className = `category-kicker ${isAdmin ? 'tech' : 'esports'}`;
  }
  if (usernameEl) usernameEl.textContent = '@' + (user.username || 'member');
  if (studentIdEl) studentIdEl.textContent = user.studentId || 'Campus ID';
  if (fullNameEl) fullNameEl.textContent = displayName;
  if (emailEl) emailEl.textContent = user.email || '';
  if (adminLink) adminLink.style.display = isAdmin ? 'inline-flex' : 'none';

  renderProfileMetricsAndTable(user);
}

function bindProfileControls() {
  const gateLoginBtn = document.getElementById('profileGateLoginBtn');
  if (gateLoginBtn) {
    gateLoginBtn.addEventListener('click', () => {
      try {
        sessionStorage.setItem('nexus_post_login_redirect', 'profile.html');
      } catch (e) {}
      window.location.href = 'login.html';
    });
  }

  const searchInput = document.getElementById('profileTicketSearch');
  const statusSelect = document.getElementById('profileStatusFilter');
  const categorySelect = document.getElementById('profileCategoryFilter');
  const clearFiltersBtn = document.getElementById('profileClearFiltersBtn');

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      profileSearchQuery = e.target.value.trim().toLowerCase();
      const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
      if (user) renderProfileMetricsAndTable(user);
    });
  }

  if (statusSelect) {
    statusSelect.addEventListener('change', (e) => {
      profileStatusFilter = e.target.value;
      const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
      if (user) renderProfileMetricsAndTable(user);
    });
  }

  if (categorySelect) {
    categorySelect.addEventListener('change', (e) => {
      profileCategoryFilter = e.target.value;
      const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
      if (user) renderProfileMetricsAndTable(user);
    });
  }

  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener('click', () => {
      profileSearchQuery = '';
      profileStatusFilter = 'all';
      profileCategoryFilter = 'all';
      if (searchInput) searchInput.value = '';
      if (statusSelect) statusSelect.value = 'all';
      if (categorySelect) categorySelect.value = 'all';
      const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
      if (user) renderProfileMetricsAndTable(user);
    });
  }

  // Pass Modal Controls
  const passModal = document.getElementById('profilePassModal');
  const closePassBtn = document.getElementById('closeProfilePassBtn');
  const donePassBtn = document.getElementById('doneProfilePassBtn');
  const closePassModal = () => passModal && passModal.classList.remove('open');

  if (closePassBtn) closePassBtn.addEventListener('click', closePassModal);
  if (donePassBtn) donePassBtn.addEventListener('click', closePassModal);
  if (passModal) {
    passModal.addEventListener('click', (e) => {
      if (e.target === passModal) closePassModal();
    });
  }

  // Cancel Ticket Modal Controls
  const cancelModal = document.getElementById('cancelTicketModal');
  const closeCancelBtn = document.getElementById('closeCancelTicketBtn');
  const keepTicketBtn = document.getElementById('keepTicketBtn');
  const confirmCancelBtn = document.getElementById('confirmCancelTicketBtn');
  const closeCancelModal = () => {
    pendingCancelBookingCode = null;
    if (cancelModal) cancelModal.classList.remove('open');
  };

  if (closeCancelBtn) closeCancelBtn.addEventListener('click', closeCancelModal);
  if (keepTicketBtn) keepTicketBtn.addEventListener('click', closeCancelModal);
  if (cancelModal) {
    cancelModal.addEventListener('click', (e) => {
      if (e.target === cancelModal) closeCancelModal();
    });
  }

  if (confirmCancelBtn) {
    confirmCancelBtn.addEventListener('click', () => {
      const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
      if (!user || !pendingCancelBookingCode || typeof cancelUserTicket !== 'function') {
        closeCancelModal();
        return;
      }

      const result = cancelUserTicket(user, pendingCancelBookingCode);
      const code = pendingCancelBookingCode;
      closeCancelModal();

      if (result.ok) {
        renderProfileMetricsAndTable(user);
        if (typeof window.refreshNexusSessionUI === 'function') {
          window.refreshNexusSessionUI();
        }
        if (typeof showToast === 'function') {
          showToast(`Reservation ${code} marked as Cancelled.`, 'info');
        }
      } else if (typeof showToast === 'function') {
        showToast(result.reason || 'Could not cancel ticket.', 'error');
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closePassModal();
      closeCancelModal();
    }
  });
}

function renderProfileMetricsAndTable(user) {
  const allTickets = typeof getUserTicketHistory === 'function' ? getUserTicketHistory(user) : [];
  const confirmedTickets = allTickets.filter((t) => t.status !== 'Cancelled');
  const totalSeats = confirmedTickets.reduce((sum, t) => sum + (Number(t.passesCount) || 1), 0);
  const totalSpend = confirmedTickets.reduce((sum, t) => sum + (Number(t.totalPaid) || 0), 0);

  const kpiTotal = document.getElementById('profileKpiTotal');
  const kpiConfirmed = document.getElementById('profileKpiConfirmed');
  const kpiSeats = document.getElementById('profileKpiSeats');
  const kpiSpend = document.getElementById('profileKpiSpend');

  if (kpiTotal) kpiTotal.textContent = String(allTickets.length);
  if (kpiConfirmed) kpiConfirmed.textContent = String(confirmedTickets.length);
  if (kpiSeats) kpiSeats.textContent = String(totalSeats);
  if (kpiSpend) kpiSpend.textContent = `$${totalSpend.toFixed(2)}`;

  const filtered = allTickets.filter((t) => {
    const matchesStatus = profileStatusFilter === 'all' || t.status === profileStatusFilter;
    const matchesCategory = profileCategoryFilter === 'all' || t.category === profileCategoryFilter;
    const haystack = `${t.bookingCode} ${t.eventTitle} ${t.eventVenue} ${t.eventDate} ${t.source}`.toLowerCase();
    const matchesSearch = !profileSearchQuery || haystack.includes(profileSearchQuery);
    return matchesStatus && matchesCategory && matchesSearch;
  });

  const countEl = document.getElementById('profileResultsCount');
  if (countEl) {
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'ticket' : 'tickets'}`;
  }

  const tableWrap = document.getElementById('profileTableWrap');
  const tbody = document.getElementById('profileTicketsTableBody');
  const noTicketsEl = document.getElementById('profileNoTicketsState');
  const emptyFilterEl = document.getElementById('profileEmptyFilterState');

  if (!tbody || !tableWrap) return;

  if (allTickets.length === 0) {
    tableWrap.style.display = 'none';
    if (noTicketsEl) noTicketsEl.style.display = 'block';
    if (emptyFilterEl) emptyFilterEl.style.display = 'none';
    tbody.innerHTML = '';
    return;
  }

  if (filtered.length === 0) {
    tableWrap.style.display = 'none';
    if (noTicketsEl) noTicketsEl.style.display = 'none';
    if (emptyFilterEl) emptyFilterEl.style.display = 'block';
    tbody.innerHTML = '';
    return;
  }

  tableWrap.style.display = 'block';
  if (noTicketsEl) noTicketsEl.style.display = 'none';
  if (emptyFilterEl) emptyFilterEl.style.display = 'none';

  tbody.innerHTML = filtered
    .map((ticket) => {
      const isCancelled = ticket.status === 'Cancelled';
      const paidVal = Number(ticket.totalPaid) || 0;
      const paidStr = paidVal === 0 ? 'Free' : `$${paidVal.toFixed(2)}`;
      const passCount = Number(ticket.passesCount) || 1;
      const detailsHref = ticket.eventId
        ? `details.html?id=${encodeURIComponent(ticket.eventId)}`
        : 'events.html';

      return `
        <tr>
          <td data-label="Booking Code">
            <div class="profile-code-val tabular-nums">${escProfile(ticket.bookingCode)}</div>
            <div class="admin-cell-sub">${escProfile(ticket.source)} · ${escProfile(formatReservedDate(ticket.reservedAt))}</div>
          </td>
          <td data-label="Event & Venue">
            <div class="admin-event-title">${escProfile(ticket.eventTitle)}</div>
            <div class="admin-event-org">${escProfile(ticket.categoryLabel || 'Campus Event')} · ${escProfile(ticket.eventVenue)}</div>
          </td>
          <td data-label="Schedule">
            <div class="admin-cell-main">${escProfile(ticket.eventDate)}</div>
            <div class="admin-cell-sub">${escProfile(ticket.eventTime)}</div>
          </td>
          <td class="num-col" data-label="Tier & Passes">
            <div class="admin-cell-main">${escProfile(formatTierLabel(ticket.tier))}</div>
            <div class="admin-cell-sub tabular-nums">${passCount} ${passCount === 1 ? 'Pass' : 'Passes'}</div>
          </td>
          <td class="num-col tabular-nums" data-label="Total Paid">
            <span class="admin-fee-val${paidVal === 0 ? ' is-free' : ''}">${paidStr}</span>
          </td>
          <td data-label="Status">
            <span class="ticket-status-text ${isCancelled ? 'is-cancelled' : 'is-confirmed'}">
              ${isCancelled ? 'Cancelled' : 'Confirmed'}
            </span>
          </td>
          <td class="actions-col" data-label="Actions">
            <div class="admin-row-actions">
              <button type="button" class="btn btn-primary btn-sm profile-view-pass-btn" data-code="${escProfile(ticket.bookingCode)}">
                View Pass
              </button>
              <a href="${detailsHref}" class="btn btn-secondary btn-sm">Event</a>
              ${
                isCancelled
                  ? ''
                  : `<button type="button" class="btn btn-danger-outline btn-sm profile-cancel-btn" data-code="${escProfile(ticket.bookingCode)}">Cancel</button>`
              }
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('.profile-view-pass-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const code = btn.getAttribute('data-code');
      const ticket = allTickets.find((t) => t.bookingCode === code);
      if (ticket) openProfilePassModal(user, ticket);
    });
  });

  tbody.querySelectorAll('.profile-cancel-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const code = btn.getAttribute('data-code');
      const ticket = allTickets.find((t) => t.bookingCode === code);
      if (ticket) openCancelTicketModal(ticket);
    });
  });
}

function openProfilePassModal(user, ticket) {
  const modal = document.getElementById('profilePassModal');
  const body = document.getElementById('profilePassModalBody');
  const eventLink = document.getElementById('profilePassEventLink');
  if (!modal || !body) return;

  const isCancelled = ticket.status === 'Cancelled';
  const paidVal = Number(ticket.totalPaid) || 0;
  const paidStr = paidVal === 0 ? '$0.00 (Free)' : `$${paidVal.toFixed(2)}`;
  const addons = [];
  if (ticket.jerseyAddon) addons.push('Esports Jersey');
  if (ticket.certAddon) addons.push('Printed Certificate');
  if (ticket.studentDiscount) addons.push('15% Student Discount');

  if (eventLink) {
    eventLink.href = ticket.eventId
      ? `details.html?id=${encodeURIComponent(ticket.eventId)}`
      : 'events.html';
  }

  body.innerHTML = `
    <div class="ticket-pass">
      <div style="text-align: center; margin-bottom: 1rem;">
        <div style="font-size: 0.75rem; text-transform: uppercase; color: ${isCancelled ? 'var(--accent-rose)' : 'var(--accent-cyan)'}; font-weight: 700; letter-spacing: 0.1em;">
          ${isCancelled ? 'Cancelled Reservation Record' : 'Simulated Campus Entry Pass'}
        </div>
        <h4 style="font-size: 1.25rem; margin-top: 0.25rem;">${escProfile(ticket.eventTitle)}</h4>
        <div style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 0.25rem;">
          ${escProfile(ticket.eventDate)} · ${escProfile(ticket.eventTime)}
        </div>
        <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.15rem;">
          ${escProfile(ticket.eventVenue)}
        </div>
      </div>

      <div class="ticket-qr" style="${isCancelled ? 'opacity: 0.45;' : ''}">
        <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
          <rect width="100" height="100" fill="white"/>
          <rect x="10" y="10" width="24" height="24" fill="black"/>
          <rect x="14" y="14" width="16" height="16" fill="white"/>
          <rect x="18" y="18" width="8" height="8" fill="black"/>
          <rect x="66" y="10" width="24" height="24" fill="black"/>
          <rect x="70" y="14" width="16" height="16" fill="white"/>
          <rect x="74" y="18" width="8" height="8" fill="black"/>
          <rect x="10" y="66" width="24" height="24" fill="black"/>
          <rect x="14" y="70" width="16" height="16" fill="white"/>
          <rect x="18" y="74" width="8" height="8" fill="black"/>
          <rect x="42" y="12" width="6" height="6" fill="black"/>
          <rect x="52" y="18" width="6" height="6" fill="black"/>
          <rect x="42" y="42" width="16" height="16" fill="black"/>
          <rect x="46" y="46" width="8" height="8" fill="white"/>
          <rect x="66" y="42" width="6" height="6" fill="black"/>
          <rect x="78" y="48" width="8" height="8" fill="black"/>
          <rect x="42" y="66" width="6" height="6" fill="black"/>
          <rect x="52" y="72" width="8" height="8" fill="black"/>
          <rect x="72" y="72" width="14" height="14" fill="black"/>
        </svg>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; font-size: 0.8rem; border-top: 1px solid var(--border-subtle); padding-top: 0.75rem;">
        <div>
          <span style="color: var(--text-muted); display: block;">Primary Registrant:</span>
          <strong style="color: var(--text-primary);">${escProfile(user.fullName || user.username)}</strong>
        </div>
        <div>
          <span style="color: var(--text-muted); display: block;">Booking Code:</span>
          <strong class="tabular-nums" style="color: var(--accent-amber);">${escProfile(ticket.bookingCode)}</strong>
        </div>
        <div>
          <span style="color: var(--text-muted); display: block;">Squad / Passes:</span>
          <strong class="tabular-nums" style="color: var(--text-primary);">${Number(ticket.passesCount) || 1} Pass(es) · ${escProfile(formatTierLabel(ticket.tier))}</strong>
        </div>
        <div>
          <span style="color: var(--text-muted); display: block;">Status:</span>
          <strong style="color: ${isCancelled ? 'var(--accent-rose)' : 'var(--accent-emerald)'};">${escProfile(ticket.status)}</strong>
        </div>
        <div>
          <span style="color: var(--text-muted); display: block;">Options &amp; Perks:</span>
          <strong style="color: var(--text-primary);">${escProfile(addons.length ? addons.join(', ') : 'Standard Admission')}</strong>
        </div>
        <div>
          <span style="color: var(--text-muted); display: block;">Total Simulated Paid:</span>
          <strong class="tabular-nums" style="color: var(--accent-emerald); font-size: 0.95rem;">${escProfile(paidStr)}</strong>
        </div>
      </div>
    </div>
  `;

  modal.classList.add('open');
}

function openCancelTicketModal(ticket) {
  const modal = document.getElementById('cancelTicketModal');
  const summary = document.getElementById('cancelTicketSummary');
  if (!modal) return;

  pendingCancelBookingCode = ticket.bookingCode;
  if (summary) {
    summary.innerHTML = `
      <div class="delete-account-name">${escProfile(ticket.eventTitle)}</div>
      <div class="delete-account-meta tabular-nums">${escProfile(ticket.bookingCode)} · ${Number(ticket.passesCount) || 1} Pass(es) · ${escProfile(ticket.eventDate)}</div>
    `;
  }

  modal.classList.add('open');
}
