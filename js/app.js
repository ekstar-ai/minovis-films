document.addEventListener('DOMContentLoaded', () => {
  // 1. Right-Side Light Drawer Controls (shared across index, services, contact)
  const drawer = document.getElementById('lightDrawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const drawerOpenBtn = document.getElementById('drawerOpenBtn');
  const drawerCloseBtn = document.getElementById('drawerCloseBtn');

  function setDrawerState(open) {
    if (!drawer || !drawerBackdrop || !drawerOpenBtn) return;
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    drawerOpenBtn.setAttribute('aria-expanded', String(open));
    drawerBackdrop.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }
    // System-theme logo switcher (also updates if OS theme changes live)
  const themeMedia = window.matchMedia('(prefers-color-scheme: light)');

  function syncThemeLogos() {
    const isLight = themeMedia.matches;
    document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');

    document.querySelectorAll('.navbar .brand-logo--dark').forEach((img) => {
      img.style.display = isLight ? 'none' : 'block';
    });

    document.querySelectorAll('.navbar .brand-logo--light').forEach((img) => {
      img.style.display = isLight ? 'block' : 'none';
    });
  }

  syncThemeLogos();
  if (typeof themeMedia.addEventListener === 'function') {
    themeMedia.addEventListener('change', syncThemeLogos);
  } else if (typeof themeMedia.addListener === 'function') {
    themeMedia.addListener(syncThemeLogos);
  }
  

  drawerOpenBtn?.addEventListener('click', () => setDrawerState(true));
  drawerCloseBtn?.addEventListener('click', () => setDrawerState(false));
  drawerBackdrop?.addEventListener('click', () => setDrawerState(false));
  drawer?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setDrawerState(false));
  });

  // 2. Smart Flexible Back Button (if present)
  const backBtn = document.querySelector('.back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', (e) => {
      if (document.referrer && document.referrer.includes(window.location.host)) {
        e.preventDefault();
        window.history.back();
      }
    });
  }

  // 3. Portfolio & Service Category Filtering
  const filterBtns = document.querySelectorAll('.filter-btn');
  const videoCards = document.querySelectorAll('.video-card');
  const serviceCards = document.querySelectorAll('.service-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');

      videoCards.forEach((card) => {
        const match = filter === 'all' || card.getAttribute('data-category') === filter;
        card.style.display = match ? '' : 'none';
      });

      serviceCards.forEach((card) => {
        const match = filter === 'all' || card.getAttribute('data-category') === filter;
        card.classList.toggle('hide', !match);
      });
    });
  });

  // 4. Interactive Auto-Scrolling Story Strip + Full-Screen Lightbox
  const marquee = document.getElementById('storyMarquee');
  const track = document.getElementById('storyTrack');
  const lightbox = document.getElementById('storyLightbox');
  const lightboxBackdrop = document.getElementById('storyLightboxBackdrop');
  const lightboxImg = document.getElementById('storyLightboxImg');
  const lightboxTitle = document.getElementById('storyLightboxTitle');
  const lightboxDesc = document.getElementById('storyLightboxDesc');

  let isPaused = false;

  if (marquee && track) {
    if (!track.dataset.cloned) {
      const originals = Array.from(track.children);
      originals.forEach((card) => {
        const clone = card.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        track.appendChild(clone);
      });
      track.dataset.cloned = 'true';
    }

    let direction = -1;
    const speed = 0.75;

    let isDragging = false;
    let startX = 0;
    let startScrollLeft = 0;
    let totalDragDistance = 0;

    function stepScroll() {
      if (!isPaused && !isDragging) {
        marquee.scrollLeft += speed * direction;
        const halfWidth = track.scrollWidth / 2;

        if (halfWidth > 0) {
          if (marquee.scrollLeft >= halfWidth) {
            marquee.scrollLeft -= halfWidth;
          } else if (marquee.scrollLeft <= 1) {
            marquee.scrollLeft += halfWidth;
          }
        }
      }
      requestAnimationFrame(stepScroll);
    }

    requestAnimationFrame(() => {
      const halfWidth = track.scrollWidth / 2;
      if (halfWidth > 0 && marquee.scrollLeft === 0) {
        marquee.scrollLeft = halfWidth * 0.25;
      }
      requestAnimationFrame(stepScroll);
    });

    marquee.addEventListener('pointerdown', (e) => {
      isDragging = true;
      startX = e.clientX;
      startScrollLeft = marquee.scrollLeft;
      totalDragDistance = 0;
    });

    marquee.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      totalDragDistance = Math.max(totalDragDistance, Math.abs(dx));
      marquee.scrollLeft = startScrollLeft - dx;
    });

    function endSwipe(e) {
      if (!isDragging) return;
      isDragging = false;

      const dx = (typeof e.clientX === 'number' ? e.clientX : startX) - startX;

      if (Math.abs(dx) > 18) {
        direction = dx > 0 ? 1 : -1;
        isPaused = false;
        marquee.classList.remove('is-paused');
      } else if (totalDragDistance < 8) {
        const clickedCard = e.target.closest('.story-card');
        if (!clickedCard) {
          isPaused = !isPaused;
          marquee.classList.toggle('is-paused', isPaused);
        }
      }
    }

    marquee.addEventListener('pointerup', endSwipe);
    marquee.addEventListener('pointercancel', endSwipe);

    marquee.addEventListener('click', (e) => {
      if (totalDragDistance > 10) return;
      const card = e.target.closest('.story-card');
      if (!card) return;

      const src = card.getAttribute('data-full-src') || card.querySelector('img')?.src;
      const title = card.getAttribute('data-title') || '';
      const desc = card.getAttribute('data-story') || '';

      openStoryLightbox(src, title, desc);
    });
  }

  function openStoryLightbox(src, title, desc) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = title;
    if (lightboxTitle) lightboxTitle.textContent = title;
    if (lightboxDesc) lightboxDesc.textContent = desc;

    isPaused = true;
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    history.pushState({ storyLightboxOpen: true }, '');
  }

  function closeStoryLightbox(fromPopState = false) {
    if (!lightbox || !lightbox.classList.contains('open')) return;

    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    lightboxImg.src = '';
    document.body.style.overflow = '';
    isPaused = false;

    if (!fromPopState && history.state && history.state.storyLightboxOpen) {
      history.back();
    }
  }

  lightboxBackdrop?.addEventListener('click', (e) => {
    if (!e.target.closest('.story-lightbox-frame img')) {
      closeStoryLightbox(false);
    }
  });

  window.addEventListener('popstate', () => {
    if (lightbox && lightbox.classList.contains('open')) {
      closeStoryLightbox(true);
    }
  });

  // 5. Contact Page: ?service= Pre-Select, Copy Email, Formspree, WhatsApp Brief
  const copyBtn = document.getElementById('copy-email-btn');
  const emailTextEl = document.getElementById('email-address-text');
  const toast = document.getElementById('toast');
  const projectForm = document.getElementById('projectForm');
  const waBtn = document.getElementById('sendWhatsappBrief');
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

  copyBtn?.addEventListener('click', () => {
    const email = emailTextEl ? emailTextEl.textContent.trim() : '';
    if (!email) return;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email)
        .then(() => showToast('Email copied to clipboard!'))
        .catch(() => showToast('Could not copy email. Tap the email address directly.'));
    } else {
      showToast(email);
    }
  });

  projectForm?.addEventListener('submit', async (e) => {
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

  waBtn?.addEventListener('click', () => {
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

  // 6. Single Escape Handler (closes Drawer or Video Modal)
  document.addEventListener('keydown', (e) => {
    if (drawer?.classList.contains('open') && e.key === 'Escape') {
      setDrawerState(false);
      return;
    }

    const videoModal = document.getElementById('videoModal');
    const localPlayer = document.getElementById('localVideoPlayer');
    if (!videoModal || !videoModal.classList.contains('active')) return;

    if (e.key === 'Escape') {
      closeModal();
    } else if (e.code === 'Space' && localPlayer && localPlayer.style.display !== 'none') {
      e.preventDefault();
      localPlayer.paused ? localPlayer.play() : localPlayer.pause();
    }
  });
});

// 7. Theater-Mode Video Modal Controls
const modal = document.getElementById('videoModal');
const localPlayer = document.getElementById('localVideoPlayer');
const videoFrame = document.getElementById('modalVideoFrame');
const modalTitle = document.getElementById('modalTitle');
const modalDescription = document.getElementById('modalDescription');
const modalMeta = document.getElementById('modalMeta');

function normalizeVideoUrl(url) {
  if (!url) return '';

  const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
  if (shortMatch && shortMatch[1]) {
    return `https://www.youtube.com/embed/${shortMatch[1]}`;
  }

  const watchMatch = url.match(/[?&]v=([a-zA-Z0-9_-]+)/);
  if (watchMatch && watchMatch[1]) {
    return `https://www.youtube.com/embed/${watchMatch[1]}`;
  }

  return url;
}

function openModal(videoSrc, title = 'minovis FILMS', description = '', meta = {}) {
  if (!modal) return;

  if (modalTitle) modalTitle.textContent = title;
  if (modalDescription) modalDescription.textContent = description;

  if (modalMeta) {
    const parts = [
      meta.client ? `Client: ${meta.client}` : '',
      meta.role ? `Role: ${meta.role}` : '',
      meta.credits ? `Credits: ${meta.credits}` : '',
    ].filter(Boolean);
    modalMeta.textContent = parts.join(' • ');
    modalMeta.style.display = parts.length ? 'flex' : 'none';
  }

  const formattedSrc = normalizeVideoUrl(videoSrc);
  const isEmbed =
    formattedSrc.includes('youtube.com/embed') ||
    formattedSrc.includes('player.vimeo.com');

  modal.style.display = 'flex';
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';

  if (isEmbed && videoFrame) {
    if (localPlayer) {
      localPlayer.pause();
      localPlayer.style.display = 'none';
    }
    videoFrame.style.display = 'block';
    const separator = formattedSrc.includes('?') ? '&' : '?';
    videoFrame.src = `${formattedSrc}${separator}autoplay=1`;
  } else if (localPlayer) {
    if (videoFrame) {
      videoFrame.src = '';
      videoFrame.style.display = 'none';
    }
    localPlayer.style.display = 'block';
    localPlayer.src = formattedSrc;
    localPlayer.load();
    localPlayer.play().catch(() => {
      localPlayer.controls = true;
    });
  }
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove('active');
  modal.style.display = 'none';

  if (localPlayer) {
    localPlayer.pause();
    localPlayer.removeAttribute('src');
    localPlayer.load();
  }
  if (videoFrame) {
    videoFrame.src = '';
  }

  document.body.style.overflow = '';
}

function closeModalOnOutsideClick(event) {
  if (event.target === modal) {
    closeModal();
  }
}
