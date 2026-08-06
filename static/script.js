document.addEventListener('DOMContentLoaded', () => {
  // 1. Мобильное меню (Бургер)
  const burger = document.querySelector('.header__burger');
  const nav = document.querySelector('.header__nav');

  if (burger && nav) {
    burger.addEventListener('click', () => {
      nav.classList.toggle('active');
      document.body.classList.toggle('menu-open');
    });
  }

  // 2. Плавный скролл по якорным ссылкам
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

  // 3. Управление модальными окнами (Заявка / Политика)
  const modalForm = document.getElementById('modal-form');
  const modalPrivacy = document.getElementById('modal-privacy');
  const modalTitle = document.getElementById('modal-title');
  const modalTriggers = document.querySelectorAll('.modal-trigger');
  const privacyTriggers = document.querySelectorAll('.privacy-trigger');
  const leadForm = document.getElementById('lead-form');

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
    modalForm.querySelector('.modal__close').addEventListener('click', closeModalForm);
    modalForm.querySelector('.modal__overlay').addEventListener('click', closeModalForm);
  }

  if (modalPrivacy) {
    modalPrivacy.querySelector('.modal__close').addEventListener('click', closePrivacyModal);
    modalPrivacy.querySelector('.modal__overlay').addEventListener('click', closePrivacyModal);
    const backBtn = modalPrivacy.querySelector('.privacy-back-btn');
    if (backBtn) backBtn.addEventListener('click', closePrivacyModal);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModalForm();
      closePrivacyModal();
    }
  });

  if (leadForm) {
    const submitBtn = document.getElementById('lead-submit');

    leadForm.addEventListener('submit', async (e) => {
      e.preventDefault();
	// Проверка длины номера перед отправкой
      const rawPhone = phoneInput ? phoneInput.value.replace(/\D/g, '') : '';
      if (rawPhone.length < 10 || rawPhone.length > 11) {
        if (phoneError) {
          phoneError.textContent = 'Некорректно введён номер (необходимо 10–11 цифр)';
          phoneError.style.display = 'block';
        }
        if (phoneInput) {
          phoneInput.classList.add('input-invalid');
          phoneInput.focus();
        }
        return; // Отменяем отправку формы
      }
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправка...';
      }

      const formData = new FormData(leadForm);
      const payload = {
        name: String(formData.get('name') || '').trim(),
        phone: String(formData.get('phone') || '').trim(),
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

        alert('Спасибо! Ваша заявка успешно отправлена.');
        leadForm.reset();
        closeModalForm();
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
});

document.addEventListener('DOMContentLoaded', () => {
  // 1. Мобильное меню (Бургер)
  const burger = document.querySelector('.header__burger');
  const nav = document.querySelector('.header__nav');

  if (burger && nav) {
    burger.addEventListener('click', () => {
      nav.classList.toggle('active');
      document.body.classList.toggle('menu-open');
    });
  }

  // 2. Плавный скролл по якорным ссылкам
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

  // 3. Управление модальными окнами (Заявка / Политика)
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
    // Сброс ошибок при закрытии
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
    modalForm.querySelector('.modal__close').addEventListener('click', closeModalForm);
    modalForm.querySelector('.modal__overlay').addEventListener('click', closeModalForm);
  }

  if (modalPrivacy) {
    modalPrivacy.querySelector('.modal__close').addEventListener('click', closePrivacyModal);
    modalPrivacy.querySelector('.modal__overlay').addEventListener('click', closePrivacyModal);
    const backBtn = modalPrivacy.querySelector('.privacy-back-btn');
    if (backBtn) backBtn.addEventListener('click', closePrivacyModal);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModalForm();
      closePrivacyModal();
    }
  });

  // 4. Валидация ввода телефона (только цифры и проверка длины)
  if (phoneInput) {
    phoneInput.addEventListener('input', (e) => {
      // Удаляем любые нецифровые символы (буквы, символы, пробелы)
      e.target.value = e.target.value.replace(/\D/g, '');

      const digits = e.target.value;

      // Если пользователь начал вводить, но цифр меньше 10 — показываем подсказку
      if (digits.length > 0 && digits.length < 10) {
        phoneError.textContent = 'Некорректно введён номер (слишком короткий, нужно 10–11 цифр)';
        phoneError.style.display = 'block';
        phoneInput.classList.add('input-invalid');
      } else {
        phoneError.style.display = 'none';
        phoneInput.classList.remove('input-invalid');
      }
    });
  }

  // 5. Отправка формы с финальной валидацией
  if (leadForm) {
    const submitBtn = document.getElementById('lead-submit');

    leadForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Проверка телефона перед отправкой
      const rawPhone = phoneInput ? phoneInput.value.replace(/\D/g, '') : '';
      if (rawPhone.length < 10 || rawPhone.length > 11) {
        if (phoneError) {
          phoneError.textContent = 'Некорректно введён номер (необходимо 10–11 цифр)';
          phoneError.style.display = 'block';
        }
        if (phoneInput) {
          phoneInput.classList.add('input-invalid');
          phoneInput.focus();
        }
        return; // Прерываем отправку формы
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

        alert('Спасибо! Ваша заявка успешно отправлена.');
        leadForm.reset();
        closeModalForm();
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
});