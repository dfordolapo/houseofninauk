/**
 * Luxury parabolic fly-to-nav animation for Add to Bag (+1 -> Bag icon)
 * and Save to Lookbook/Wishlist (+1 -> Heart icon).
 * Automatically originates from the exact tapped/clicked button coordinates.
 */

let lastPointer = { x: 0, y: 0, time: 0 };
let trackerInitialized = false;

export function initFlyToNavTracker() {
  if (trackerInitialized || typeof window === 'undefined' || typeof document === 'undefined') return;
  trackerInitialized = true;

  const record = (e) => {
    const targetBtn = e.target && e.target.closest ? e.target.closest('button, a, [role="button"]') : null;
    if (targetBtn) {
      const rect = targetBtn.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        lastPointer = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          time: Date.now()
        };
        return;
      }
    }
    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    const clientY = e.clientY ?? e.touches?.[0]?.clientY;
    if (typeof clientX === 'number' && typeof clientY === 'number') {
      lastPointer = { x: clientX, y: clientY, time: Date.now() };
    }
  };

  document.addEventListener('pointerdown', record, { capture: true, passive: true });
  document.addEventListener('click', record, { capture: true, passive: true });
}

export function launchFlyToNav(targetType = 'cart', originCoords = null) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  initFlyToNavTracker();

  const selector = targetType === 'wishlist' ? '.navbar .wishlist-btn' : '.navbar .bag-btn';
  const targetEl = document.querySelector(selector);
  if (!targetEl) return;

  const targetRect = targetEl.getBoundingClientRect();
  if (targetRect.width === 0 && targetRect.height === 0) return;

  const endX = targetRect.left + targetRect.width / 2;
  const endY = targetRect.top + targetRect.height / 2;

  const hasFreshPointer = Date.now() - lastPointer.time < 900 && (lastPointer.x > 0 || lastPointer.y > 0);
  const startX = originCoords?.x ?? (hasFreshPointer ? lastPointer.x : window.innerWidth / 2);
  const startY = originCoords?.y ?? (hasFreshPointer ? lastPointer.y : window.innerHeight * 0.68);

  // Skip if origin is essentially already on top of the nav icon
  if (Math.hypot(endX - startX, endY - startY) < 24) {
    triggerTargetBump(targetEl);
    return;
  }

  const pill = document.createElement('div');
  pill.className = `hn-fly-pill ${targetType === 'wishlist' ? 'is-wishlist' : 'is-cart'}`;
  pill.setAttribute('aria-hidden', 'true');
  pill.textContent = '+1';
  pill.style.left = `${startX}px`;
  pill.style.top = `${startY}px`;
  document.body.appendChild(pill);

  // Smooth curved Bezier arc (lifts gracefully above the straight line toward the top nav)
  const dx = endX - startX;
  const dy = endY - startY;
  const arcLift = Math.min(110, Math.max(45, Math.abs(dx) * 0.28 + 40));
  const ctrlX = startX + dx * 0.48;
  const ctrlY = Math.min(startY, endY) - arcLift;

  const sampleQuad = (t) => {
    const inv = 1 - t;
    const x = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
    const y = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
    return { x: x - startX, y: y - startY };
  };

  const keyframes = [0, 0.2, 0.45, 0.72, 0.9, 1].map((t) => {
    const pt = sampleQuad(t);
    const scale =
      t === 0 ? 0.72 :
      t === 0.2 ? 1.18 :
      t === 0.45 ? 1.05 :
      t === 0.72 ? 0.88 :
      t === 0.9 ? 0.66 :
      0.42;
    const opacity = t < 0.82 ? 1 : Math.max(0, 1 - (t - 0.82) / 0.18);
    return {
      offset: t,
      transform: `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale})`,
      opacity
    };
  });

  if (typeof pill.animate === 'function') {
    const anim = pill.animate(keyframes, {
      duration: 560,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards'
    });

    const bumpTimer = setTimeout(() => triggerTargetBump(targetEl), 470);
    anim.onfinish = () => {
      clearTimeout(bumpTimer);
      triggerTargetBump(targetEl);
      pill.remove();
    };
    anim.oncancel = () => {
      clearTimeout(bumpTimer);
      pill.remove();
    };
  } else {
    pill.remove();
    triggerTargetBump(targetEl);
  }
}

function triggerTargetBump(targetEl) {
  if (!targetEl) return;
  targetEl.classList.remove('hn-nav-target-bump');
  // Force reflow so rapid consecutive clicks replay the catch bounce cleanly
  void targetEl.offsetWidth;
  targetEl.classList.add('hn-nav-target-bump');
  setTimeout(() => {
    targetEl.classList.remove('hn-nav-target-bump');
  }, 420);
}
