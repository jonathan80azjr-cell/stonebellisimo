// Bella chat widget: bottom-right bubble on every page.
// Visitors can ask questions (answered by the Bella agent through /api/chat/*)
// or tap "Get a free estimate" to fill in the short estimate form right inside
// the chat. Messages persist for the browser tab so the chat follows the
// visitor from page to page.
(function () {
  if (window.StoneChatWidget) return;
  const OFFICE = { display: '201.553.1919', tel: '+12015531919' };
  const STORE_KEY = 'sb-bella-chat-v1';
  const GREETING = "Hi, I'm Bella, Stone Bellisimo's AI assistant. Ask me about materials, prices or timing, or tap \"Get a free estimate\" and I'll set it up. ¿Prefiere español? Escríbame en español.";

  const CSS = `
#sbc-bubble{position:fixed;right:24px;bottom:24px;z-index:450;width:58px;height:58px;border-radius:50%;border:none;cursor:pointer;background:linear-gradient(135deg,#b39158,#9e8151);box-shadow:0 8px 28px rgba(156,127,82,.5);display:flex;align-items:center;justify-content:center;transition:transform .2s}
#sbc-bubble:hover{transform:scale(1.06)}
#sbc-bubble .sbc-dot{position:absolute;top:4px;right:4px;width:12px;height:12px;border-radius:50%;background:#e74c3c;border:2px solid #fff}
#sbc-bubble.seen .sbc-dot{display:none}
#sbc-panel{position:fixed;right:24px;bottom:94px;z-index:450;width:370px;max-width:calc(100vw - 24px);height:min(600px,calc(100vh - 120px));background:#faf9f4;border-radius:22px;box-shadow:0 24px 70px rgba(0,0,0,.28);display:none;flex-direction:column;overflow:hidden;font-family:'Inter',sans-serif;color:#171614}
#sbc-panel.open{display:flex;animation:sbcUp .22s ease}
@keyframes sbcUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.sbc-hdr{background:#171614;color:#fff;padding:14px 16px;display:flex;align-items:center;gap:12px;flex-shrink:0}
.sbc-av{width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#d1b68e,#9e8151);display:flex;align-items:center;justify-content:center;font-family:'Cormorant Garamond',serif;font-size:21px;font-weight:600}
.sbc-name{font-size:14px;font-weight:600}
.sbc-status{font-size:11.5px;color:rgba(255,255,255,.62);display:flex;align-items:center;gap:6px;margin-top:2px}
.sbc-status:before{content:'';width:7px;height:7px;border-radius:50%;background:#2ecc71}
.sbc-x{margin-left:auto;background:none;border:none;color:rgba(255,255,255,.7);font-size:20px;cursor:pointer;padding:4px 6px}
.sbc-log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px}
.sbc-msg{max-width:86%;padding:11px 14px;border-radius:16px;font-size:14px;line-height:1.55;white-space:pre-wrap;word-wrap:break-word}
.sbc-msg.bella{background:#fff;border:1px solid rgba(179,145,88,.18);border-bottom-left-radius:4px;align-self:flex-start}
.sbc-msg.visitor{background:#171614;color:#fff;border-bottom-right-radius:4px;align-self:flex-end}
.sbc-msg.form{white-space:normal;max-width:100%;width:100%;box-sizing:border-box;background:#fff;border:1px solid rgba(179,145,88,.25);border-radius:16px;padding:16px}
.sbc-typing{align-self:flex-start;background:#fff;border:1px solid rgba(179,145,88,.18);border-radius:16px;padding:12px 14px;display:flex;gap:4px}
.sbc-typing i{width:6px;height:6px;border-radius:50%;background:#b39158;animation:sbcB 1s infinite}
.sbc-typing i:nth-child(2){animation-delay:.15s}.sbc-typing i:nth-child(3){animation-delay:.3s}
@keyframes sbcB{0%,80%,100%{opacity:.3}40%{opacity:1}}
.sbc-chips{display:flex;gap:7px;flex-wrap:wrap;padding:0 16px 10px;flex-shrink:0}
.sbc-chip{font:inherit;font-size:12.5px;font-weight:500;background:#fff;color:#171614;border:1px solid rgba(179,145,88,.35);border-radius:100px;padding:7px 12px;cursor:pointer;text-decoration:none}
.sbc-chip.primary{background:#b39158;border-color:#b39158;color:#fff}
.sbc-input{display:flex;gap:8px;padding:10px 12px 12px;border-top:1px solid rgba(0,0,0,.06);background:#fff;flex-shrink:0}
.sbc-input textarea{flex:1;font:inherit;font-size:15px;border:1px solid rgba(23,22,20,.14);border-radius:14px;padding:10px 12px;resize:none;height:44px;max-height:110px;outline:none;color:#171614}
.sbc-input textarea:focus{border-color:#b39158}
.sbc-send{width:44px;height:44px;flex-shrink:0;border-radius:50%;border:none;background:#171614;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center}
.sbc-send[disabled]{opacity:.4;cursor:default}
.sbc-ftr{font-size:10.5px;color:#8b8b85;text-align:center;padding:0 12px 10px;background:#fff}
@media(max-width:600px){#sbc-panel{right:12px;left:12px;bottom:84px;width:auto;height:calc(100vh - 110px)}#sbc-bubble{right:16px;bottom:16px}}`;

  const track = (name, detail) => { try { window.StoneBellisimoAnalytics?.track(name, { placement: 'chat-widget', ...detail }); } catch { /* never block chat */ } };
  const load = () => { try { return JSON.parse(sessionStorage.getItem(STORE_KEY) || '{}'); } catch { return {}; } };
  const save = state => { try { sessionStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* private mode */ } };

  let state = load();
  state.messages = Array.isArray(state.messages) ? state.messages : [];
  let panel, log, input, sendButton, bubble;
  let busy = false;

  function ensureFormScript() {
    if (window.StoneEstimateForm) return Promise.resolve();
    return new Promise(resolve => {
      const script = document.createElement('script');
      script.src = '/assets/js/estimate-form.js?v=2';
      script.onload = resolve;
      script.onerror = resolve;
      document.head.appendChild(script);
    });
  }

  function scrollDown() { log.scrollTop = log.scrollHeight; }

  function addMessage(role, text, persist = true) {
    const el = document.createElement('div');
    el.className = `sbc-msg ${role}`;
    el.textContent = text;
    log.appendChild(el);
    if (persist) { state.messages.push({ role, text }); save(state); }
    scrollDown();
  }

  async function addForm(prefill = {}, persist = true) {
    await ensureFormScript();
    const wrap = document.createElement('div');
    wrap.className = 'sbc-msg form';
    log.appendChild(wrap);
    window.StoneEstimateForm?.mount(wrap, {
      source: 'Chat Widget', compact: true, project: prefill.project || '', material: prefill.material || '',
      onSuccess: () => { state.formSent = true; save(state); track('cta_impression', { ctaId: 'chat-estimate-sent', ctaType: 'chat', ctaLabel: 'Estimate sent from chat' }); }
    });
    if (persist) { state.messages.push({ role: 'form', prefill }); save(state); }
    track('cta_impression', { ctaId: 'chat-estimate-form', ctaType: 'chat', ctaLabel: 'Estimate form shown in chat' });
    scrollDown();
  }

  function typing(on) {
    let el = log.querySelector('.sbc-typing');
    if (on && !el) { el = document.createElement('div'); el.className = 'sbc-typing'; el.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(el); scrollDown(); }
    if (!on && el) el.remove();
  }

  async function appCheckHeaders() {
    try { return await (window.StoneBellisimoAnalytics?.appCheckHeader?.() || {}); } catch { return {}; }
  }

  async function openSession() {
    const response = await fetch('/api/chat/session', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await appCheckHeaders()) }, body: '{}' });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || !body.token) throw Object.assign(new Error(body.message || 'Chat unavailable'), { status: response.status, userMessage: body.message });
    state.token = body.token;
    save(state);
  }

  async function ask(text) {
    if (busy) return;
    const message = text.trim().slice(0, 1000);
    if (!message) return;
    busy = true;
    sendButton.disabled = true;
    addMessage('visitor', message);
    track('cta_click', { ctaId: 'chat-message', ctaType: 'chat', ctaLabel: 'Chat message sent' });
    typing(true);
    try {
      if (!state.token) await openSession();
      let response = await post(message);
      if (response.status === 410 || response.status === 401) { state.token = ''; await openSession(); response = await post(message); }
      const body = await response.json().catch(() => ({}));
      typing(false);
      if (!response.ok) throw Object.assign(new Error(body.message || 'Chat error'), { userMessage: body.message });
      addMessage('bella', body.reply || "I'm here. What would you like to know?");
      if (body.action?.type === 'estimate_form' && !state.formSent) await addForm({ project: body.action.project, material: body.action.material });
    } catch (error) {
      typing(false);
      addMessage('bella', error.userMessage || `I can't answer right now. Call ${OFFICE.display}, or use the short form below and the team will reach out within one business day.`);
      if (!state.formSent) await addForm();
    } finally {
      busy = false;
      sendButton.disabled = false;
    }
  }

  async function post(message) {
    return fetch('/api/chat/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.token}`, ...(await appCheckHeaders()) },
      body: JSON.stringify({ message, pagePath: location.pathname })
    });
  }

  function setOpen(open) {
    panel.classList.toggle('open', open);
    bubble.setAttribute('aria-expanded', String(open));
    if (open) {
      bubble.classList.add('seen');
      state.seen = true;
      save(state);
      setTimeout(() => input.focus({ preventScroll: true }), 50);
      scrollDown();
    }
  }

  function build() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    bubble = document.createElement('button');
    bubble.id = 'sbc-bubble';
    bubble.type = 'button';
    bubble.setAttribute('aria-label', 'Chat with Bella');
    bubble.setAttribute('aria-controls', 'sbc-panel');
    bubble.setAttribute('aria-expanded', 'false');
    bubble.dataset.analyticsId = 'chat-open';
    bubble.dataset.analyticsType = 'chat';
    bubble.dataset.analyticsPlacement = 'chat-widget';
    bubble.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10z"/></svg><span class="sbc-dot"></span>';
    if (state.seen) bubble.classList.add('seen');

    panel = document.createElement('div');
    panel.id = 'sbc-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Chat with Bella, Stone Bellisimo AI assistant');
    panel.dataset.analyticsPlacement = 'chat-widget';
    panel.innerHTML = `
      <div class="sbc-hdr"><div class="sbc-av" aria-hidden="true">B</div>
        <div><div class="sbc-name">Bella · Stone Bellisimo</div><div class="sbc-status">AI assistant · replies in seconds</div></div>
        <button type="button" class="sbc-x" aria-label="Close chat" data-analytics-id="chat-close">✕</button></div>
      <div class="sbc-log" aria-live="polite"></div>
      <div class="sbc-chips">
        <button type="button" class="sbc-chip primary" data-act="estimate" data-analytics-id="chat-chip-estimate" data-analytics-type="estimate">Get a free estimate</button>
        <button type="button" class="sbc-chip" data-ask="How much do quartz countertops cost?" data-analytics-id="chat-chip-prices">Prices</button>
        <a class="sbc-chip" href="tel:${OFFICE.tel}" data-analytics-id="chat-chip-call">Call ${OFFICE.display}</a>
      </div>
      <form class="sbc-input"><textarea rows="1" placeholder="Ask about materials, prices, timing…" aria-label="Type your question"></textarea>
        <button type="submit" class="sbc-send" aria-label="Send message" data-no-analytics><svg viewBox="0 0 24 24" width="18" height="18" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg></button></form>
      <div class="sbc-ftr">AI assistant · answers can be wrong; the team confirms every price</div>`;
    document.body.append(panel, bubble);

    log = panel.querySelector('.sbc-log');
    input = panel.querySelector('textarea');
    sendButton = panel.querySelector('.sbc-send');

    addMessage('bella', GREETING, false);
    for (const item of state.messages) {
      if (item.role === 'form') { if (!state.formSent) addForm(item.prefill || {}, false); }
      else addMessage(item.role, item.text, false);
    }

    bubble.addEventListener('click', () => setOpen(!panel.classList.contains('open')));
    panel.querySelector('.sbc-x').addEventListener('click', () => setOpen(false));
    panel.querySelector('[data-act="estimate"]').addEventListener('click', () => {
      if (state.formSent) { addMessage('bella', 'Your request is already in. Cesar or Cristian will call or text you within one business day.'); return; }
      addMessage('bella', "Great! Tap a few options and leave your name and number. No email needed.");
      addForm();
    });
    panel.querySelector('[data-ask]').addEventListener('click', event => ask(event.currentTarget.dataset.ask));
    panel.querySelector('form').addEventListener('submit', event => { event.preventDefault(); const text = input.value; input.value = ''; ask(text); });
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); panel.querySelector('form').requestSubmit(); }
    });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') setOpen(false); });
  }

  window.StoneChatWidget = { open: () => setOpen(true), close: () => setOpen(false) };
  window.toggleChat = () => setOpen(!panel?.classList.contains('open'));
  window.closeChatIfOpen = () => panel && setOpen(false);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build, { once: true });
  else build();
}());
