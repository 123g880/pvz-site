document.addEventListener('DOMContentLoaded', () => {
  // ==========================================================================
  // 1. МОБИЛЬНОЕ МЕНЮ (БУРГЕР)
  // ==========================================================================
  const burger = document.querySelector('.header__burger');
  const nav = document.querySelector('.header__nav');

  if (burger && nav) {
    burger.addEventListener('click', () => {
      nav.classList.toggle('active');
      document.body.classList.toggle('menu-open');
    });
  }

  // ==========================================================================
  // 2. ПЛАВНЫЙ СКРОЛЛ ПО ЯКОРНЫМ ССЫЛКАМ
  // ==========================================================================
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const targetId = this.getAttribute('href');

      if (targetId === '#') return;

      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        if (nav && nav.classList.contains('active')) {
          nav.classList.remove('active');
          document.body.classList.remove('menu-open');
        }

        const headerOffset = 70;
        const elementPosition = targetElement.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    });
  });

  // ==========================================================================
  // 3. УПРАВЛЕНИЕ МОДАЛЬНЫМИ ОКНАМИ (ЗАЯВКА / ПОЛИТИКА / УСПЕХ)
  // ==========================================================================
  const modalForm = document.getElementById('modal-form');
  const modalPrivacy = document.getElementById('modal-privacy');
  const modalTitle = document.getElementById('modal-title');
  const modalTriggers = document.querySelectorAll('.modal-trigger');
  const privacyTriggers = document.querySelectorAll('.privacy-trigger');
  const leadForm = document.getElementById('lead-form');
  const phoneInput = document.getElementById('phone');
  const phoneError = document.getElementById('phone-error');

  const openModalForm = (title = 'Оставить заявку') => {
    if (modalTitle) modalTitle.textContent = title;
    closePrivacyModal();
    if (modalForm) {
      modalForm.classList.add('active');
      document.body.classList.add('modal-open');
    }
  };

  const closeModalForm = () => {
    if (modalForm) {
      modalForm.classList.remove('active');
      document.body.classList.remove('modal-open');
    }
    if (phoneError) phoneError.style.display = 'none';
    if (phoneInput) phoneInput.classList.remove('input-invalid');
  };

  const openPrivacyModal = () => {
    closeModalForm();
    if (modalPrivacy) {
      modalPrivacy.classList.add('active');
      document.body.classList.add('modal-open');
    }
  };

  const closePrivacyModal = () => {
    if (modalPrivacy) {
      modalPrivacy.classList.remove('active');
      document.body.classList.remove('modal-open');
    }
  };

  modalTriggers.forEach(trigger => {
    trigger.addEventListener('click', () => {
      const title = trigger.getAttribute('data-title') || 'Оставить заявку';
      openModalForm(title);
    });
  });

  privacyTriggers.forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      openPrivacyModal();
    });
  });

  if (modalForm) {
    const closeBtn = modalForm.querySelector('.modal__close');
    const overlay = modalForm.querySelector('.modal__overlay');
    if (closeBtn) closeBtn.addEventListener('click', closeModalForm);
    if (overlay) overlay.addEventListener('click', closeModalForm);
  }

  if (modalPrivacy) {
    const closeBtn = modalPrivacy.querySelector('.modal__close');
    const overlay = modalPrivacy.querySelector('.modal__overlay');
    const backBtn = modalPrivacy.querySelector('.privacy-back-btn');
    if (closeBtn) closeBtn.addEventListener('click', closePrivacyModal);
    if (overlay) overlay.addEventListener('click', closePrivacyModal);
    if (backBtn) backBtn.addEventListener('click', closePrivacyModal);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModalForm();
      closePrivacyModal();
      closeSuccessModal();
    }
  });

  // ==========================================================================
  // 4. ФУНКЦИЯ МАСКИ ТЕЛЕФОНА (+7 (XXX) XXX-XX-XX)
  // ==========================================================================
  function applyPhoneMask(input, errorElement) {
    if (!input) return;
    input.placeholder = '+7 (___) ___-__-__';

    input.addEventListener('input', (e) => {
      let val = e.target.value.replace(/\D/g, '');
      let formattedValue = '';

      if (!val) {
        e.target.value = '';
        return;
      }

      if (['7', '8', '9'].indexOf(val[0]) > -1) {
        if (val[0] === '9') val = '7' + val;
        let firstSymbols = val[0] === '8' ? '8' : '+7';
        formattedValue = firstSymbols + ' ';

        if (val.length > 1) {
          formattedValue += '(' + val.substring(1, 4);
        }
        if (val.length >= 5) {
          formattedValue += ') ' + val.substring(4, 7);
        }
        if (val.length >= 8) {
          formattedValue += '-' + val.substring(7, 9);
        }
        if (val.length >= 10) {
          formattedValue += '-' + val.substring(9, 11);
        }
      } else {
        formattedValue = '+' + val.substring(0, 16);
      }

      e.target.value = formattedValue;

      if (val.length > 0 && val.length < 11) {
        if (errorElement) {
          errorElement.textContent = 'Введите номер полностью';
          errorElement.style.display = 'block';
        }
        input.classList.add('input-invalid');
      } else {
        if (errorElement) errorElement.style.display = 'none';
        input.classList.remove('input-invalid');
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.keyCode === 8 && e.target.value.replace(/\D/g, '').length === 1) {
        e.target.value = '';
      }
    });
  }

  // Применяем маску к телефону в модальном окне
  applyPhoneMask(phoneInput, phoneError);

  // ==========================================================================
  // 5. МОДАЛЬНОЕ ОКНО УСПЕХА
  // ==========================================================================
  function showSuccessModal() {
    let modal = document.getElementById('successModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'successModal';
      modal.className = 'success-modal';
      modal.innerHTML = `
        <div class="success-modal__content">
          <div class="success-modal__icon">✓</div>
          <h3 class="success-modal__title">Заявка отправлена!</h3>
          <p class="success-modal__text">Ожидайте звонка, скоро свяжемся с вами! 😊</p>
          <button type="button" class="btn success-modal__btn" id="closeSuccessModal">Отлично</button>
        </div>
      `;
      document.body.appendChild(modal);

      modal.querySelector('#closeSuccessModal').addEventListener('click', closeSuccessModal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeSuccessModal();
      });
    }

    modal.classList.add('is-active');
    document.body.classList.add('modal-open');
  }

  function closeSuccessModal() {
    const modal = document.getElementById('successModal');
    if (modal) {
      modal.classList.remove('is-active');
      document.body.classList.remove('modal-open');
    }
  }

  // ==========================================================================
  // 6. ОТПРАВКА ОСНОВНОЙ ФОРМЫ (МОДАЛКИ)
  // ==========================================================================
  if (leadForm) {
    const submitBtn = document.getElementById('lead-submit');

    leadForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const rawPhone = phoneInput ? phoneInput.value.replace(/\D/g, '') : '';

      if (rawPhone.length < 11) {
        if (phoneError) {
          phoneError.textContent = 'Введите корректный номер (11 цифр)';
          phoneError.style.display = 'block';
        }
        if (phoneInput) {
          phoneInput.classList.add('input-invalid');
          phoneInput.focus();
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправка...';
      }

      const formData = new FormData(leadForm);
      const payload = {
        name: String(formData.get('name') || '').trim(),
        phone: rawPhone,
        city_area: String(formData.get('city_area') || '').trim() || null,
        source: modalTitle?.textContent || 'Оставить заявку',
      };

      try {
        const response = await fetch('/api/lead', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error('Request failed');
        }

        leadForm.reset();
        closeModalForm();
        showSuccessModal();
      } catch {
        alert('Не удалось отправить заявку. Попробуйте позже или позвоните нам.');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Отправить заявку';
        }
      }
    });
  }

  // ==========================================================================
  // 7. КОНФИГУРАТОР ТАРИФОВ (ТАБЫ, ПЛИТКИ И ОТПРАВКА)
  // ==========================================================================
  const configTabs = document.querySelectorAll('.config-tab');
  const grids = {
    beton: document.getElementById('grid-beton'),
    subsidies: document.getElementById('grid-subsidies')
  };
  const summaryLine = document.getElementById('summary-line');
  const summaryCount = document.getElementById('summary-count');
  const configForm = document.getElementById('configurator-form');
  const configPhone = document.getElementById('config-phone');
  const configPhoneError = document.getElementById('config-phone-error');
  const configSubmit = document.getElementById('config-submit');

  let currentLine = 'beton';

  // Применяем маску к инпуту конфигуратора
  applyPhoneMask(configPhone, configPhoneError);

  // Переключение табов конфигуратора
  configTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      configTabs.forEach(t => t.classList.remove('is-active'));
      tab.classList.add('is-active');

      currentLine = tab.dataset.line;
      if (summaryLine) {
        summaryLine.textContent = currentLine === 'beton' ? 'Бетон' : 'Субсидии';
      }

      Object.values(grids).forEach(g => { if (g) g.classList.remove('is-visible'); });
      if (grids[currentLine]) {
        grids[currentLine].classList.add('is-visible');
      }
      updateConfigCount();
    });
  });

  // Клик по опциональным плиткам
  document.querySelectorAll('.tile--selectable').forEach(tile => {
    tile.addEventListener('click', () => {
      tile.classList.toggle('is-selected');
      updateConfigCount();
    });
  });

  function updateConfigCount() {
    const activeGrid = grids[currentLine];
    if (activeGrid && summaryCount) {
      const selected = activeGrid.querySelectorAll('.tile.is-selected');
      summaryCount.textContent = selected.length;
    }
  }

  // Отправка заявки из конфигуратора
  if (configForm) {
    configForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const rawPhone = configPhone ? configPhone.value.replace(/\D/g, '') : '';
      if (rawPhone.length < 11) {
        if (configPhoneError) configPhoneError.style.display = 'block';
        if (configPhone) {
          configPhone.classList.add('input-invalid');
          configPhone.focus();
        }
        return;
      }

      const activeGrid = grids[currentLine];
      const selectedElements = activeGrid ? activeGrid.querySelectorAll('.tile.is-selected') : [];
      const selectedServices = Array.from(selectedElements).map(el => el.dataset.name);

      if (configSubmit) {
        configSubmit.disabled = true;
        configSubmit.textContent = 'Отправка...';
      }

      const payload = {
        name: 'Заявка из конфигуратора',
        phone: rawPhone,
        city_area: `Тариф: ${currentLine === 'beton' ? 'Бетон' : 'Субсидии'}`,
        source: `Конфигуратор (${currentLine})`,
        services: selectedServices
      };

      try {
        const response = await fetch('/api/lead', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error('Request failed');

        configForm.reset();
        showSuccessModal();
      } catch {
        alert('Не удалось отправить заявку. Попробуйте позже или позвоните нам.');
      } finally {
        if (configSubmit) {
          configSubmit.disabled = false;
          configSubmit.textContent = 'Оставить заявку';
        }
      }
    });
  }

  // ==========================================================================
  // 8. ГАЛЕРЕЯ-СЛАЙДЕР (ДО/ПОСЛЕ)
  // ==========================================================================
  const sliderTrack = document.getElementById('sliderTrack');
  const sliderPrev = document.getElementById('sliderPrev');
  const sliderNext = document.getElementById('sliderNext');
  const sliderDots = document.getElementById('sliderDots');
  const slides = document.querySelectorAll('.gallery-slide');
  let currentSlide = 0;
  const totalSlides = slides.length;

  const galleryImages = {
    'до_1': 'img/до_1.jpg',
    'после_1': 'img/после_1.jpg',
    'до_2': 'img/до_2.jpg',
    'после_2': 'img/после_2.jpg',
    'до_3': 'img/до_3.jpg',
    'после_3': 'img/после_3.jpg'
  };

  // Подставляем реальные пути к фото (заглушки)
  document.querySelectorAll('.gallery-slide__img').forEach(img => {
    const key = img.getAttribute('data-src');
    if (key && galleryImages[key]) {
      img.src = galleryImages[key];
    } else {
      // Если картинки нет — показываем плейсхолдер
      img.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect width="400" height="300" fill="%23f0f2f5"/%3E%3Ctext x="200" y="150" font-family="Arial" font-size="16" fill="%23999" text-anchor="middle"%3E%3C%2Ftext%3E%3C%2Fsvg%3E';
    }
  });

  // Создаём точки-индикаторы
  for (let i = 0; i < totalSlides; i++) {
    const dot = document.createElement('button');
    dot.className = 'gallery-slider__dot' + (i === 0 ? ' is-active' : '');
    dot.setAttribute('data-index', i);
    dot.addEventListener('click', () => goToSlide(i));
    sliderDots.appendChild(dot);
  }

  function goToSlide(index) {
    if (index < 0) index = totalSlides - 1;
    if (index >= totalSlides) index = 0;
    currentSlide = index;
    sliderTrack.style.transform = `translateX(-${currentSlide * 100}%)`;

    // Обновляем активную точку
    document.querySelectorAll('.gallery-slider__dot').forEach((dot, i) => {
      dot.classList.toggle('is-active', i === currentSlide);
    });
  }

  sliderPrev.addEventListener('click', () => goToSlide(currentSlide - 1));
  sliderNext.addEventListener('click', () => goToSlide(currentSlide + 1));

  // Клавиатурная навигация
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') goToSlide(currentSlide - 1);
    if (e.key === 'ArrowRight') goToSlide(currentSlide + 1);
  });

  // Свайп для мобильных
  let touchStartX = 0;
  let touchEndX = 0;
  const slider = document.getElementById('gallerySlider');

  slider.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  });

  slider.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    const diff = touchStartX - touchEndX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) goToSlide(currentSlide + 1);
      else goToSlide(currentSlide - 1);
    }
  });
});

  // ==========================================================================
  // 9. ССЫЛКИ НА МЕССЕНДЖЕРЫ (ЗАГЛУШКИ)
  // ==========================================================================
  const whatsappLink = document.getElementById('whatsapp-link');
  const telegramLink = document.getElementById('telegram-link');

  // Ссылки-заглушки — замените на свои
  const WHATSAPP_URL = 'https://wa.me/79266969673';  // Вставьте свою ссылку на WhatsApp
  const TELEGRAM_URL = 'https://t.me/Lane_stroy';   // Вставьте свою ссылку на Telegram

  if (whatsappLink) {
    whatsappLink.href = WHATSAPP_URL;
  }

  if (telegramLink) {
    telegramLink.href = TELEGRAM_URL;
  }