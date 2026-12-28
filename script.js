/* =========================================================
   HARDWARE DETECTION (Works properly on Touch Laptops too)
========================================================= */
const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const isMobileDevice = window.matchMedia("(max-width: 900px)").matches || !hasFinePointer;

/* =========================================================
   CAD VIEWPORT HUD SETUP (Scroll Line, Crosshairs, Coords)
========================================================= */
const navbar = document.getElementById('navbar');
let scrollProgressEl = null;

if (navbar) {
  scrollProgressEl = document.createElement('div');
  scrollProgressEl.className = 'hud-scroll-progress';
  navbar.appendChild(scrollProgressEl);
}

const crosshairCards = document.querySelectorAll('.stat-card, .info-card, .linear-card, .footer-box');
crosshairCards.forEach(card => {
  ['tl', 'tr', 'bl', 'br'].forEach(pos => {
    const tick = document.createElement('span');
    tick.className = `cad-crosshair ${pos}`;
    tick.setAttribute('aria-hidden', 'true');
    card.appendChild(tick);
  });
});

let hudCoordsEl = null;
let hudXEl = null;
let hudYEl = null;
let hudScrollEl = null;

if (!isMobileDevice) {
  hudCoordsEl = document.createElement('div');
  hudCoordsEl.className = 'cad-hud-coords';
  hudCoordsEl.setAttribute('aria-hidden', 'true');
  hudCoordsEl.innerHTML = `
    <span class="cad-hud-dot"></span>
    <span>X <strong id="hud-x">0000</strong></span>
    <span>Y <strong id="hud-y">0000</strong></span>
    <span class="cad-hud-sep">/</span>
    <span>POS <strong id="hud-scroll">00%</strong></span>
  `;
  document.body.appendChild(hudCoordsEl);
  hudXEl = document.getElementById('hud-x');
  hudYEl = document.getElementById('hud-y');
  hudScrollEl = document.getElementById('hud-scroll');
}

function updateScrollProgress() {
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = docHeight > 0 ? Math.min(Math.max(window.scrollY / docHeight, 0), 1) : 0;

  if (scrollProgressEl) {
    scrollProgressEl.style.transform = `scaleX(${progress})`;
  }
  if (hudScrollEl) {
    hudScrollEl.textContent = `${String(Math.round(progress * 100)).padStart(2, '0')}%`;
  }
}

window.addEventListener('scroll', updateScrollProgress, { passive: true });
window.addEventListener('resize', updateScrollProgress, { passive: true });
updateScrollProgress();

/* =========================================================
   SMOOTH TRAILING CURSOR RING (Desktop Mouse Only)
========================================================= */
const outline = document.querySelector('.cursor-outline');

if (!isMobileDevice && outline) {
  let mouseX = 0, mouseY = 0;
  let outlineX = 0, outlineY = 0;
  let isCursorVisible = false;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    if (!isCursorVisible) {
      outlineX = mouseX;
      outlineY = mouseY;
      outline.classList.add('visible');
      isCursorVisible = true;
    }
  });

  document.addEventListener('mouseleave', () => {
    outline.classList.remove('visible');
    isCursorVisible = false;
  });

  document.querySelectorAll('iframe').forEach(frame => {
    frame.addEventListener('mouseenter', () => {
      outline.classList.remove('visible');
      isCursorVisible = false;
    });
  });

  function animateCursor() {
    let dx = mouseX - outlineX;
    let dy = mouseY - outlineY;
    outlineX += dx * 0.18;
    outlineY += dy * 0.18;
    outline.style.left = `${outlineX}px`;
    outline.style.top = `${outlineY}px`;
    requestAnimationFrame(animateCursor);
  }
  animateCursor();

  const interactables = document.querySelectorAll('a, button, .project-card, .close-btn, .overlay-img, .overlay-video, .compare-tab');
  interactables.forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
  });
}

/* =========================================================
   MAGNETIC UI ELEMENTS (Desktop Only)
========================================================= */
if (!isMobileDevice) {
  const magneticElements = document.querySelectorAll('.btn, .project-card, .stat-card');

  magneticElements.forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const position = el.getBoundingClientRect();
      const x = e.clientX - position.left - position.width / 2;
      const y = e.clientY - position.top - position.height / 2;
      
      el.style.transform = `translate(${x * 0.12}px, ${y * 0.12}px) scale(1.02)`;
    });

    el.addEventListener('mouseleave', () => {
      el.style.transform = 'translate(0px, 0px) scale(1)';
      el.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    });
    
    el.addEventListener('mouseenter', () => {
      el.style.transition = 'none';
    });
  });
}

/* =========================================================
   PROXIMITY BORDER GLOW + HUD COORDINATE ENGINE (Desktop)
========================================================= */
if (!isMobileDevice) {
  const glowElements = document.querySelectorAll('.stat-card, .info-card, .linear-card, .footer-box, .btn-secondary');
  let pointerX = -9999;
  let pointerY = -9999;
  let pointerActive = false;
  let glowRafScheduled = false;

  function renderProximityGlow() {
    glowRafScheduled = false;
    if (!pointerActive) return;

    glowElements.forEach(el => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mouse-x', `${pointerX - rect.left}px`);
      el.style.setProperty('--mouse-y', `${pointerY - rect.top}px`);
    });

    if (hudXEl && hudYEl) {
      hudXEl.textContent = String(Math.round(pointerX)).padStart(4, '0');
      hudYEl.textContent = String(Math.round(pointerY + window.scrollY)).padStart(4, '0');
    }
  }

  function scheduleGlowUpdate() {
    if (!glowRafScheduled) {
      glowRafScheduled = true;
      requestAnimationFrame(renderProximityGlow);
    }
  }

  window.addEventListener('mousemove', (e) => {
    pointerX = e.clientX;
    pointerY = e.clientY;

    if (!pointerActive) {
      pointerActive = true;
      document.body.classList.add('pointer-active');
      if (hudCoordsEl) hudCoordsEl.classList.add('visible');
    }
    scheduleGlowUpdate();
  });

  window.addEventListener('scroll', () => {
    if (pointerActive) scheduleGlowUpdate();
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    pointerActive = false;
    document.body.classList.remove('pointer-active');
    if (hudCoordsEl) hudCoordsEl.classList.remove('visible');
  });
}

/* =========================================================
   INTERACTIVE CAD-TO-REALITY SPLIT SLIDER
========================================================= */
const compareStage = document.getElementById('robocon2026-compare');

if (compareStage) {
  const compareRange = compareStage.querySelector('.compare-range');
  const cadImg = compareStage.querySelector('.compare-cad');
  const realImg = compareStage.querySelector('.compare-real');
  const badgeCad = compareStage.querySelector('.badge-cad');
  const badgeReal = compareStage.querySelector('.badge-real');
  const captionEl = document.getElementById('robocon2026-compare-caption');
  const compareTabs = document.querySelectorAll('.compare-tab');

  function setComparePosition(value) {
    const clamped = Math.min(Math.max(Number(value), 0), 100);
    compareStage.style.setProperty('--split', `${clamped}%`);
    if (compareRange) compareRange.value = clamped;
    if (badgeCad) badgeCad.classList.toggle('dimmed', clamped < 18);
    if (badgeReal) badgeReal.classList.toggle('dimmed', clamped > 82);
  }

  if (compareRange) {
    compareRange.addEventListener('input', (e) => {
      setComparePosition(e.target.value);
    });
  }

  compareTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      if (tab.classList.contains('active')) return;

      compareTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const newCad = tab.getAttribute('data-cad-src');
      const newReal = tab.getAttribute('data-real-src');
      const newCaption = tab.getAttribute('data-caption');

      cadImg.style.opacity = '0';
      realImg.style.opacity = '0';

      setTimeout(() => {
        cadImg.src = newCad;
        realImg.src = newReal;
        if (captionEl && newCaption) captionEl.textContent = newCaption;
        setComparePosition(50);
        cadImg.style.opacity = '1';
        realImg.style.opacity = '1';
      }, 150);
    });
  });

  setComparePosition(50);
}

/* =========================================================
   SCROLL REVEAL (Clean Mechanical Snap)
========================================================= */
const fadeUpObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    } else {
      entry.target.classList.remove('visible');
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

document.querySelectorAll('.fade-up').forEach((el) => fadeUpObserver.observe(el));

/* =========================================================
   CAD BACKGROUND SWITCHER
========================================================= */
const cadObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const targetCadId = entry.target.getAttribute('data-cad');
      
      document.querySelectorAll('.cad-bg-img').forEach(img => {
        img.classList.remove('active');
      });

      const activeCadImg = document.getElementById(targetCadId);
      if (activeCadImg) {
        activeCadImg.classList.add('active');
      }
    }
  });
}, { threshold: 0.35 });

document.querySelectorAll('.cad-trigger').forEach(section => cadObserver.observe(section));

/* =========================================================
   LIGHTBOX MODAL LOGIC (PAN & ZOOM CAD VIEWER)
========================================================= */
let lbScale = 1;
let lbPointX = 0;
let lbPointY = 0;
let lbPanning = false;
let lbStartX = 0;
let lbStartY = 0;
let activeLightboxImg = null;

window.addEventListener('mousemove', (e) => {
  if (!lbPanning || !activeLightboxImg) return;
  e.preventDefault();
  lbPointX = e.clientX - lbStartX;
  lbPointY = e.clientY - lbStartY;
  activeLightboxImg.style.transform = `translate(${lbPointX}px, ${lbPointY}px) scale(${lbScale})`;
});

window.addEventListener('mouseup', () => {
  if (lbPanning && activeLightboxImg) {
    lbPanning = false;
    activeLightboxImg.classList.remove('dragging');
  }
});

function openLightbox(element) {
  const lightbox = document.getElementById('lightbox-modal');
  const wrapper = lightbox.querySelector('.lightbox-content-wrapper');
  wrapper.innerHTML = '';
  activeLightboxImg = null;

  document.querySelectorAll('.overlay-video').forEach(v => {
    if (v.pause) v.pause();
  });

  if (element.tagName === 'IMG') {
    const img = document.createElement('img');
    img.src = element.src;
    img.classList.add('zoomable-img');
    activeLightboxImg = img;

    lbScale = 1; lbPointX = 0; lbPointY = 0;
    img.style.transform = `translate(0px, 0px) scale(1)`;
    
    img.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomSensitivity = 0.15;
      const delta = e.deltaY < 0 ? 1 : -1;
      const newScale = Math.min(Math.max(1, lbScale + (delta * zoomSensitivity * lbScale)), 5); 

      lbScale = newScale;
      if (lbScale === 1) {
        lbPointX = 0; lbPointY = 0; 
        img.classList.remove('zoomed');
      } else {
        img.classList.add('zoomed');
      }

      img.style.transform = `translate(${lbPointX}px, ${lbPointY}px) scale(${lbScale})`;
    });

    img.addEventListener('mousedown', (e) => {
      if (lbScale > 1) {
        e.preventDefault();
        lbPanning = true;
        img.classList.add('dragging');
        lbStartX = e.clientX - lbPointX;
        lbStartY = e.clientY - lbPointY;
      }
    });

    wrapper.appendChild(img);
  } else if (element.tagName === 'VIDEO') {
    const video = document.createElement('video');
    video.src = element.querySelector('source').src;
    video.controls = true;
    video.autoplay = true;
    wrapper.appendChild(video);
  } else {
    return; 
  }

  lightbox.classList.add('active');
}

function closeLightbox(e) {
  if (e.target.tagName !== 'VIDEO' && e.target.tagName !== 'IMG') {
    const lightbox = document.getElementById('lightbox-modal');
    lightbox.classList.remove('active');
    const wrapper = lightbox.querySelector('.lightbox-content-wrapper');
    wrapper.innerHTML = '';
    activeLightboxImg = null;
    lbPanning = false;
  }
}

document.querySelectorAll('.overlay-img, .overlay-video').forEach(media => {
  if (media.tagName !== 'IFRAME') {
    media.addEventListener('click', function() {
      openLightbox(this);
    });
  }
});

/* =========================================================
   PROJECT OVERLAY POPUP CONTROL
========================================================= */
function openProjectView(projectId) {
  const overlay = document.getElementById(projectId);
  if (overlay) {
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
    document.body.classList.add('modal-open');
  }
}

function closeProjectView() {
  const overlays = document.querySelectorAll('.project-overlay');
  overlays.forEach(overlay => {
    overlay.classList.remove('active');
    const videos = overlay.querySelectorAll('video');
    videos.forEach(v => v.pause());
  });
  document.body.style.overflow = 'auto';
  document.body.classList.remove('modal-open');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const lightbox = document.getElementById('lightbox-modal');
    if (lightbox && lightbox.classList.contains('active')) {
      closeLightbox({target: lightbox}); 
    } else {
      closeProjectView();
    }
  }
});

/* =========================================================
   UTILITIES (Toasts & Redirects)
========================================================= */
function triggerResumeDownload(e) {
  const toast = document.getElementById('toast');
  if (toast) {
    toast.classList.add('active');
    setTimeout(() => {
      toast.classList.remove('active');
    }, 3000);
  }
}

function triggerRedirect(e, url, destinationName, isNewTab = true) {
  e.preventDefault();
  const modal = document.getElementById('redirect-modal');
  const title = document.getElementById('redirect-title');
  const desc = document.getElementById('redirect-desc');

  if (modal && title && desc) {
    title.textContent = `Connecting to ${destinationName}`;
    desc.textContent = `Opening link safely in a moment...`;
    modal.classList.add('active');

    setTimeout(() => {
      modal.classList.remove('active');
      if (isNewTab) {
        window.open(url, '_blank');
      } else {
        window.location.href = url;
      }
    }, 2000);
  }
}
