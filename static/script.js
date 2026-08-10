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
  // 4. МАСКА ВВОДА НОМЕРА ТЕЛЕФОНА (+7 (XXX) XXX-XX-XX)
  // ==========================================================================
  if (phoneInput) {
    phoneInput.placeholder = '+7 (___) ___-__-__';

    phoneInput.addEventListener('input', (e) => {
      let input = e.target;
      let numbersValue = input.value.replace(/\D/g, '');
      let formattedValue = '';

      if (!numbersValue) {
        input.value = '';
        return;
      }

      if (['7', '8', '9'].indexOf(numbersValue[0]) > -1) {
        if (numbersValue[0] === '9') numbersValue = '7' + numbersValue;
        let firstSymbols = numbersValue[0] === '8' ? '8' : '+7';
        formattedValue = firstSymbols + ' ';

        if (numbersValue.length > 1) {
          formattedValue += '(' + numbersValue.substring(1, 4);
        }
        if (numbersValue.length >= 5) {
          formattedValue += ') ' + numbersValue.substring(4, 7);
        }
        if (numbersValue.length >= 8) {
          formattedValue += '-' + numbersValue.substring(7, 9);
        }
        if (numbersValue.length >= 10) {
          formattedValue += '-' + numbersValue.substring(9, 11);
        }
      } else {
        formattedValue = '+' + numbersValue.substring(0, 16);
      }

      input.value = formattedValue;

      if (numbersValue.length > 0 && numbersValue.length < 11) {
        if (phoneError) {
          phoneError.textContent = 'Введите номер полностью';
          phoneError.style.display = 'block';
        }
        phoneInput.classList.add('input-invalid');
      } else {
        if (phoneError) phoneError.style.display = 'none';
        phoneInput.classList.remove('input-invalid');
      }
    });

    phoneInput.addEventListener('keydown', (e) => {
      if (e.keyCode === 8 && e.target.value.replace(/\D/g, '').length === 1) {
        e.target.value = '';
      }
    });
  }

  // ==========================================================================
  // 5. ОКНО УСПЕШНОЙ ОТПРАВКИ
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
  // 6. ОТПРАВКА ФОРМЫ (ОБРАБОТКА И ОТПРАВКА НА СЕРВЕР)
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
  // 7. ФИКСИРОВАННЫЕ МАСКОТЫ (ТВОИ КООРДИНАТЫ)
  // ==========================================================================
  const mascotData = {
    "about": {
      "manager": { "left": 1365, "top": 217, "width": 413, "height": 316 },
      "worker": { "left": 143, "top": 216, "width": 350, "height": 287 }
    },
    "pricing": {
      "manager": { "left": 1462, "top": 1735, "width": 262, "height": 698 },
      "worker": { "left": 359, "top": 1849, "width": 202, "height": 184 }
    },
    "footer": {
      "manager": { "left": 1460, "top": -110, "width": 270, "height": 196 },
      "worker": { "left": 172, "top": -120, "width": 265, "height": 163 }
    }
  };

  document.querySelectorAll('.mascot-wrapper').forEach(wrapper => {
    const block = wrapper.dataset.block;
    const role = wrapper.dataset.role;

    if (mascotData[block] && mascotData[block][role]) {
      const { left, top, width, height } = mascotData[block][role];
      wrapper.style.left = `${left}px`;
      wrapper.style.top = `${top}px`;
      wrapper.style.width = `${width}px`;
      wrapper.style.height = `${height}px`;
    }
  });
});