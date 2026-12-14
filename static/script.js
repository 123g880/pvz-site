'use strict';
document.addEventListener('DOMContentLoaded', () => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const burger = $('.menu-toggle');
  const nav = $('#main-nav');
  const closeMenu = () => {
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    nav.classList.remove('is-open');
  };
  burger.addEventListener('click', () => {
    const open = burger.getAttribute('aria-expanded') !== 'true';
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('is-open', open);
  });
  $$('a[href^="#"]').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('click', e => { if (!e.target.closest('.header')) closeMenu(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); burger.focus(); }
  });
  matchMedia('(max-width: 900px)').addEventListener('change', closeMenu);

  const leadDialog = $('#modal-form');
  const privacyDialog = $('#modal-privacy');
  const successDialog = $('#modal-success');
  let privacyOrigin = null;
  let privacyFocus = null;
  let submissionFocus = null;
  $$('dialog').forEach(dialog => {
    $('.dialog-close', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const b = dialog.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
    });
  });
  $$('.modal-trigger').forEach(trigger => trigger.addEventListener('click', () => {
    closeMenu();
    $('#modal-title').textContent = trigger.dataset.title || 'Обсудить проект';
    $('.form-error', leadDialog).textContent = '';
    leadDialog.showModal();
  }));
  $$('.privacy-trigger').forEach(trigger => trigger.addEventListener('click', () => {
    privacyOrigin = trigger.closest('dialog');
    privacyFocus = trigger;
    if (privacyOrigin) privacyOrigin.close();
    privacyDialog.showModal();
  }));
  $('.privacy-back').addEventListener('click', () => privacyDialog.close());
  privacyDialog.addEventListener('close', () => {
    if (privacyOrigin) { privacyOrigin.showModal(); privacyFocus?.focus(); }
    privacyOrigin = null;
  });
  $('.success-close').addEventListener('click', () => successDialog.close());
  successDialog.addEventListener('close', () => submissionFocus?.focus());

  const normalizePhone = value => {
    let d = value.replace(/\D/g, '');
    if (d.length === 10 && d.startsWith('9')) d = '7' + d;
    if (d.startsWith('8')) d = '7' + d.slice(1);
    return d;
  };
  const formatPhone = value => {
    let d = value.replace(/\D/g, '');
    if (!d) return '';
    if (d.startsWith('8')) d = '7' + d.slice(1);
    if (d.startsWith('9')) d = '7' + d;
    if (!d.startsWith('7')) return '+' + d.slice(0, 15);
    const r = d.slice(1, 11);
    return '+7' + (r ? ' (' + r.slice(0, 3) : '') + (r.length >= 3 ? ')' : '') + (r.length > 3 ? ' ' + r.slice(3, 6) : '') + (r.length > 6 ? '-' + r.slice(6, 8) : '') + (r.length > 8 ? '-' + r.slice(8, 10) : '');
  };
  $$('input[type="tel"]').forEach(input => {
    input.addEventListener('input', event => {
      if (!event.inputType?.startsWith('delete') && input.selectionStart === input.value.length) input.value = formatPhone(input.value);
      input.removeAttribute('aria-invalid');
      const error = $('#' + input.id + '-error');
      if (error) error.textContent = '';
    });
    input.addEventListener('blur', () => { input.value = formatPhone(input.value); });
  });

  let currentLine = 'beton';
  const grids = {beton: $('#grid-beton'), subsidies: $('#grid-subsidies')};
  const options = line => $$('.service-option', grids[line]);
  const selectedOptions = () => options(currentLine).filter(o => o.classList.contains('is-selected'));
  function updateSummary() {
    const selected = selectedOptions(), n = selected.length;
    $('#summary-line').textContent = 'Линейка «' + (currentLine === 'beton' ? 'Бетон' : 'Субсидия') + '»';
    $('#summary-count').textContent = new Intl.NumberFormat('ru-RU').format(n);
    $('#summary-unit').textContent = n % 10 === 1 && n % 100 !== 11 ? 'услуга выбрана' : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'услуги выбраны' : 'услуг выбрано';
    const items = selected.map(o => o.dataset.name);
    if (!n) items.push('Выберите услуги из списка');
    $('#summary-services').replaceChildren(...items.map(text => {
      const li = document.createElement('li'); li.textContent = text; return li;
    }));
  }
  function setLine(line) {
    currentLine = line;
    $$('[data-line]').forEach(button => {
      const active = button.dataset.line === line;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    Object.entries(grids).forEach(([key, grid]) => { grid.hidden = key !== line; });
    $$('[data-table]').forEach(table => { table.hidden = table.dataset.table !== line; });
    $('#line-description').textContent = line === 'beton' ? 'Для помещений без отделки: стяжка, стены, плитка, потолок и коммуникации.' : 'Для помещений с отделкой: подготовка стен, покраска, обои и электрика.';
    $('#config-hint').textContent = line === 'beton' ? 'Четыре базовые услуги уже включены. Добавьте оборудование и оформление.' : 'Выберите нужные работы для помещения с готовой отделкой.';
    updateSummary();
  }
  $$('[data-line]').forEach(button => button.addEventListener('click', () => setLine(button.dataset.line)));
  $$('.service-option:not(:disabled)').forEach(button => button.addEventListener('click', () => {
    const selected = !button.classList.contains('is-selected');
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    updateSummary();
  }));
  $('.reset-options').addEventListener('click', () => {
    options(currentLine).forEach(o => {
      o.classList.toggle('is-selected', o.disabled); o.setAttribute('aria-pressed', String(o.disabled));
    });
    updateSummary();
  });
  $$('.package-select').forEach(button => button.addEventListener('click', () => {
    const level = {basic: 0, medium: 1, premium: 2}[button.dataset.package];
    const list = options(currentLine);
    list.forEach((o, i) => {
      const selected = i < 4 || (level >= 1 && i < 7) || (level === 2 && i < list.length - 1);
      o.classList.toggle('is-selected', selected); o.setAttribute('aria-pressed', String(selected));
    });
    updateSummary();
    $('#configurator').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    const heading = $('#configurator h2'); heading.tabIndex = -1; heading.focus({preventScroll: true});
  }));
  updateSummary();

  const submissions = new WeakMap();
  async function submitLead(form, payload, phoneInput) {
    const error = $('.form-error', form); error.textContent = '';
    const nameInput = $('[name="name"]', form);
    if (nameInput && !nameInput.value.trim()) {
      $('#name-error').textContent = 'Укажите, как к вам обращаться.';
      nameInput.setAttribute('aria-invalid', 'true'); nameInput.setAttribute('aria-describedby', 'name-error'); nameInput.focus(); return;
    }
    const phone = normalizePhone(phoneInput.value);
    if (!/^7\d{10}$/.test(phone)) {
      $('#' + phoneInput.id + '-error').textContent = 'Введите российский номер целиком: +7 и ещё 10 цифр.';
      phoneInput.setAttribute('aria-invalid', 'true'); phoneInput.focus(); return;
    }
    const consent = $('[name="consent"]', form);
    if (!consent.checked) {
      error.textContent = 'Для отправки подтвердите согласие на обработку данных.';
      consent.setAttribute('aria-invalid', 'true'); consent.focus(); return;
    }
    if (form.id === 'configurator-form' && !selectedOptions().length) {
      error.textContent = 'Выберите хотя бы одну услугу для расчёта.'; return;
    }
    const button = $('button[type="submit"]', form);
    if (button.disabled) return;
    const label = button.innerHTML;
    button.disabled = true; button.setAttribute('aria-busy', 'true'); button.textContent = 'Отправляем…'; form.setAttribute('aria-busy', 'true');
    try {
      const body = JSON.stringify({...payload, phone, consent:true, website:String(new FormData(form).get('website') || '')});
      let submission = submissions.get(form);
      if (!submission || submission.body !== body) {
        submission = {body, id:crypto.randomUUID()}; submissions.set(form, submission);
      }
      const response = await fetch('/api/lead', {method:'POST', headers:{'Content-Type':'application/json','Idempotency-Key':submission.id}, body, signal:AbortSignal.timeout(25000)});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const result = await response.json();
      if (result.status !== 'success') throw new Error('Unexpected response');
      submissionFocus = button;
      if (form.closest('dialog')) { leadDialog.close(); submissionFocus = document.activeElement; }
      submissions.delete(form);
      form.reset();
      $$('[aria-invalid]', form).forEach(input => input.removeAttribute('aria-invalid'));
      $$('.field-error', form).forEach(field => { field.textContent = ''; });
      successDialog.showModal();
    } catch (reason) {
      error.textContent = reason.name === 'TimeoutError' ? 'Сервер не ответил вовремя. Попробуйте ещё раз или позвоните: +7 (901) 710-98-81.' : 'Заявка не отправлена. Попробуйте ещё раз или позвоните: +7 (901) 710-98-81.';
    } finally {
      button.disabled = false; button.removeAttribute('aria-busy'); form.removeAttribute('aria-busy'); button.innerHTML = label;
    }
  }
  $('#lead-name').addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); $('#name-error').textContent = ''; });
  $$('[name="consent"]').forEach(input => input.addEventListener('change', () => { input.removeAttribute('aria-invalid'); $('.form-error', input.form).textContent = ''; }));
  $('#lead-form').addEventListener('submit', e => {
    e.preventDefault(); const data = new FormData(e.currentTarget);
    submitLead(e.currentTarget, {name:String(data.get('name') || '').trim(), city_area:String(data.get('city_area') || '').trim() || null, source:$('#modal-title').textContent}, $('#phone'));
  });
  $('#configurator-form').addEventListener('submit', e => {
    e.preventDefault();
    submitLead(e.currentTarget, {name:'Заявка из конфигуратора', city_area:'Тариф: ' + (currentLine === 'beton' ? 'Бетон' : 'Субсидия'), source:'Конфигуратор (' + currentLine + ')', services:selectedOptions().map(o => o.dataset.name)}, $('#config-phone'));
  });

  const gallery = $('#project-gallery');
  const slides = $$('.project-slide', gallery);
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  let project = 0, requestedProject = 0, slideDirection = 1, switching = false;
  let activeAnimations = [];
  const imagePromises = new WeakMap();
  const status = document.createElement('span');
  status.className = 'sr-only';
  status.setAttribute('aria-live', 'polite');
  gallery.after(status);
  slides.forEach((slide, i) => {
    slide.inert = i !== project;
    slide.setAttribute('aria-hidden', String(i !== project));
  });

  function prepareImages(slide) {
    return Promise.all($$('img', slide).map(image => {
      if (!imagePromises.has(image)) {
        image.loading = 'eager';
        const ready = image.decode ? image.decode().then(() => true).catch(() => false) : Promise.resolve(true);
        imagePromises.set(image, ready);
        // A failed request can be retried on the next click.
        ready.then(ok => { if (!ok) imagePromises.delete(image); });
      }
      return imagePromises.get(image);
    }));
  }

  // Keep the current photographs visible until the incoming pair is decoded.
  // Rapid input updates the destination instead of queuing every intermediate click.
  async function advanceProject() {
    if (switching || requestedProject === project) return;
    switching = true;
    gallery.setAttribute('aria-busy', 'true');
    const next = requestedProject;
    const ready = await prepareImages(slides[next]);
    if (next !== requestedProject) {
      switching = false;
      gallery.removeAttribute('aria-busy');
      void advanceProject();
      return;
    }
    if (ready.some(ok => !ok)) {
      requestedProject = project;
      switching = false;
      gallery.removeAttribute('aria-busy');
      status.textContent = 'Не удалось загрузить фотографии. Попробуйте переключить объект ещё раз.';
      return;
    }
    status.textContent = '';
    const outgoing = slides[project], incoming = slides[next];
    incoming.hidden = false;
    incoming.inert = false;
    incoming.setAttribute('aria-hidden', 'false');
    outgoing.inert = true;
    outgoing.setAttribute('aria-hidden', 'true');
    incoming.style.zIndex = '2';
    $('#project-counter').textContent = (next + 1) + ' / ' + slides.length;

    if (!motionPreference.matches && typeof incoming.animate === 'function') {
      const direction = slideDirection;
      const timing = {duration:520, easing:'cubic-bezier(0.22, 1, 0.36, 1)', fill:'both'};
      activeAnimations = [
        outgoing.animate([
          {opacity:1, transform:'translateX(0)'},
          {opacity:0, transform:`translateX(${-direction * 12}px)`}
        ], timing),
        incoming.animate([
          {opacity:0, transform:`translateX(${direction * 20}px)`},
          {opacity:1, transform:'translateX(0)'}
        ], timing)
      ];
      await Promise.all(activeAnimations.map(animation => animation.finished.catch(() => {})));
    }
    slides.forEach((slide, i) => {
      slide.hidden = i !== next;
      slide.inert = i !== next;
      slide.setAttribute('aria-hidden', String(i !== next));
      slide.style.removeProperty('z-index');
    });
    activeAnimations.forEach(animation => animation.cancel());
    activeAnimations = [];
    project = next;
    switching = false;
    gallery.removeAttribute('aria-busy');
    if (requestedProject !== project) void advanceProject();
  }
  function showProject(index, direction) {
    requestedProject = (index + slides.length) % slides.length;
    slideDirection = direction;
    void advanceProject();
  }
  $('#project-prev').addEventListener('click', () => showProject(requestedProject - 1, -1));
  $('#project-next').addEventListener('click', () => showProject(requestedProject + 1, 1));
  gallery.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const direction = e.key === 'ArrowRight' ? 1 : -1;
      showProject(requestedProject + direction, direction);
    }
  });
  let startX = null, startY = null;
  gallery.addEventListener('touchstart', e => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, {passive:true});
  gallery.addEventListener('touchend', e => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
      const direction = dx < 0 ? 1 : -1;
      showProject(requestedProject + direction, direction);
    }
    startX = null;
  }, {passive:true});
  gallery.addEventListener('touchcancel', () => { startX = null; }, {passive:true});

  // Only this portfolio section reveals once; scrolling back never hides content.
  const projectsSection = $('#cases');
  const revealItems = [$('.section-heading', projectsSection), gallery, $('.project-note', projectsSection)];
  let revealObserver = null;
  if (!motionPreference.matches && typeof IntersectionObserver === 'function') {
    revealItems.forEach((item, i) => {
      item.classList.add('projects-reveal');
      item.style.setProperty('--reveal-delay', `${i * 80}ms`);
    });
    projectsSection.classList.add('is-reveal-ready');
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        revealObserver.unobserve(entry.target);
      });
    }, {threshold:0.08, rootMargin:'0px 0px -24px 0px'});
    revealItems.forEach(item => revealObserver.observe(item));
    // Keyboard users should never focus an invisible control during a reveal.
    projectsSection.addEventListener('focusin', () => {
      revealItems.forEach(item => item.classList.add('is-revealed'));
      revealObserver.disconnect();
    });
  }
  motionPreference.addEventListener('change', event => {
    if (!event.matches) return;
    activeAnimations.forEach(animation => animation.finish());
    revealItems.forEach(item => item.classList.add('is-revealed'));
    revealObserver?.disconnect();
  });
});
