/**
 * NexusArena - Floating Event & Ticket Assistant Chatbot
 * Persists conversation history across pages using sessionStorage
 * and communicates with the server-side Gemini endpoint (/api/chat).
 */

(function () {
  const STORAGE_HISTORY_KEY = 'nexus_chat_history';
  const STORAGE_OPEN_KEY = 'nexus_chat_open';
  const STORAGE_PANEL_POS_KEY = 'nexus_chat_panel_pos';
  const STORAGE_FAB_POS_KEY = 'nexus_chat_fab_pos';

  const WELCOME_MESSAGE =
    "Hi! I'm the NexusArena Ticket & Event Assistant. Ask me about upcoming campus tournaments, hackathons, schedules, rules, squad ticket fees, or student discounts.";

  const QUICK_PROMPTS = [
    'What esports tournaments are currently open?',
    'How are squad ticket fees & student discounts calculated?',
    'How do I reserve passes for my team?'
  ];

  let inMemoryHistory = [];
  let inMemoryOpen = false;
  let isSending = false;

  function canUseSessionStorage() {
    try {
      const k = '__nexus_chat_test__';
      sessionStorage.setItem(k, k);
      sessionStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadHistory() {
    if (canUseSessionStorage()) {
      try {
        const raw = sessionStorage.getItem(STORAGE_HISTORY_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return inMemoryHistory;
      }
    }
    return inMemoryHistory;
  }

  function saveHistory(history) {
    inMemoryHistory = history;
    if (canUseSessionStorage()) {
      try {
        sessionStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
      } catch (e) {}
    }
  }

  function loadOpenState() {
    if (canUseSessionStorage()) {
      try {
        return sessionStorage.getItem(STORAGE_OPEN_KEY) === 'true';
      } catch (e) {
        return inMemoryOpen;
      }
    }
    return inMemoryOpen;
  }

  function saveOpenState(isOpen) {
    inMemoryOpen = isOpen;
    if (canUseSessionStorage()) {
      try {
        sessionStorage.setItem(STORAGE_OPEN_KEY, isOpen ? 'true' : 'false');
      } catch (e) {}
    }
  }

  function loadPosition(key) {
    if (canUseSessionStorage()) {
      try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.corner === 'string') {
          return { corner: parsed.corner };
        }
        if (parsed && typeof parsed.left === 'number' && typeof parsed.top === 'number') {
          return { left: parsed.left, top: parsed.top };
        }
      } catch (e) {}
    }
    return null;
  }

  function savePosition(key, pos) {
    if (canUseSessionStorage()) {
      try {
        sessionStorage.setItem(key, JSON.stringify(pos));
      } catch (e) {}
    }
  }

  function clampPosition(left, top, width, height) {
    const margin = 8;
    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const maxTop = Math.max(margin, window.innerHeight - height - margin);
    return {
      left: Math.min(Math.max(margin, left), maxLeft),
      top: Math.min(Math.max(margin, top), maxTop)
    };
  }

  function getElementDimensions(el, isPanel) {
    if (!el.classList.contains('is-dragging') && !el.classList.contains('is-snapping')) {
      const fallbackW = isPanel ? Math.min(390, window.innerWidth - 24) : 190;
      const fallbackH = isPanel ? 540 : 48;
      const width = el.offsetWidth || el.getBoundingClientRect().width || fallbackW;
      const height = el.offsetHeight || el.getBoundingClientRect().height || fallbackH;
      el._restoredDims = { width, height };
      return el._restoredDims;
    }
    if (el._restoredDims) {
      return el._restoredDims;
    }
    return {
      width: isPanel ? Math.min(390, window.innerWidth - 24) : 190,
      height: isPanel ? 540 : 48
    };
  }

  function getCornerAnchors(width, height, isPanel) {
    const isMobile = window.innerWidth <= 640;
    const marginX = isMobile ? 12 : 24;
    const topY = isMobile ? 80 : 88;
    const bottomMargin = isPanel ? (isMobile ? 72 : 84) : (isMobile ? 16 : 24);

    const tl = clampPosition(marginX, topY, width, height);
    const tr = clampPosition(window.innerWidth - width - marginX, topY, width, height);
    const bl = clampPosition(marginX, window.innerHeight - height - bottomMargin, width, height);
    const br = clampPosition(
      window.innerWidth - width - marginX,
      window.innerHeight - height - bottomMargin,
      width,
      height
    );

    return {
      'top-left': { key: 'top-left', left: Math.round(tl.left), top: Math.round(tl.top) },
      'top-right': { key: 'top-right', left: Math.round(tr.left), top: Math.round(tr.top) },
      'bottom-left': { key: 'bottom-left', left: Math.round(bl.left), top: Math.round(bl.top) },
      'bottom-right': { key: 'bottom-right', left: Math.round(br.left), top: Math.round(br.top) }
    };
  }

  function findNearestCornerFromCenter(cx, cy, width, height, isPanel) {
    const anchors = getCornerAnchors(width, height, isPanel);
    let best = anchors['bottom-right'];
    let bestDist = Infinity;

    Object.keys(anchors).forEach((key) => {
      const anchor = anchors[key];
      const ax = anchor.left + width / 2;
      const ay = anchor.top + height / 2;
      const dist = Math.hypot(cx - ax, cy - ay);
      if (dist < bestDist) {
        bestDist = dist;
        best = anchor;
      }
    });

    return best;
  }

  function applyCornerPosition(el, posOrCorner, isPanel, animate, dimsOverride) {
    if (!el || !posOrCorner) return null;
    const dims = dimsOverride || getElementDimensions(el, isPanel);
    const anchors = getCornerAnchors(dims.width, dims.height, isPanel);
    let target = null;

    if (posOrCorner.corner && anchors[posOrCorner.corner]) {
      target = anchors[posOrCorner.corner];
    } else if (typeof posOrCorner.left === 'number' && typeof posOrCorner.top === 'number') {
      target = findNearestCornerFromCenter(
        posOrCorner.left + dims.width / 2,
        posOrCorner.top + dims.height / 2,
        dims.width,
        dims.height,
        isPanel
      );
    }

    if (!target) return null;

    if (el._snapTimer) {
      clearTimeout(el._snapTimer);
      el._snapTimer = null;
    }

    el.classList.add('is-moved');

    if (animate) {
      el.classList.add('is-snapping');
      el.classList.remove('is-dragging');
      el.style.left = `${target.left}px`;
      el.style.top = `${target.top}px`;
      el._snapTimer = setTimeout(() => {
        el.classList.remove('is-snapping');
        el._snapTimer = null;
      }, 520);
    } else {
      el.classList.remove('is-snapping', 'is-dragging');
      el.style.left = `${target.left}px`;
      el.style.top = `${target.top}px`;
    }

    return target;
  }

  function makeDraggable(targetEl, handleEl, storageKey, options) {
    if (!targetEl || !handleEl) return;
    const opts = options || {};
    const isPanel = Boolean(opts.isPanel);
    const ghostEl = opts.ghostEl || null;
    const circleSize = isPanel ? 72 : 52;
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let baseDims = null;
    let hasMoved = false;

    handleEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (opts.ignoreInteractive && e.target.closest('button, a, input, select, textarea')) return;

      baseDims = getElementDimensions(targetEl, isPanel);
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      hasMoved = false;

      if (targetEl.setPointerCapture) {
        try {
          targetEl.setPointerCapture(e.pointerId);
        } catch (err) {}
      }
    });

    function onPointerMove(e) {
      if (activePointerId !== e.pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!hasMoved && Math.hypot(dx, dy) < 5) return;

      if (!hasMoved) {
        hasMoved = true;
        if (targetEl._snapTimer) {
          clearTimeout(targetEl._snapTimer);
          targetEl._snapTimer = null;
        }
        targetEl.classList.remove('is-snapping');
        targetEl.classList.add('is-moved', 'is-dragging');
        if (opts.onDragStart) opts.onDragStart();
      }

      const clamped = clampPosition(
        e.clientX - circleSize / 2,
        e.clientY - circleSize / 2,
        circleSize,
        circleSize
      );
      targetEl.style.left = `${clamped.left}px`;
      targetEl.style.top = `${clamped.top}px`;

      if (ghostEl && baseDims) {
        const nearest = findNearestCornerFromCenter(
          clamped.left + circleSize / 2,
          clamped.top + circleSize / 2,
          baseDims.width,
          baseDims.height,
          isPanel
        );
        ghostEl.style.left = `${nearest.left}px`;
        ghostEl.style.top = `${nearest.top}px`;
        ghostEl.style.width = `${baseDims.width}px`;
        ghostEl.style.height = `${baseDims.height}px`;
        ghostEl.classList.add('visible');
      }
    }

    function finishDrag(e) {
      if (activePointerId !== e.pointerId) return;
      activePointerId = null;

      if (targetEl.releasePointerCapture) {
        try {
          if (targetEl.hasPointerCapture && targetEl.hasPointerCapture(e.pointerId)) {
            targetEl.releasePointerCapture(e.pointerId);
          }
        } catch (err) {}
      }

      if (ghostEl) {
        ghostEl.classList.remove('visible');
      }

      if (hasMoved) {
        const parsedLeft = parseFloat(targetEl.style.left);
        const parsedTop = parseFloat(targetEl.style.top);
        const fallbackRect = targetEl.getBoundingClientRect();
        const curLeft = Number.isFinite(parsedLeft) ? parsedLeft : fallbackRect.left;
        const curTop = Number.isFinite(parsedTop) ? parsedTop : fallbackRect.top;
        const dims = baseDims || getElementDimensions(targetEl, isPanel);

        const nearest = findNearestCornerFromCenter(
          curLeft + circleSize / 2,
          curTop + circleSize / 2,
          dims.width,
          dims.height,
          isPanel
        );
        applyCornerPosition(targetEl, { corner: nearest.key }, isPanel, true, dims);
        savePosition(storageKey, { corner: nearest.key });
        if (opts.onDragEnd) opts.onDragEnd();
      }
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatAssistantText(rawText) {
    const escaped = escapeHtml(rawText);
    const lines = escaped.split(/\r?\n/);
    let html = '';
    let inList = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
      if (bulletMatch) {
        if (!inList) {
          html += '<ul>';
          inList = true;
        }
        const formattedItem = bulletMatch[1].replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html += `<li>${formattedItem}</li>`;
      } else {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        if (line.length > 0) {
          const formattedLine = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
          html += `<p>${formattedLine}</p>`;
        }
      }
    }

    if (inList) {
      html += '</ul>';
    }

    return html || `<p>${escaped}</p>`;
  }

  function getCurrentPageContext() {
    if (typeof currentEvent !== 'undefined' && currentEvent && currentEvent.title) {
      return `Event Details page for "${currentEvent.title}" (Date: ${currentEvent.date}, Time: ${currentEvent.time}, Venue: ${currentEvent.venue}, Base Fee: ₱${currentEvent.feePerPerson}/person, Squad Size: ${currentEvent.teamSizeMin}-${currentEvent.teamSizeMax} members).`;
    }
    const pageFile = window.location.pathname.split('/').pop() || 'index.html';
    return `${document.title} (${pageFile})`;
  }

  function mountChatbotWidget() {
    if (document.getElementById('nexusChatWidget')) return;

    const wrapper = document.createElement('div');
    wrapper.id = 'nexusChatWidget';
    wrapper.innerHTML = `
      <button
        type="button"
        id="nexusChatToggleBtn"
        class="chatbot-fab"
        aria-expanded="false"
        aria-controls="nexusChatPanel"
        aria-label="Open Event and Ticket Help Assistant"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
        <span>Event & Ticket Help</span>
      </button>

      <div id="nexusCornerGhost" class="chatbot-corner-ghost" aria-hidden="true"></div>

      <section
        id="nexusChatPanel"
        class="chatbot-panel"
        role="dialog"
        aria-label="NexusArena Ticket and Event Assistant"
        aria-hidden="true"
      >
        <div class="chatbot-drag-icon" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
        </div>

        <div class="chatbot-header">
          <div class="chatbot-header-info">
            <div class="chatbot-avatar">
              <img src="/assets/aistudio/nexusarenalogo_6cfb3c5e.png" alt="NexusArena Assistant" />
            </div>
            <div>
              <div class="chatbot-title">Ticket & Event Help</div>
              <div class="chatbot-subtitle">Schedules, fees & squad passes</div>
            </div>
          </div>
          <div class="chatbot-header-actions">
            <button type="button" id="nexusChatClearBtn" class="chatbot-icon-btn" title="Clear conversation">
              Clear
            </button>
            <button type="button" id="nexusChatCloseBtn" class="chatbot-icon-btn" aria-label="Close chat assistant" title="Close">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>

        <div id="nexusChatMessages" class="chatbot-messages" aria-live="polite"></div>

        <form id="nexusChatForm" class="chatbot-form">
          <input
            type="text"
            id="nexusChatInput"
            class="chatbot-input"
            placeholder="Ask about tickets, fees, or events..."
            autocomplete="off"
            maxlength="400"
            aria-label="Ask a question about NexusArena events or tickets"
          />
          <button type="submit" id="nexusChatSendBtn" class="chatbot-send-btn">
            Send
          </button>
        </form>
      </section>
    `;

    document.body.appendChild(wrapper);

    const toggleBtn = document.getElementById('nexusChatToggleBtn');
    const panel = document.getElementById('nexusChatPanel');
    const cornerGhost = document.getElementById('nexusCornerGhost');
    const header = panel.querySelector('.chatbot-header');
    const closeBtn = document.getElementById('nexusChatCloseBtn');
    const clearBtn = document.getElementById('nexusChatClearBtn');
    const form = document.getElementById('nexusChatForm');
    const input = document.getElementById('nexusChatInput');

    let suppressNextFabClick = false;

    const savedFabPos = loadPosition(STORAGE_FAB_POS_KEY);
    if (savedFabPos) {
      applyCornerPosition(toggleBtn, savedFabPos, false, false);
    }

    makeDraggable(panel, header, STORAGE_PANEL_POS_KEY, {
      ignoreInteractive: true,
      isPanel: true,
      ghostEl: cornerGhost
    });

    makeDraggable(toggleBtn, toggleBtn, STORAGE_FAB_POS_KEY, {
      ignoreInteractive: false,
      isPanel: false,
      onDragStart: () => {
        suppressNextFabClick = true;
      },
      onDragEnd: () => {
        setTimeout(() => {
          suppressNextFabClick = false;
        }, 50);
      }
    });

    window.addEventListener('resize', () => {
      delete toggleBtn._restoredDims;
      delete panel._restoredDims;
      if (toggleBtn.classList.contains('is-moved')) {
        const savedFab = loadPosition(STORAGE_FAB_POS_KEY);
        const rect = toggleBtn.getBoundingClientRect();
        applyCornerPosition(toggleBtn, savedFab || { left: rect.left, top: rect.top }, false, false);
      }
      if (panel.classList.contains('open') && panel.classList.contains('is-moved')) {
        const savedPanel = loadPosition(STORAGE_PANEL_POS_KEY);
        const rect = panel.getBoundingClientRect();
        applyCornerPosition(panel, savedPanel || { left: rect.left, top: rect.top }, true, false);
      }
    });

    function setOpen(open) {
      saveOpenState(open);
      panel.classList.toggle('open', open);
      panel.setAttribute('aria-hidden', open ? 'false' : 'true');
      toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        const savedPanelPos = loadPosition(STORAGE_PANEL_POS_KEY);
        if (savedPanelPos) {
          applyCornerPosition(panel, savedPanelPos, true, false);
        }
        scrollToBottom();
        setTimeout(() => {
          if (input) input.focus();
        }, 50);
      }
    }

    toggleBtn.addEventListener('click', (e) => {
      if (suppressNextFabClick) {
        e.preventDefault();
        suppressNextFabClick = false;
        return;
      }
      const currentlyOpen = panel.classList.contains('open');
      setOpen(!currentlyOpen);
    });

    closeBtn.addEventListener('click', () => {
      setOpen(false);
    });

    clearBtn.addEventListener('click', () => {
      saveHistory([]);
      renderMessages();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && panel.classList.contains('open')) {
        setOpen(false);
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text || isSending) return;
      input.value = '';
      sendUserMessage(text);
    });

    renderMessages();
    if (loadOpenState()) {
      setOpen(true);
    }
  }

  function scrollToBottom() {
    const messagesEl = document.getElementById('nexusChatMessages');
    if (messagesEl) {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
  }

  function renderMessages(errorBannerText) {
    const messagesEl = document.getElementById('nexusChatMessages');
    if (!messagesEl) return;

    const history = loadHistory();
    let html = `<div class="chatbot-msg chatbot-msg-model"><p>${escapeHtml(WELCOME_MESSAGE)}</p></div>`;

    if (history.length === 0) {
      html += `<div class="chatbot-quick-actions">`;
      QUICK_PROMPTS.forEach((prompt, idx) => {
        html += `<button type="button" class="chatbot-quick-btn" data-quick-idx="${idx}">${escapeHtml(prompt)}</button>`;
      });
      html += `</div>`;
    } else {
      history.forEach((msg) => {
        if (msg.role === 'user') {
          html += `<div class="chatbot-msg chatbot-msg-user">${escapeHtml(msg.text)}</div>`;
        } else {
          html += `<div class="chatbot-msg chatbot-msg-model">${formatAssistantText(msg.text)}</div>`;
        }
      });
    }

    if (isSending) {
      html += `
        <div class="chatbot-typing" aria-label="Assistant is typing">
          <span class="chatbot-typing-dot"></span>
          <span class="chatbot-typing-dot"></span>
          <span class="chatbot-typing-dot"></span>
        </div>
      `;
    }

    if (errorBannerText) {
      html += `<div class="chatbot-msg chatbot-msg-error">${escapeHtml(errorBannerText)}</div>`;
    }

    messagesEl.innerHTML = html;

    messagesEl.querySelectorAll('.chatbot-quick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-quick-idx'));
        const promptText = QUICK_PROMPTS[idx];
        if (promptText && !isSending) {
          sendUserMessage(promptText);
        }
      });
    });

    scrollToBottom();
  }

  const OFF_TOPIC_REPLY =
    'I can only help you with Event & Ticket related inquiries on NexusArena (such as esports tournaments, campus events, schedules, rules, and ticket reservations).';

  const GREETING_ONLY_REGEX =
    /^(hi|hello|hey|yo|hiya|greetings|good\s+(morning|afternoon|evening))[!.\s]*$/i;

  const THANKS_ONLY_REGEX =
    /^(thanks|thank\s+you|thx|ty|ok|okay|got\s+it|bye|goodbye)[!.\s]*$/i;

  const ON_TOPIC_REGEX =
    /\b(nexus|nexusarena|arena|website|site|platform|page|pages|home|about|contact|catalog|hub|profile|ticket history|my tickets|my passes|booking code|cancel ticket|cancel pass|entry pass|qr code|peso|pesos|php|admin|officer|officers|dashboard|manage|edit event|add event|create event|delete event|campus|university|college|collegiate|guild|guilds|club|clubs|society|societies|acm|ieee|committee|organizer|host|event|events|esport|esports|tournament|tournaments|championship|derby|cup|showdown|hackathon|codesprint|seminar|seminars|workshop|workshops|masterclass|expo|networking|mixer|lan|showcase|keynote|lecture|valorant|league of legends|lol|summoner|rift|moba|rocket league|smash|super smash|fgc|game jam|indie game|game dev|gaming|game|games|cyber|cybersecurity|ai architecture|zero-trust|tryhackme|cloud|docker|devops|kubernetes|robotics|embedded|mechatronics|iot|rover|robo-sumo|alumni|career|headshot|ticket|tickets|pass|passes|reserve|reservation|reservations|book|booking|register|registration|rsvp|entry|admission|fee|fees|price|pricing|cost|how much|total|subtotal|calculate|calculation|calculator|tier|tiers|vip|spectator|standard|discount|discounts|add-on|addon|addons|jersey|lanyard|certificate|free|paid|refund|payment|simulated|qr|schedule|schedules|timeline|date|when|where|venue|hall|auditorium|lounge|lab|ballroom|terrace|room|location|address|hours|rule|rules|regulation|regulations|eligible|eligibility|requirement|requirements|check-in|checkin|bracket|brackets|match|matches|finals|group stage|round-robin|double-elimination|squad|team|teams|member|members|roster|substitute|player|players|slot|slots|spot|spots|seat|seats|capacity|prize|prizes|pool|award|awards|trophy|trophies|vouchers|credits|hardware|peripherals|240hz|console|snacks|account|accounts|login|log in|sign in|signin|sign up|signup|logout|log out|delete account|password|forgot|recovery|demo|student id|dark mode|navy mode|theme|settings|sidebar|menu|chatbot|assistant|filter|search|sort|open)\b/i;

  const FOLLOWUP_REGEX =
    /^(tell me more|more details|more info|details|explain|how about|which ones?|the (first|second|third) one|yes|yeah|sure|go ahead|continue)[?!.\s]*$/i;

  function getClientZeroTokenReply(latestText, priorHistory) {
    const trimmed = String(latestText || '').trim();
    if (GREETING_ONLY_REGEX.test(trimmed)) {
      return 'Hi! I can only help you with Event & Ticket related questions on NexusArena. Ask me about upcoming esports tournaments, schedules, or ticket pricing!';
    }
    if (THANKS_ONLY_REGEX.test(trimmed)) {
      return "You're welcome! Let me know if you need any more help with NexusArena events or tickets.";
    }
    if (ON_TOPIC_REGEX.test(trimmed)) {
      return null;
    }
    const hasPriorUser = Array.isArray(priorHistory) && priorHistory.some((m) => m.role === 'user');
    if (hasPriorUser && FOLLOWUP_REGEX.test(trimmed)) {
      return null;
    }
    return OFF_TOPIC_REPLY;
  }

  async function sendUserMessage(text) {
    const input = document.getElementById('nexusChatInput');
    const sendBtn = document.getElementById('nexusChatSendBtn');

    const priorHistory = loadHistory();
    const history = [...priorHistory, { role: 'user', text }];
    saveHistory(history);

    const instantReply = getClientZeroTokenReply(text, priorHistory);
    if (instantReply) {
      history.push({ role: 'model', text: instantReply });
      saveHistory(history);
      renderMessages();
      if (input) input.focus();
      return;
    }

    isSending = true;
    if (input) input.disabled = true;
    if (sendBtn) sendBtn.disabled = true;
    renderMessages();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history,
          eventContext: getCurrentPageContext()
        })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.reply) {
        const errMsg = data.error || 'Unable to reach the Ticket & Event Assistant right now.';
        isSending = false;
        renderMessages(errMsg);
        return;
      }

      const updatedHistory = loadHistory();
      updatedHistory.push({ role: 'model', text: data.reply });
      saveHistory(updatedHistory);

      isSending = false;
      renderMessages();
    } catch (err) {
      isSending = false;
      renderMessages('Network error while contacting the event assistant. Please try again.');
    } finally {
      if (input) {
        input.disabled = false;
        input.focus();
      }
      if (sendBtn) sendBtn.disabled = false;
    }
  }

  document.addEventListener('DOMContentLoaded', mountChatbotWidget);
})();
