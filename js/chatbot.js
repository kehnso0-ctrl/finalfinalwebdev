/**
 * NexusArena - Floating Event & Ticket Assistant Chatbot
 * Persists conversation history across pages using sessionStorage
 * and communicates with the server-side Gemini endpoint (/api/chat).
 */

(function () {
  const STORAGE_HISTORY_KEY = 'nexus_chat_history';
  const STORAGE_OPEN_KEY = 'nexus_chat_open';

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
      return `Event Details page for "${currentEvent.title}" (Date: ${currentEvent.date}, Time: ${currentEvent.time}, Venue: ${currentEvent.venue}, Base Fee: $${currentEvent.feePerPerson}/person, Squad Size: ${currentEvent.teamSizeMin}-${currentEvent.teamSizeMax} members).`;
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

      <section
        id="nexusChatPanel"
        class="chatbot-panel"
        role="dialog"
        aria-label="NexusArena Ticket and Event Assistant"
        aria-hidden="true"
      >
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
    const closeBtn = document.getElementById('nexusChatCloseBtn');
    const clearBtn = document.getElementById('nexusChatClearBtn');
    const form = document.getElementById('nexusChatForm');
    const input = document.getElementById('nexusChatInput');

    function setOpen(open) {
      saveOpenState(open);
      panel.classList.toggle('open', open);
      panel.setAttribute('aria-hidden', open ? 'false' : 'true');
      toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        scrollToBottom();
        setTimeout(() => {
          if (input) input.focus();
        }, 50);
      }
    }

    toggleBtn.addEventListener('click', () => {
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

  async function sendUserMessage(text) {
    const input = document.getElementById('nexusChatInput');
    const sendBtn = document.getElementById('nexusChatSendBtn');

    const history = loadHistory();
    history.push({ role: 'user', text });
    saveHistory(history);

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
