document.addEventListener('DOMContentLoaded', () => {
  // 1. Portfolio Category Filtering
  const filterBtns = document.querySelectorAll('.filter-btn');
  const videoCards = document.querySelectorAll('.video-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');

      videoCards.forEach((card) => {
        if (filter === 'all' || card.getAttribute('data-category') === filter) {
          card.style.display = '';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  // 2. One-pass Story Strip + Full-Screen Lightbox
  const marquee = document.getElementById('storyMarquee');
  const track = document.getElementById('storyTrack');
  const lightbox = document.getElementById('storyLightbox');
  const backdrop = document.getElementById('storyLightboxBackdrop');
  const lightboxImg = document.getElementById('storyLightboxImg');
  const lightboxTitle = document.getElementById('storyLightboxTitle');
  const lightboxDesc = document.getElementById('storyLightboxDesc');

  if (!marquee || !track) return;

  // Move across the photos once, then return to the starting position and stop.
  // No cloned cards or infinite looping are needed.
  let isPaused = false;
  let isDragging = false;
  let isReturning = false;
  let hasFinished = false;
  const speed = 0.75;
  let startX = 0;
  let startScrollLeft = 0;
  let totalDragDistance = 0;
  let animationFrame = null;

  function stepScroll() {
    if (hasFinished) return;

    if (!isPaused && !isDragging) {
      const maxScroll = Math.max(0, marquee.scrollWidth - marquee.clientWidth);

      if (maxScroll <= 1) {
        hasFinished = true;
        return;
      }

      if (!isReturning) {
        marquee.scrollLeft = Math.min(maxScroll, marquee.scrollLeft + speed);
        if (marquee.scrollLeft >= maxScroll - 1) isReturning = true;
      } else {
        marquee.scrollLeft = Math.max(0, marquee.scrollLeft - speed);
        if (marquee.scrollLeft <= 1) {
          marquee.scrollLeft = 0;
          hasFinished = true;
          marquee.classList.remove('is-paused');
          return;
        }
      }
    }

    animationFrame = requestAnimationFrame(stepScroll);
  }

  // Wait for images to load so the scroll distance is measured correctly.
  const startStoryMotion = () => {
    if (!animationFrame && !hasFinished) animationFrame = requestAnimationFrame(stepScroll);
  };
  const storyImages = Array.from(track.querySelectorAll('img'));
  if (storyImages.every((img) => img.complete)) {
    startStoryMotion();
  } else {
    let pendingImages = storyImages.filter((img) => !img.complete).length;
    storyImages.forEach((img) => {
      if (!img.complete) {
        const onImageDone = () => {
          pendingImages -= 1;
          if (pendingImages <= 0) startStoryMotion();
        };
        img.addEventListener('load', onImageDone, { once: true });
        img.addEventListener('error', onImageDone, { once: true });
      }
    });
  }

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

  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      if (!e.target.closest('.story-lightbox-frame img')) {
        closeStoryLightbox(false);
      }
    });
  }

  window.addEventListener('popstate', () => {
    if (lightbox && lightbox.classList.contains('open')) {
      closeStoryLightbox(true);
    }
  });
});

 
  // 3. Theater-Mode Video Modal Controls (Local MP4 + YouTube Embeds)
const modal = document.getElementById('videoModal');
const localPlayer = document.getElementById('localVideoPlayer');
const videoFrame = document.getElementById('modalVideoFrame');
const modalTitle = document.getElementById('modalTitle');
const modalDescription = document.getElementById('modalDescription');

function normalizeVideoUrl(url) {
  if (!url) return '';

  // youtu.be/VIDEO_ID -> https://www.youtube.com/embed/VIDEO_ID
  const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
  if (shortMatch && shortMatch[1]) {
    return `https://www.youtube.com/embed/${shortMatch[1]}`;
  }

  // youtube.com/watch?v=VIDEO_ID -> https://www.youtube.com/embed/VIDEO_ID
  const watchMatch = url.match(/[?&]v=([a-zA-Z0-9_-]+)/);
  if (watchMatch && watchMatch[1]) {
    return `https://www.youtube.com/embed/${watchMatch[1]}`;
  }

  return url;
}

function openModal(videoSrc, title = 'minovis FILMS', description = '') {
  if (!modal) return;

  if (modalTitle) modalTitle.textContent = title;
  if (modalDescription) modalDescription.textContent = description;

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

document.addEventListener('keydown', (e) => {
  if (!modal || !modal.classList.contains('active')) return;

  if (e.key === 'Escape') {
    closeModal();
  } else if (e.code === 'Space' && localPlayer && localPlayer.style.display !== 'none') {
    e.preventDefault();
    localPlayer.paused ? localPlayer.play() : localPlayer.pause();
  }
});
