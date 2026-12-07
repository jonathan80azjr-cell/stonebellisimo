// Stone Bellisimo short estimate form.
// One screen: project details as tap chips, then name + phone (email optional).
// Used inline on the service pages and inside the Bella chat widget:
//   StoneEstimateForm.mount(element, { source: 'Service Page: Quartz', project: 'Kitchen Countertops', material: 'Quartz' })
// Leads post to /api/contact like the home-page wizard and show up in the
// dashboard as "Website Form - <source>".
(function () {
  if (window.StoneEstimateForm) return;

  const PROJECTS = ['Kitchen Countertops', 'Bathroom Vanity', 'Fireplace Surround', 'Multiple Areas', 'Commercial', 'Repair', 'Other'];
  const MATERIALS = ['Quartz', 'Granite', 'Marble', 'Quartzite', 'Porcelain', 'Soapstone', 'Help me choose'];
  const SIZES = ['Under 30 sq ft', '30–60 sq ft', '60–100 sq ft', '100+ sq ft', 'Not sure'];
  const TIMELINES = ['ASAP', '1–3 months', '3–6 months', 'Just exploring'];
  const OFFICE = { display: '201.553.1919', tel: '+12015531919' };

  const CSS = `
.sbf{font-family:'Inter',sans-serif;color:var(--ink,#171614)}
.sbf-group{margin-bottom:18px}
.sbf-label{display:block;font-size:11px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--gold,#b39158);margin-bottom:9px}
.sbf-chips{display:flex;flex-wrap:wrap;gap:8px}
.sbf-chip{font:inherit;font-size:13px;font-weight:500;color:var(--ink,#171614);background:#fff;border:1px solid rgba(179,145,88,.28);border-radius:100px;padding:9px 14px;cursor:pointer;transition:border-color .15s,background .15s,color .15s}
.sbf-chip:hover{border-color:var(--gold,#b39158)}
.sbf-chip[aria-pressed="true"]{background:var(--ink,#171614);border-color:var(--ink,#171614);color:#fff}
.sbf-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.sbf-field{margin-bottom:12px}
.sbf-field label{display:block;font-size:12.5px;font-weight:500;color:var(--ink,#171614);margin-bottom:6px}
.sbf-field input,.sbf-field textarea{width:100%;box-sizing:border-box;font:inherit;font-size:15px;color:var(--ink,#171614);background:#fff;border:1px solid rgba(23,22,20,.14);border-radius:12px;padding:12px 14px;outline:none;transition:border-color .15s}
.sbf-field input:focus,.sbf-field textarea:focus{border-color:var(--gold,#b39158)}
.sbf-field textarea{min-height:76px;resize:vertical}
.sbf-field.err input{border-color:#c0392b}
.sbf-err{display:none;font-size:12px;color:#c0392b;margin-top:5px}
.sbf-field.err .sbf-err{display:block}
.sbf-send{width:100%;font:inherit;font-size:15px;font-weight:600;color:#fff;background:linear-gradient(135deg,var(--gold,#b39158),#9e8151);border:none;border-radius:100px;padding:15px 24px;cursor:pointer;margin-top:4px}
.sbf-send[disabled]{opacity:.6;cursor:default}
.sbf-fine{font-size:12px;color:var(--muted,#8b8b85);line-height:1.6;margin-top:12px;text-align:center}
.sbf-fine a{color:var(--gold,#b39158);text-decoration:none;font-weight:500}
.sbf-preset{font-size:13px;color:var(--muted,#8b8b85);margin:0 0 16px}.sbf-preset strong{color:var(--ink,#171614);font-weight:600}
.sbf-done{text-align:center;padding:12px 4px}
.sbf-done h3{font-family:'Cormorant Garamond',serif;font-size:30px;font-weight:500;margin:0 0 8px;color:var(--ink,#171614)}
.sbf-done p{font-size:14.5px;color:var(--muted,#8b8b85);line-height:1.7;margin:0}
.sbf.compact .sbf-row{grid-template-columns:1fr}
.sbf.compact .sbf-chip{font-size:12.5px;padding:8px 12px}
.sbf.compact .sbf-label{margin-bottom:7px}
.sbf.compact .sbf-group{margin-bottom:14px}
@media(max-width:600px){.sbf-row{grid-template-columns:1fr}}`;

  function injectCss() {
    if (document.getElementById('sbf-css')) return;
    const style = document.createElement('style');
    style.id = 'sbf-css';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  const esc = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const track = (name, detail) => { try { window.StoneBellisimoAnalytics?.track(name, detail); } catch { /* analytics never blocks a lead */ } };

  function chipGroup(key, label, options, selected) {
    return `<div class="sbf-group" data-key="${key}">
      <span class="sbf-label">${esc(label)}</span>
      <div class="sbf-chips" role="group" aria-label="${esc(label)}">
        ${options.map(o => `<button type="button" class="sbf-chip" data-value="${esc(o)}" aria-pressed="${o === selected}" data-no-analytics>${esc(o)}</button>`).join('')}
      </div>
    </div>`;
  }

  function mount(container, options = {}) {
    if (!container) return null;
    injectCss();
    const source = String(options.source || 'Website').slice(0, 60);
    const state = { project: options.project || '', material: options.material || '', size: '', timeline: '' };
    const uid = Math.random().toString(36).slice(2, 8);
    let started = false;
    let reachedContact = false;

    container.innerHTML = `<form class="sbf${options.compact ? ' compact' : ''}" novalidate data-analytics-placement="${esc(source)}">
      ${options.project || options.material ? `<p class="sbf-preset">Your project: <strong>${esc([options.project, options.material].filter(Boolean).join(' · '))}</strong></p>` : ''}
      ${options.project ? '' : chipGroup('project', 'What is the project?', PROJECTS, state.project)}
      ${options.material ? '' : chipGroup('material', 'Which material?', MATERIALS, state.material)}
      ${options.hideSize ? '' : chipGroup('size', 'Rough size', SIZES, '')}
      ${chipGroup('timeline', 'When do you want it done?', TIMELINES, '')}
      <div class="sbf-row">
        <div class="sbf-field" data-field="name"><label for="sbf-name-${uid}">Full name *</label>
          <input id="sbf-name-${uid}" name="fullName" autocomplete="name" placeholder="e.g. Jane Smith">
          <div class="sbf-err">Please enter your name.</div></div>
        <div class="sbf-field" data-field="phone"><label for="sbf-phone-${uid}">Phone *</label>
          <input id="sbf-phone-${uid}" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(201) 555-0199">
          <div class="sbf-err">Please enter a phone number we can call or text.</div></div>
      </div>
      <div class="sbf-field" data-field="email"><label for="sbf-email-${uid}">Email (optional)</label>
        <input id="sbf-email-${uid}" name="email" type="email" autocomplete="email" placeholder="jane@email.com">
        <div class="sbf-err">Please check the email address.</div></div>
      <div class="sbf-field"><label for="sbf-notes-${uid}">Anything else? (optional)</label>
        <textarea id="sbf-notes-${uid}" name="notes" placeholder="${esc(options.notesPlaceholder || 'Measurements, colors you like, best time to call...')}"></textarea></div>
      <div style="position:absolute;left:-9999px" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>
      <button type="submit" class="sbf-send" data-analytics-type="estimate" data-analytics-id="estimate-submit-${esc(source).toLowerCase().replace(/[^a-z0-9]+/g, '-')}">Get My Free Estimate</button>
      <p class="sbf-fine">Free in-home measurement. Cesar or Cristian will call or text you within one business day. Prefer to talk? <a href="tel:${OFFICE.tel}">Call ${OFFICE.display}</a></p>
    </form>`;

    const form = container.querySelector('form');
    const field = name => form.querySelector(`[data-field="${name}"]`);
    const input = name => form.querySelector(`[name="${name}"]`);

    const markStarted = () => {
      if (started) return;
      started = true;
      track('form_start', { ctaLabel: source, placement: source });
    };
    const markContact = () => {
      markStarted();
      if (reachedContact) return;
      reachedContact = true;
      track('form_step', { formStep: 5, ctaLabel: source, placement: source });
    };

    form.addEventListener('click', event => {
      const chip = event.target.closest('.sbf-chip');
      if (!chip) return;
      markStarted();
      const group = chip.closest('.sbf-group');
      group.querySelectorAll('.sbf-chip').forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
      state[group.dataset.key] = chip.dataset.value;
    });
    ['fullName', 'phone', 'email'].forEach(name => input(name).addEventListener('focus', markContact));
    form.addEventListener('input', event => event.target.closest('.sbf-field')?.classList.remove('err'));

    form.addEventListener('submit', async event => {
      event.preventDefault();
      markContact();
      const fullName = input('fullName').value.trim();
      const phone = input('phone').value.trim();
      const email = input('email').value.trim();
      const notes = input('notes').value.trim();
      let valid = true;
      if (!fullName) { field('name').classList.add('err'); valid = false; }
      if (phone.replace(/\D/g, '').length < 10) { field('phone').classList.add('err'); valid = false; }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { field('email').classList.add('err'); valid = false; }
      if (!valid) {
        track('form_error', { result: 'validation', formStep: 5, placement: source });
        return;
      }

      const button = form.querySelector('.sbf-send');
      if (button.disabled) return;
      button.disabled = true;
      button.textContent = 'Sending…';
      const summary = [
        `Project: ${state.project || 'Not specified'}`,
        `Material: ${state.material || 'Not specified'}`,
        `Size: ${state.size || 'N/A'}`,
        `Timeline: ${state.timeline || 'N/A'}`,
        `Notes: ${notes || 'None'}`
      ].join('\n');
      const payload = {
        fullName, phone, email,
        projectType: state.project || 'Not specified',
        material: state.material || 'Not specified',
        message: summary,
        source: `Website Form - ${source}`,
        website: input('website').value,
        attribution: window.StoneBellisimoAnalytics?.attribution?.() || undefined
      };
      try {
        const appCheck = await (window.StoneBellisimoAnalytics?.appCheckHeader?.() || Promise.resolve({}));
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...appCheck },
          body: JSON.stringify(payload)
        });
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body?.message || 'Request failed');
        }
        const first = fullName.split(/\s+/)[0];
        container.innerHTML = `<div class="sbf-done" role="status"><h3>Thank you${first ? `, ${esc(first)}` : ''}!</h3>
          <p>Your request is in. Cesar or Cristian will call or text you within one business day to set up your free in-home estimate.</p></div>`;
        options.onSuccess?.({ project: state.project, material: state.material });
      } catch (error) {
        track('form_error', { result: 'submission_failed', formStep: 5, placement: source });
        button.disabled = false;
        button.textContent = 'Get My Free Estimate';
        let note = form.querySelector('.sbf-fail');
        if (!note) {
          note = document.createElement('p');
          note.className = 'sbf-fine sbf-fail';
          note.style.color = '#c0392b';
          button.after(note);
        }
        note.innerHTML = `We couldn't send that just now. Please try again, or call <a href="tel:${OFFICE.tel}">${OFFICE.display}</a>.`;
      }
    });
    return form;
  }

  window.StoneEstimateForm = { mount };
}());
