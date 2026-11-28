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

// 3. Theater-mode video modal (local MP4 + YouTube embeds)
const modal = document.getElementById('videoModal');
const localPlayer = document.getElementById('localVideoPlayer');
const videoFrame = document.getElementById('modalVideoFrame');
const modalTitle = document.getElementById('modalTitle');
const modalDescription = document.getElementById('modalDescription');
let youtubePlayer = null;
let youtubeApiPromise = null;
let modalSession = 0;

function loadYouTubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve, reject) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousCallback === 'function') previousCallback();
      resolve(window.YT);
    };
    let script = document.querySelector('script[data-youtube-iframe-api]');
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.dataset.youtubeIframeApi = 'true';
      script.onerror = () => reject(new Error('YouTube player API could not load.'));
      document.head.appendChild(script);
    }
  });
  return youtubeApiPromise;
}

function getYouTubeId(url) {
  try {
    const parsed = new URL(url, window.location.href);
    if (parsed.hostname === 'youtu.be') return parsed.pathname.slice(1).split('/')[0];
    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname === '/watch') return parsed.searchParams.get('v');
      const match = parsed.pathname.match(/\/embed\/([\w-]+)/);
      if (match) return match[1];
    }
  } catch (error) {
    console.warn('Invalid video URL:', error);
  }
  return null;
}

function normalizeVideoUrl(url) {
  const id = getYouTubeId(url);
  return id ? `https://www.youtube.com/embed/${id}` : (url || '');
}

function openModal(videoSrc, title = 'minovis FILMS', description = '') {
  if (!modal) return;
  const session = ++modalSession;
  if (modalTitle) modalTitle.textContent = title;
  if (modalDescription) modalDescription.textContent = description;

  modal.classList.add('active');
  modal.style.display = 'flex';
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  if (localPlayer) {
    localPlayer.pause();
    localPlayer.removeAttribute('src');
    localPlayer.load();
    localPlayer.style.display = 'none';
    // Closing the modal as soon as a local video reaches its end.
    localPlayer.onended = () => closeModal();
  }
  if (youtubePlayer && typeof youtubePlayer.destroy === 'function') {
    youtubePlayer.destroy();
    youtubePlayer = null;
  }
  if (videoFrame) {
    videoFrame.src = '';
    videoFrame.style.display = 'none';
  }

  const youtubeId = getYouTubeId(videoSrc);
  if (youtubeId && videoFrame) {
    videoFrame.style.display = 'block';
    loadYouTubeApi().then((YT) => {
      if (session !== modalSession || !modal.classList.contains('active')) return;
      youtubePlayer = new YT.Player('modalVideoFrame', {
        videoId: youtubeId,
        playerVars: { autoplay: 1, controls: 1, rel: 0, playsinline: 1 },
        events: {
          onStateChange: (event) => {
            if (event.data === YT.PlayerState.ENDED) closeModal();
          },
          onError: (event) => console.warn('YouTube playback error:', event.data)
        }
      });
    }).catch((error) => {
      console.error(error);
      if (session === modalSession) closeModal();
    });
  } else if (videoSrc && localPlayer) {
    localPlayer.style.display = 'block';
    localPlayer.src = videoSrc;
    localPlayer.load();
    localPlayer.play().catch(() => {
      // Autoplay can be blocked by browser settings; the controls remain available.
      localPlayer.controls = true;
    });
  }
}

function closeModal() {
  if (!modal) return;
  modalSession += 1;
  modal.classList.remove('active');
  modal.style.display = 'none';
  modal.setAttribute('aria-hidden', 'true');

  if (localPlayer) {
    localPlayer.pause();
    localPlayer.onended = null;
    localPlayer.removeAttribute('src');
    localPlayer.load();
    localPlayer.style.display = 'none';
  }
  if (youtubePlayer && typeof youtubePlayer.destroy === 'function') {
    youtubePlayer.destroy();
    youtubePlayer = null;
  }
  if (videoFrame) {
    videoFrame.src = '';
    videoFrame.style.display = 'none';
  }
  document.body.style.overflow = '';
}

function closeModalOnOutsideClick(event) {
  if (event.target === modal) closeModal();
}

document.addEventListener('keydown', (event) => {
  if (!modal || !modal.classList.contains('active')) return;
  if (event.key === 'Escape') closeModal();
  else if (event.code === 'Space' && localPlayer && localPlayer.style.display !== 'none') {
    const target = event.target;
    if (target && /INPUT|TEXTAREA|BUTTON/.test(target.tagName)) return;
    event.preventDefault();
    if (localPlayer.paused) localPlayer.play().catch(() => {});
    else localPlayer.pause();
  }
});
