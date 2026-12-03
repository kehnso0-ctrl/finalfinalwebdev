/**
 * NexusArena - Officer Admin Dashboard JavaScript
 * Handles Officer Role Enforcement, Org Event Creation, Editing, Deletion,
 * Schedule Timeline Builder, and Live Catalog Synchronization
 */

(function () {
  let adminSearchQuery = '';
  let adminCategoryFilter = 'all';
  let pendingDeleteEventId = null;

  document.addEventListener('DOMContentLoaded', () => {
    initAdminDashboard();
    document.addEventListener('nexus:session-changed', renderAccessState);
  });

  function esc(val) {
    if (typeof escapeNexusHtml === 'function') return escapeNexusHtml(val);
    return String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getVerifiedAdminUser() {
    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    if (!user) return { user: null, isAdmin: false };
    const isAdmin = typeof isAdminUser === 'function' ? isAdminUser(user) : Boolean(user.isAdmin);
    return { user, isAdmin };
  }

  function initAdminDashboard() {
    bindGateHandlers();
    bindToolbarHandlers();
    bindEditorModalHandlers();
    bindDeleteModalHandlers();
    bindResetModalHandlers();
    renderAccessState();
  }

  function renderAccessState() {
    const gate = document.getElementById('adminAccessGate');
    const workspace = document.getElementById('adminWorkspace');
    const gateTitle = document.getElementById('adminGateTitle');
    const gateDesc = document.getElementById('adminGateDescription');
    const gateNotice = document.getElementById('adminGateUserNotice');
    const gateNoticeText = document.getElementById('adminGateUserNoticeText');
    const gateLoginBtn = document.getElementById('adminGateLoginBtn');
    const identityEl = document.getElementById('adminOfficerIdentity');

    const { user, isAdmin } = getVerifiedAdminUser();

    if (user && isAdmin) {
      if (gate) gate.style.display = 'none';
      if (workspace) workspace.style.display = 'block';
      if (identityEl) {
        identityEl.textContent = `${user.fullName || user.username} (${user.role || 'Officer Admin'})`;
      }
      renderKpis();
      renderAdminEventsTable();
      return;
    }

    if (workspace) workspace.style.display = 'none';
    if (gate) gate.style.display = 'block';

    if (user && !isAdmin) {
      if (gateTitle) gateTitle.textContent = 'Officer Role Required';
      if (gateDesc) {
        gateDesc.textContent =
          'Your current student account has member-level permissions for reserving event passes. Only organization officers and admins can create or modify events.';
      }
      if (gateNotice && gateNoticeText) {
        gateNotice.style.display = 'flex';
        gateNoticeText.innerHTML = `Signed in as <strong>${esc(user.fullName || user.username)}</strong> (${esc(user.email || '')} · Normal User). Use an Officer / Admin account to access event management.`;
      }
      if (gateLoginBtn) {
        gateLoginBtn.textContent = 'Switch to Officer / Admin Account →';
      }
    } else {
      if (gateTitle) gateTitle.textContent = 'Officer Sign In Required';
      if (gateDesc) {
        gateDesc.textContent =
          'Only authorized student organization officers and administrators can add, edit, or manage campus events. Sign in with an officer account to unlock this console.';
      }
      if (gateNotice) gateNotice.style.display = 'none';
      if (gateLoginBtn) {
        gateLoginBtn.textContent = 'Sign In as Officer / Admin →';
      }
    }
  }

  function bindGateHandlers() {
    const gateLoginBtn = document.getElementById('adminGateLoginBtn');
    if (!gateLoginBtn) return;

    gateLoginBtn.addEventListener('click', () => {
      try {
        sessionStorage.setItem('nexus_post_login_redirect', window.location.href);
      } catch (e) {}

      if (typeof window.nexusNavigate === 'function') {
        window.nexusNavigate('login.html');
      } else {
        window.location.href = 'login.html';
      }
    });
  }

  function bindToolbarHandlers() {
    const searchInput = document.getElementById('adminEventSearch');
    const categorySelect = document.getElementById('adminCategoryFilter');
    const newBtn = document.getElementById('adminNewEventBtn');
    const emptyCreateBtn = document.getElementById('adminEmptyCreateBtn');
    const clearFilterBtn = document.getElementById('adminClearFilterBtn');

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        adminSearchQuery = e.target.value.trim().toLowerCase();
        renderAdminEventsTable();
      });
    }

    if (categorySelect) {
      categorySelect.addEventListener('change', (e) => {
        adminCategoryFilter = e.target.value;
        renderAdminEventsTable();
      });
    }

    if (newBtn) {
      newBtn.addEventListener('click', () => openEventEditor(null));
    }
    if (emptyCreateBtn) {
      emptyCreateBtn.addEventListener('click', () => openEventEditor(null));
    }
    if (clearFilterBtn) {
      clearFilterBtn.addEventListener('click', () => {
        adminSearchQuery = '';
        adminCategoryFilter = 'all';
        if (searchInput) searchInput.value = '';
        if (categorySelect) categorySelect.value = 'all';
        renderAdminEventsTable();
      });
    }
  }

  function renderKpis() {
    const events = typeof getEvents === 'function' ? getEvents() : CAMPUS_EVENTS;
    let totalOpen = 0;
    let totalBooked = 0;
    let freeCount = 0;

    events.forEach((ev) => {
      const total = Number(ev.slotsTotal) || 0;
      const booked = Number(ev.slotsBooked) || 0;
      totalOpen += Math.max(0, total - booked);
      totalBooked += booked;
      if (Number(ev.feePerPerson) === 0) freeCount++;
    });

    const elTotal = document.getElementById('kpiTotalEvents');
    const elOpen = document.getElementById('kpiOpenSlots');
    const elBooked = document.getElementById('kpiBookedSlots');
    const elFree = document.getElementById('kpiFreeEvents');

    if (elTotal) elTotal.textContent = String(events.length);
    if (elOpen) elOpen.textContent = totalOpen.toLocaleString('en-US');
    if (elBooked) elBooked.textContent = totalBooked.toLocaleString('en-US');
    if (elFree) elFree.textContent = String(freeCount);
  }

  function getFilteredAdminEvents() {
    const events = typeof getEvents === 'function' ? getEvents() : CAMPUS_EVENTS;
    return events.filter((ev) => {
      const matchesCat = adminCategoryFilter === 'all' || ev.category === adminCategoryFilter;
      const matchesQuery =
        !adminSearchQuery ||
        (ev.title || '').toLowerCase().includes(adminSearchQuery) ||
        (ev.organizer || '').toLowerCase().includes(adminSearchQuery) ||
        (ev.venue || '').toLowerCase().includes(adminSearchQuery) ||
        (ev.date || '').toLowerCase().includes(adminSearchQuery) ||
        (ev.categoryLabel || '').toLowerCase().includes(adminSearchQuery);
      return matchesCat && matchesQuery;
    });
  }

  function renderAdminEventsTable() {
    const tbody = document.getElementById('adminEventsTableBody');
    const emptyState = document.getElementById('adminEmptyState');
    const tableWrap = document.querySelector('.admin-table-wrap');
    const countEl = document.getElementById('adminResultsCount');
    if (!tbody) return;

    const filtered = getFilteredAdminEvents();
    const totalCount = (typeof getEvents === 'function' ? getEvents() : CAMPUS_EVENTS).length;

    if (countEl) {
      countEl.textContent = `${filtered.length} of ${totalCount} event${totalCount === 1 ? '' : 's'}`;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      if (tableWrap) tableWrap.style.display = 'none';
      if (emptyState) emptyState.style.display = 'block';
      return;
    }

    if (tableWrap) tableWrap.style.display = 'block';
    if (emptyState) emptyState.style.display = 'none';

    tbody.innerHTML = filtered
      .map((ev) => {
        const fee = Number(ev.feePerPerson) || 0;
        const feeStr = fee === 0 ? 'FREE' : `₱${fee.toFixed(0)}`;
        const minTeam = Number(ev.teamSizeMin) || 1;
        const maxTeam = Number(ev.teamSizeMax) || minTeam;
        const squadStr = minTeam === maxTeam ? `${minTeam}` : `${minTeam}–${maxTeam}`;
        const totalSlots = Math.max(1, Number(ev.slotsTotal) || 1);
        const bookedSlots = Math.max(0, Number(ev.slotsBooked) || 0);
        const openSlots = Math.max(0, totalSlots - bookedSlots);
        const fillRatio = bookedSlots / totalSlots;

        let capClass = 'status-open';
        if (openSlots === 0) capClass = 'status-full';
        else if (fillRatio >= 0.75) capClass = 'status-warn';

        return `
          <tr data-event-id="${esc(ev.id)}">
            <td data-label="Event">
              <div class="admin-event-cell">
                <img
                  src="${esc(ev.image || '/assets/images/event_valorant.jpg')}"
                  alt=""
                  class="admin-event-thumb"
                  onerror="this.src='/assets/images/hero_navy_esports_arena_1796009975609.jpg';"
                />
                <div class="admin-event-meta">
                  <div class="admin-event-title">${esc(ev.title)}</div>
                  <div class="admin-event-org">${esc(ev.organizer)}</div>
                </div>
              </div>
            </td>
            <td data-label="Schedule">
              <div class="metadata-row" style="margin-bottom: 0.2rem;">
                <span class="category-kicker ${esc(ev.category || 'esports')}">${esc(ev.categoryLabel || 'Campus Event')}</span>
              </div>
              <div class="admin-cell-main">${esc(ev.date)}</div>
              <div class="admin-cell-sub">${esc(ev.venue)}</div>
            </td>
            <td data-label="Fee" class="num-col tabular-nums">
              <span class="admin-fee-val${fee === 0 ? ' is-free' : ''}">${feeStr}</span>
            </td>
            <td data-label="Squad Size" class="num-col tabular-nums">
              ${squadStr}
            </td>
            <td data-label="Capacity" class="num-col tabular-nums">
              <div class="admin-cap-val ${capClass}">${bookedSlots} / ${totalSlots}</div>
              <div class="admin-cell-sub">${openSlots} open</div>
            </td>
            <td data-label="Actions" class="actions-col">
              <div class="admin-row-actions">
                <a href="details.html?id=${encodeURIComponent(ev.id)}" class="btn btn-secondary btn-sm">View</a>
                <button type="button" class="btn btn-outline btn-sm admin-edit-btn" data-edit-id="${esc(ev.id)}">Edit</button>
                <button type="button" class="btn btn-danger-outline btn-sm admin-delete-btn" data-delete-id="${esc(ev.id)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('.admin-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        openEventEditor(btn.getAttribute('data-edit-id'));
      });
    });

    tbody.querySelectorAll('.admin-delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        openDeleteEventModal(btn.getAttribute('data-delete-id'));
      });
    });
  }

  const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ];

  function populateDateDropdownBase() {
    const monthEl = document.getElementById('editorDateMonth');
    const yearEl = document.getElementById('editorDateYear');
    if (monthEl && monthEl.options.length === 0) {
      monthEl.innerHTML = MONTH_NAMES.map((m) => `<option value="${m}">${m}</option>`).join('');
    }
    if (yearEl && yearEl.options.length === 0) {
      const currentYear = new Date().getFullYear();
      const startYear = Math.min(2026, currentYear);
      const endYear = Math.max(2030, currentYear + 4);
      const years = [];
      for (let y = startYear; y <= endYear; y++) {
        years.push(`<option value="${y}">${y}</option>`);
      }
      yearEl.innerHTML = years.join('');
    }
  }

  function ensureYearOption(yearVal) {
    const yearEl = document.getElementById('editorDateYear');
    if (!yearEl || !yearVal) return;
    const strYear = String(yearVal);
    const exists = Array.from(yearEl.options).some((opt) => opt.value === strYear);
    if (!exists) {
      const opt = document.createElement('option');
      opt.value = strYear;
      opt.textContent = strYear;
      yearEl.appendChild(opt);
      const sorted = Array.from(yearEl.options).sort((a, b) => Number(a.value) - Number(b.value));
      yearEl.innerHTML = '';
      sorted.forEach((o) => yearEl.appendChild(o));
    }
  }

  function getDaysInMonth(monthName, yearNum) {
    const monthIdx = MONTH_NAMES.indexOf(monthName);
    const validIdx = monthIdx >= 0 ? monthIdx : 0;
    const validYear = Number(yearNum) || new Date().getFullYear();
    return new Date(validYear, validIdx + 1, 0).getDate();
  }

  function populateDayOptions(desiredStartDay, desiredEndDay) {
    const monthEl = document.getElementById('editorDateMonth');
    const dayEl = document.getElementById('editorDateDay');
    const yearEl = document.getElementById('editorDateYear');
    const endDayEl = document.getElementById('editorDateEndDay');
    if (!monthEl || !dayEl || !yearEl) return;

    const maxDays = getDaysInMonth(monthEl.value, yearEl.value);
    const prevDay = desiredStartDay !== undefined ? Number(desiredStartDay) : Number(dayEl.value) || 1;
    const clampedDay = Math.min(Math.max(1, prevDay), maxDays);

    let dayHtml = '';
    for (let d = 1; d <= maxDays; d++) {
      dayHtml += `<option value="${d}">${d}</option>`;
    }
    dayEl.innerHTML = dayHtml;
    dayEl.value = String(clampedDay);

    if (endDayEl) {
      const prevEnd = desiredEndDay !== undefined ? String(desiredEndDay || '') : endDayEl.value;
      let endHtml = '<option value="">Single-day event</option>';
      for (let d = clampedDay + 1; d <= maxDays; d++) {
        endHtml += `<option value="${d}">Through ${monthEl.value.slice(0, 3)} ${d}</option>`;
      }
      endDayEl.innerHTML = endHtml;
      if (prevEnd && Number(prevEnd) > clampedDay && Number(prevEnd) <= maxDays) {
        endDayEl.value = String(Number(prevEnd));
      } else {
        endDayEl.value = '';
      }
    }
  }

  function syncDateDropdownsToHidden() {
    const monthEl = document.getElementById('editorDateMonth');
    const dayEl = document.getElementById('editorDateDay');
    const yearEl = document.getElementById('editorDateYear');
    const endDayEl = document.getElementById('editorDateEndDay');
    const hiddenEl = document.getElementById('editorDate');
    const previewEl = document.getElementById('editorDatePreview');
    if (!monthEl || !dayEl || !yearEl || !hiddenEl) return '';

    const month = monthEl.value || MONTH_NAMES[0];
    const day = dayEl.value || '1';
    const year = yearEl.value || String(new Date().getFullYear());
    const endDay = endDayEl && endDayEl.value ? endDayEl.value : '';

    const formatted = endDay ? `${month} ${day}-${endDay}, ${year}` : `${month} ${day}, ${year}`;
    hiddenEl.value = formatted;
    if (previewEl) {
      previewEl.textContent = `Formatted date: ${formatted}`;
    }
    return formatted;
  }

  function parseDateIntoDropdowns(dateStr) {
    populateDateDropdownBase();
    const monthEl = document.getElementById('editorDateMonth');
    const yearEl = document.getElementById('editorDateYear');
    if (!monthEl || !yearEl) return;

    const fallbackDate = new Date(Date.now() + 14 * 86400000);
    let monthName = MONTH_NAMES[fallbackDate.getMonth()];
    let startDay = fallbackDate.getDate();
    let endDay = '';
    let yearVal = fallbackDate.getFullYear();

    const trimmed = String(dateStr || '').trim();
    if (trimmed) {
      // Match "Month DD-DD, YYYY" or "Month DD, YYYY"
      const textMatch = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?,?\s*(\d{4})$/);
      // Match "YYYY-MM-DD"
      const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

      if (textMatch) {
        const rawMonth = textMatch[1].toLowerCase();
        const foundMonth = MONTH_NAMES.find((m) => m.toLowerCase().startsWith(rawMonth.slice(0, 3)));
        if (foundMonth) monthName = foundMonth;
        startDay = parseInt(textMatch[2], 10) || startDay;
        if (textMatch[3]) endDay = parseInt(textMatch[3], 10) || '';
        yearVal = parseInt(textMatch[4], 10) || yearVal;
      } else if (isoMatch) {
        yearVal = parseInt(isoMatch[1], 10) || yearVal;
        const mIdx = (parseInt(isoMatch[2], 10) || 1) - 1;
        monthName = MONTH_NAMES[Math.min(11, Math.max(0, mIdx))];
        startDay = parseInt(isoMatch[3], 10) || startDay;
      }
    }

    ensureYearOption(yearVal);
    monthEl.value = monthName;
    yearEl.value = String(yearVal);
    populateDayOptions(startDay, endDay);
    syncDateDropdownsToHidden();
  }

  function updateThumbnailPreview(src, statusText, isCustomUpload) {
    const previewImg = document.getElementById('editorImagePreview');
    const resetBtn = document.getElementById('editorResetPhotoBtn');
    const statusEl = document.getElementById('editorPhotoStatus');
    const container = document.getElementById('editorImagePresets');
    const finalSrc = (src || '').trim() || '/assets/images/event_valorant.jpg';

    if (previewImg) {
      previewImg.onerror = function () {
        this.onerror = null;
        this.src = '/assets/images/hero_navy_esports_arena_1796009975609.jpg';
      };
      previewImg.src = finalSrc;
    }

    if (resetBtn) {
      resetBtn.style.display = isCustomUpload ? 'inline-flex' : 'none';
    }

    if (statusEl && typeof statusText === 'string') {
      statusEl.textContent = statusText;
    }

    if (container) {
      container.querySelectorAll('.admin-preset-btn').forEach((btn) => {
        btn.classList.toggle('is-selected', btn.getAttribute('data-preset-url') === finalSrc);
      });
    }
  }

  function readUploadedThumbnailFile(file) {
    if (!file) return;
    if (!file.type || !file.type.startsWith('image/')) {
      if (typeof showToast === 'function') showToast('Please choose an image file (JPG, PNG, or WebP).', 'error');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      if (typeof showToast === 'function') showToast('Please select an image smaller than 8 MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = function (loadEvt) {
      const rawDataUrl = loadEvt.target && loadEvt.target.result;
      if (!rawDataUrl) return;

      const img = new Image();
      img.onload = function () {
        const maxWidth = 960;
        const maxHeight = 600;
        let width = img.naturalWidth || img.width || 800;
        let height = img.naturalHeight || img.height || 450;

        const scale = Math.min(1, maxWidth / width, maxHeight / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        let finalDataUrl = rawDataUrl;

        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          finalDataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }

        const urlInput = document.getElementById('editorImageUrl');
        if (urlInput) urlInput.value = finalDataUrl;
        updateThumbnailPreview(finalDataUrl, `Uploaded file: ${file.name}`, true);
        if (typeof showToast === 'function') showToast(`Thumbnail "${file.name}" ready.`, 'success');
      };
      img.onerror = function () {
        if (typeof showToast === 'function') showToast('Could not read the selected image file.', 'error');
      };
      img.src = rawDataUrl;
    };
    reader.onerror = function () {
      if (typeof showToast === 'function') showToast('Failed to load selected photo file.', 'error');
    };
    reader.readAsDataURL(file);
  }

  // Image Presets & Schedule Timeline Builder inside Editor Modal
  function renderImagePresets(selectedUrl) {
    const container = document.getElementById('editorImagePresets');
    const urlInput = document.getElementById('editorImageUrl');
    const fileInput = document.getElementById('editorImageFileInput');
    if (!container) return;

    const presets =
      typeof NEXUS_EVENT_IMAGE_PRESETS !== 'undefined'
        ? NEXUS_EVENT_IMAGE_PRESETS
        : [
            { label: 'Esports Arena Stage', url: '/assets/images/event_valorant.jpg' },
            { label: 'Navy Collegiate Arena', url: '/assets/images/hero_navy_esports_arena_1796009975609.jpg' },
            { label: 'Tech Hackathon Lab', url: '/assets/images/event_hackathon.jpg' },
            { label: 'Cyber Defense Auditorium', url: '/assets/images/event_cyber.jpg' }
          ];

    const activeUrl = selectedUrl || presets[0].url;
    if (urlInput) urlInput.value = activeUrl;
    if (fileInput) fileInput.value = '';

    const isDataUpload = activeUrl.startsWith('data:image/');
    updateThumbnailPreview(
      activeUrl,
      isDataUpload
        ? 'Using uploaded custom event thumbnail.'
        : 'Choose a preset above or upload a custom photo file (JPG, PNG, WebP).',
      isDataUpload
    );

    container.innerHTML = presets
      .map((p) => {
        const isSelected = p.url === activeUrl;
        return `
          <button type="button" class="admin-preset-btn${isSelected ? ' is-selected' : ''}" data-preset-url="${esc(p.url)}">
            <img src="${esc(p.url)}" alt="${esc(p.label)}" />
            <span>${esc(p.label)}</span>
          </button>
        `;
      })
      .join('');

    container.querySelectorAll('.admin-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = btn.getAttribute('data-preset-url');
        if (urlInput) urlInput.value = chosen;
        if (fileInput) fileInput.value = '';
        updateThumbnailPreview(chosen, 'Selected campus preset visual.', false);
      });
    });
  }

  function addScheduleRow(item) {
    const container = document.getElementById('editorScheduleRows');
    if (!container) return;

    const row = document.createElement('div');
    row.className = 'admin-schedule-row';
    row.innerHTML = `
      <input type="text" class="form-input schedule-time-input" placeholder="Time (e.g. 10:00 AM)" value="${esc((item && item.time) || '')}" />
      <input type="text" class="form-input schedule-title-input" placeholder="Session Title" value="${esc((item && item.title) || '')}" />
      <input type="text" class="form-input schedule-desc-input" placeholder="Brief description" value="${esc((item && item.desc) || '')}" />
      <button type="button" class="btn btn-danger-outline btn-sm remove-schedule-row-btn" aria-label="Remove session">&times;</button>
    `;

    row.querySelector('.remove-schedule-row-btn').addEventListener('click', () => {
      if (container.children.length > 1) {
        row.remove();
      } else {
        row.querySelector('.schedule-time-input').value = '';
        row.querySelector('.schedule-title-input').value = '';
        row.querySelector('.schedule-desc-input').value = '';
      }
    });

    container.appendChild(row);
  }

  function openEventEditor(eventId) {
    const { user, isAdmin } = getVerifiedAdminUser();
    if (!user || !isAdmin) {
      if (typeof showToast === 'function') showToast('Officer credentials required to edit events.', 'error');
      return;
    }

    const modal = document.getElementById('eventEditorModal');
    const titleEl = document.getElementById('eventEditorModalTitle');
    const eyebrowEl = document.getElementById('eventEditorEyebrow');
    const errorBox = document.getElementById('editorFormError');
    const saveBtn = document.getElementById('saveEventBtn');
    const scheduleRowsEl = document.getElementById('editorScheduleRows');
    if (!modal) return;

    if (errorBox) errorBox.style.display = 'none';

    const existing = eventId && typeof getEvents === 'function'
      ? getEvents().find((e) => e.id === eventId)
      : null;

    document.getElementById('editorEventId').value = existing ? existing.id : '';

    if (existing) {
      if (eyebrowEl) eyebrowEl.innerHTML = `<span class="category-kicker ${esc(existing.category)}">Editing Org Event</span>`;
      if (titleEl) titleEl.textContent = `Edit: ${existing.title}`;
      if (saveBtn) saveBtn.textContent = 'Save Event Changes';

      document.getElementById('editorTitle').value = existing.title || '';
      document.getElementById('editorCategory').value = existing.category || 'esports';
      document.getElementById('editorCategoryLabel').value = existing.categoryLabel || '';
      parseDateIntoDropdowns(existing.date || '');
      document.getElementById('editorTime').value = existing.time || '';
      document.getElementById('editorVenue').value = existing.venue || '';
      document.getElementById('editorOrganizer').value = existing.organizer || '';
      document.getElementById('editorFee').value = String(Number(existing.feePerPerson) || 0);
      document.getElementById('editorTeamMin').value = String(Number(existing.teamSizeMin) || 1);
      document.getElementById('editorTeamMax').value = String(Number(existing.teamSizeMax) || 1);
      document.getElementById('editorSlotsTotal').value = String(Number(existing.slotsTotal) || 16);
      document.getElementById('editorSlotsBooked').value = String(Number(existing.slotsBooked) || 0);
      document.getElementById('editorShortDesc').value = existing.shortDesc || '';
      document.getElementById('editorFullDesc').value = existing.fullDesc || '';
      document.getElementById('editorPrizes').value = existing.prizes || '';
      document.getElementById('editorRules').value = Array.isArray(existing.rules)
        ? existing.rules.join('\n')
        : '';

      renderImagePresets(existing.image);

      if (scheduleRowsEl) {
        scheduleRowsEl.innerHTML = '';
        const sched = Array.isArray(existing.schedule) && existing.schedule.length > 0
          ? existing.schedule
          : [{ time: 'Check-In', title: 'Registration & Check-In', desc: 'Student ID check at venue desk.' }];
        sched.forEach((item) => addScheduleRow(item));
      }
    } else {
      if (eyebrowEl) eyebrowEl.innerHTML = '<span class="category-kicker tech">New Org Event</span>';
      if (titleEl) titleEl.textContent = 'Add New Organization Event';
      if (saveBtn) saveBtn.textContent = 'Publish Organization Event';

      document.getElementById('editorTitle').value = '';
      document.getElementById('editorCategory').value = 'esports';
      document.getElementById('editorCategoryLabel').value = 'Esports Tournament';
      parseDateIntoDropdowns('');
      document.getElementById('editorTime').value = '1:00 PM - 7:00 PM EST';
      document.getElementById('editorVenue').value = 'Main Campus Arena & Esports Complex';
      document.getElementById('editorOrganizer').value = user.role || 'University Student Organization';
      document.getElementById('editorFee').value = '10';
      document.getElementById('editorTeamMin').value = '1';
      document.getElementById('editorTeamMax').value = '5';
      document.getElementById('editorSlotsTotal').value = '32';
      document.getElementById('editorSlotsBooked').value = '0';
      document.getElementById('editorShortDesc').value = '';
      document.getElementById('editorFullDesc').value = '';
      document.getElementById('editorPrizes').value = '₱1,000 Prize Pool + Organization Trophy';
      document.getElementById('editorRules').value =
        'All participants must present a valid university student ID.\nCheck-in opens 30 minutes before the event starts.';

      renderImagePresets('/assets/images/event_valorant.jpg');

      if (scheduleRowsEl) {
        scheduleRowsEl.innerHTML = '';
        addScheduleRow({
          time: '12:30 PM',
          title: 'Participant Check-In',
          desc: 'Student ID verification and team roster check.'
        });
        addScheduleRow({
          time: '01:00 PM',
          title: 'Main Program & Competition',
          desc: 'Opening briefing followed by scheduled rounds.'
        });
      }
    }

    modal.classList.add('open');
    const firstInput = document.getElementById('editorTitle');
    if (firstInput) firstInput.focus();
  }

  function closeEventEditor() {
    const modal = document.getElementById('eventEditorModal');
    if (modal) modal.classList.remove('open');
  }

  function bindEditorModalHandlers() {
    const modal = document.getElementById('eventEditorModal');
    const closeBtn = document.getElementById('closeEditorModalBtn');
    const cancelBtn = document.getElementById('cancelEditorBtn');
    const form = document.getElementById('adminEventForm');
    const categorySelect = document.getElementById('editorCategory');
    const categoryLabelInput = document.getElementById('editorCategoryLabel');
    const addSchedBtn = document.getElementById('addScheduleRowBtn');
    const monthEl = document.getElementById('editorDateMonth');
    const dayEl = document.getElementById('editorDateDay');
    const yearEl = document.getElementById('editorDateYear');
    const endDayEl = document.getElementById('editorDateEndDay');
    const uploadPhotoBtn = document.getElementById('editorUploadPhotoBtn');
    const resetPhotoBtn = document.getElementById('editorResetPhotoBtn');
    const imageFileInput = document.getElementById('editorImageFileInput');
    const imageUrlInput = document.getElementById('editorImageUrl');

    populateDateDropdownBase();

    if (closeBtn) closeBtn.addEventListener('click', closeEventEditor);
    if (cancelBtn) cancelBtn.addEventListener('click', closeEventEditor);

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeEventEditor();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal && modal.classList.contains('open')) {
        closeEventEditor();
      }
    });

    if (monthEl) {
      monthEl.addEventListener('change', () => {
        populateDayOptions();
        syncDateDropdownsToHidden();
      });
    }
    if (yearEl) {
      yearEl.addEventListener('change', () => {
        populateDayOptions();
        syncDateDropdownsToHidden();
      });
    }
    if (dayEl) {
      dayEl.addEventListener('change', () => {
        populateDayOptions(dayEl.value, endDayEl ? endDayEl.value : '');
        syncDateDropdownsToHidden();
      });
    }
    if (endDayEl) {
      endDayEl.addEventListener('change', syncDateDropdownsToHidden);
    }

    if (uploadPhotoBtn && imageFileInput) {
      uploadPhotoBtn.addEventListener('click', () => {
        imageFileInput.click();
      });
      imageFileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) readUploadedThumbnailFile(file);
      });
    }

    if (resetPhotoBtn && imageUrlInput) {
      resetPhotoBtn.addEventListener('click', () => {
        const defaultUrl = '/assets/images/event_valorant.jpg';
        imageUrlInput.value = defaultUrl;
        if (imageFileInput) imageFileInput.value = '';
        updateThumbnailPreview(defaultUrl, 'Upload cleared. Using campus preset visual.', false);
      });
    }

    if (imageUrlInput) {
      imageUrlInput.addEventListener('input', () => {
        const val = imageUrlInput.value.trim();
        const isData = val.startsWith('data:image/');
        updateThumbnailPreview(
          val,
          isData
            ? 'Using uploaded custom event thumbnail.'
            : 'Choose a preset above or upload a custom photo file (JPG, PNG, WebP).',
          isData
        );
      });
    }

    if (categorySelect && categoryLabelInput) {
      categorySelect.addEventListener('change', () => {
        const defaults =
          typeof NEXUS_CATEGORY_DEFAULTS !== 'undefined'
            ? NEXUS_CATEGORY_DEFAULTS
            : {
                esports: 'Esports Tournament',
                tech: 'Tech Hackathon',
                seminars: 'Tech Seminar',
                social: 'Social Gathering'
              };
        const currentVal = categoryLabelInput.value.trim();
        const isDefaultValue = !currentVal || Object.values(defaults).includes(currentVal);
        if (isDefaultValue && defaults[categorySelect.value]) {
          categoryLabelInput.value = defaults[categorySelect.value];
        }
      });
    }

    if (addSchedBtn) {
      addSchedBtn.addEventListener('click', () => addScheduleRow({}));
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        handleSaveEvent();
      });
    }
  }

  function handleSaveEvent() {
    const { user, isAdmin } = getVerifiedAdminUser();
    if (!user || !isAdmin) {
      if (typeof showToast === 'function') showToast('Officer authentication required.', 'error');
      return;
    }

    const errorBox = document.getElementById('editorFormError');
    const errorText = document.getElementById('editorFormErrorText');
    if (errorBox) errorBox.style.display = 'none';

    syncDateDropdownsToHidden();

    const editId = document.getElementById('editorEventId').value.trim();
    const title = document.getElementById('editorTitle').value.trim();
    const category = document.getElementById('editorCategory').value;
    const categoryLabel = document.getElementById('editorCategoryLabel').value.trim();
    const date = document.getElementById('editorDate').value.trim();
    const time = document.getElementById('editorTime').value.trim();
    const venue = document.getElementById('editorVenue').value.trim();
    const organizer = document.getElementById('editorOrganizer').value.trim();
    const feePerPerson = parseFloat(document.getElementById('editorFee').value || '0');
    const teamSizeMin = parseInt(document.getElementById('editorTeamMin').value || '1', 10);
    const teamSizeMax = parseInt(document.getElementById('editorTeamMax').value || '1', 10);
    const slotsTotal = parseInt(document.getElementById('editorSlotsTotal').value || '16', 10);
    const slotsBooked = parseInt(document.getElementById('editorSlotsBooked').value || '0', 10);
    const image = document.getElementById('editorImageUrl').value.trim();
    const shortDesc = document.getElementById('editorShortDesc').value.trim();
    const fullDesc = document.getElementById('editorFullDesc').value.trim();
    const prizes = document.getElementById('editorPrizes').value.trim();
    const rulesRaw = document.getElementById('editorRules').value;

    const showErr = (msg) => {
      if (errorBox && errorText) {
        errorText.textContent = msg;
        errorBox.style.display = 'flex';
        errorBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      if (typeof showToast === 'function') showToast(msg, 'error');
    };

    if (!title || title.length < 3) return showErr('Please enter an event title (at least 3 characters).');
    if (!date) return showErr('Please enter an event date.');
    if (!time) return showErr('Please enter the event time window.');
    if (!venue) return showErr('Please enter the campus venue.');
    if (!organizer) return showErr('Please enter the hosting student guild or organization.');
    if (!shortDesc) return showErr('Please enter a short summary for the event card.');
    if (Number.isNaN(feePerPerson) || feePerPerson < 0) return showErr('Entry fee must be 0 or greater.');
    if (teamSizeMin < 1 || teamSizeMax < teamSizeMin) {
      return showErr('Maximum squad size must be greater than or equal to minimum squad size.');
    }
    if (slotsTotal < 1 || slotsBooked < 0 || slotsBooked > slotsTotal) {
      return showErr('Booked slots must be between 0 and the total available slots.');
    }

    const rules = rulesRaw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const schedule = [];
    document.querySelectorAll('#editorScheduleRows .admin-schedule-row').forEach((row) => {
      const sTime = row.querySelector('.schedule-time-input')?.value.trim() || '';
      const sTitle = row.querySelector('.schedule-title-input')?.value.trim() || '';
      const sDesc = row.querySelector('.schedule-desc-input')?.value.trim() || '';
      if (sTime || sTitle || sDesc) {
        schedule.push({
          time: sTime || 'TBA',
          title: sTitle || 'Program Session',
          desc: sDesc || 'Scheduled campus event segment.'
        });
      }
    });

    const payload = {
      title,
      category,
      categoryLabel: categoryLabel || (NEXUS_CATEGORY_DEFAULTS && NEXUS_CATEGORY_DEFAULTS[category]) || 'Campus Event',
      date,
      time,
      venue,
      organizer,
      feePerPerson,
      teamSizeMin,
      teamSizeMax,
      slotsTotal,
      slotsBooked,
      image: image || '/assets/images/event_valorant.jpg',
      shortDesc,
      fullDesc: fullDesc || shortDesc,
      prizes,
      rules,
      schedule
    };

    if (editId) {
      const updated = typeof updateOrgEvent === 'function' ? updateOrgEvent(editId, payload) : null;
      if (!updated) return showErr('Could not update event record.');
      closeEventEditor();
      renderKpis();
      renderAdminEventsTable();
      if (typeof showToast === 'function') showToast(`Updated "${updated.title}" across NexusArena.`, 'success');
    } else {
      const created = typeof createOrgEvent === 'function' ? createOrgEvent(payload) : null;
      if (!created) return showErr('Could not publish new event.');
      closeEventEditor();
      renderKpis();
      renderAdminEventsTable();
      if (typeof showToast === 'function') showToast(`Published "${created.title}" to Home & Events Catalog!`, 'success');
    }
  }

  // Delete Confirmation Modal
  function openDeleteEventModal(eventId) {
    const events = typeof getEvents === 'function' ? getEvents() : CAMPUS_EVENTS;
    const ev = events.find((e) => e.id === eventId);
    if (!ev) return;

    pendingDeleteEventId = eventId;
    const modal = document.getElementById('deleteEventModal');
    const summary = document.getElementById('deleteEventSummary');
    if (summary) {
      summary.innerHTML = `
        <div style="font-weight: 700; color: var(--text-primary); font-size: 0.95rem;">${esc(ev.title)}</div>
        <div style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 0.2rem;">${esc(ev.date)} · ${esc(ev.venue)}</div>
      `;
    }
    if (modal) modal.classList.add('open');
  }

  function bindDeleteModalHandlers() {
    const modal = document.getElementById('deleteEventModal');
    const closeBtn = document.getElementById('closeDeleteEventModalBtn');
    const cancelBtn = document.getElementById('cancelDeleteEventBtn');
    const confirmBtn = document.getElementById('confirmDeleteEventBtn');

    const closeModal = () => {
      pendingDeleteEventId = null;
      if (modal) modal.classList.remove('open');
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
    }

    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        if (!pendingDeleteEventId) return closeModal();
        const res = typeof deleteOrgEvent === 'function' ? deleteOrgEvent(pendingDeleteEventId) : null;
        closeModal();
        renderKpis();
        renderAdminEventsTable();
        if (res && res.ok && typeof showToast === 'function') {
          showToast(`Removed "${res.deleted.title}" from campus catalog.`, 'info');
        }
      });
    }
  }

  // Reset Catalog Confirmation Modal
  function bindResetModalHandlers() {
    const resetTrigger = document.getElementById('adminResetCatalogBtn');
    const modal = document.getElementById('resetCatalogModal');
    const closeBtn = document.getElementById('closeResetCatalogModalBtn');
    const cancelBtn = document.getElementById('cancelResetCatalogBtn');
    const confirmBtn = document.getElementById('confirmResetCatalogBtn');

    const closeModal = () => {
      if (modal) modal.classList.remove('open');
    };

    if (resetTrigger) {
      resetTrigger.addEventListener('click', () => {
        if (modal) modal.classList.add('open');
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
    }
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        if (typeof resetEventsCatalog === 'function') resetEventsCatalog();
        closeModal();
        renderKpis();
        renderAdminEventsTable();
        if (typeof showToast === 'function') showToast('Default NexusArena campus events restored.', 'success');
      });
    }
  }
})();
