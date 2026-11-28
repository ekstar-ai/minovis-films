document.addEventListener('DOMContentLoaded', () => {
  const copyBtn = document.getElementById('copy-email-btn');
  const emailTextEl = document.getElementById('email-address-text');
  const toast = document.getElementById('toast');
  const projectForm = document.getElementById('projectForm');
  const waBtn = document.getElementById('sendWhatsappBrief');
  const backBtn = document.querySelector('.back-btn');
  const projectTypeSelect = document.getElementById('project-type');

  function showToast(message) {
    if (!toast) {
      alert(message);
      return;
    }
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3200);
  }

  // 1. Smart Back Button (if present)
  if (backBtn) {
    backBtn.addEventListener('click', (e) => {
      if (document.referrer && document.referrer.includes(window.location.host)) {
        e.preventDefault();
        window.history.back();
      }
    });
  }

  // 2. Auto-select service from URL ?service=... if present
  const urlParams = new URLSearchParams(window.location.search);
  const selectedService = urlParams.get('service');

  if (selectedService && projectTypeSelect) {
    const matchingOption = Array.from(projectTypeSelect.options).find(
      (opt) => opt.value.toLowerCase() === selectedService.toLowerCase()
    );

    if (matchingOption) {
      matchingOption.selected = true;
    } else {
      const newOption = new Option(selectedService, selectedService, true, true);
      projectTypeSelect.add(newOption);
    }
  }

  // 3. Copy Email to Clipboard
  if (copyBtn && emailTextEl) {
    copyBtn.addEventListener('click', () => {
      const email = emailTextEl.textContent.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email)
          .then(() => showToast('Email copied to clipboard!'))
          .catch(() => showToast('Could not copy email. Tap the email address directly.'));
      } else {
        showToast(email);
      }
    });
  }

  // 4. Send Project Brief via Formspree (Email)
  if (projectForm) {
    projectForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const action = projectForm.getAttribute('action') || '';

      if (!action.startsWith('https://formspree.io/f/')) {
        showToast('Formspree endpoint is not configured.');
        return;
      }

      try {
        const res = await fetch(action, {
          method: 'POST',
          body: new FormData(projectForm),
          headers: { Accept: 'application/json' },
        });

        if (res.ok) {
          projectForm.reset();
          showToast('Project brief sent! We will get back to you soon.');
        } else {
          showToast('Could not send brief. Try sending via WhatsApp instead.');
        }
      } catch {
        showToast('Network error. Try sending via WhatsApp instead.');
      }
    });
  }

  // 5. Send Pre-Filled Project Brief via WhatsApp
  if (waBtn) {
    waBtn.addEventListener('click', () => {
      const nameEl = document.getElementById('client-name');
      const emailEl = document.getElementById('client-email');
      const typeEl = document.getElementById('project-type');
      const detailsEl = document.getElementById('project-details');

      const name = nameEl ? nameEl.value.trim() : '';
      const email = emailEl ? emailEl.value.trim() : '';
      const projectType = typeEl && typeEl.value ? typeEl.value : 'Not specified';
      const details = detailsEl ? detailsEl.value.trim() : '';

      if (!name) {
        showToast('Please enter your name first.');
        nameEl?.focus();
        return;
      }

      if (!details) {
        showToast('Please enter your project details first.');
        detailsEl?.focus();
        return;
      }

      const message =
        `*NEW PROJECT BRIEF — minovis FILMS*\n` +
        `*Name:* ${name}\n` +
        `*Email:* ${email || 'Not provided'}\n` +
        `*Project Type:* ${projectType}\n` +
        `*Details & Timeline:* ${details}`;

      const phone = '265984219277';
      const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    });
  }
});
