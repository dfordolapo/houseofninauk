import React, { useEffect, useRef, useState } from 'react';

/**
 * Tactile iOS-style mobile drag-down-from-top-to-close hook for modals & bottom sheets.
 * Features:
 * - Upward rubber-band resistance so the sheet feels responsive in your hand
 * - Live downward follow with subtle scale contraction & proportional backdrop fade
 * - Smooth animated slide-out exit before calling onClose()
 * - Elastic spring-back when released below threshold
 * - Strictly horizontal-swipe safe so gallery carousels never fight it
 */
export function useSwipeToClose({ isOpen = true, onClose, threshold = 85 } = {}) {
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);
  const closeTimerRef = useRef(null);
  const touchStateRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    lockedAxis: null
  });

  useEffect(() => {
    if (!isOpen) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setOffsetY(0);
      setIsDragging(false);
      setIsDismissing(false);
      touchStateRef.current.active = false;
      touchStateRef.current.lockedAxis = null;
    }
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [isOpen]);

  const onTouchStart = (e) => {
    if (isDismissing || !e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStateRef.current = {
      active: true,
      startX: t.clientX,
      startY: t.clientY,
      startTime: performance.now(),
      lockedAxis: null
    };
  };

  const onTouchMove = (e) => {
    const st = touchStateRef.current;
    if (!st.active || isDismissing || !e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - st.startX;
    const dy = t.clientY - st.startY;

    if (!st.lockedAxis) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      st.lockedAxis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
    }

    if (st.lockedAxis !== 'y') return;

    setIsDragging(true);
    if (dy < 0) {
      // Subtle upward rubber-band resistance
      setOffsetY(Math.max(-14, dy * 0.16));
    } else {
      setOffsetY(Math.min(dy, 440));
    }
  };

  const finishDrag = () => {
    const st = touchStateRef.current;
    if (!st.active) return;
    st.active = false;
    st.lockedAxis = null;

    const elapsed = Math.max(1, performance.now() - st.startTime);
    const velocity = Math.max(0, offsetY) / elapsed;
    setIsDragging(false);

    if (offsetY >= threshold || (offsetY >= 40 && velocity > 0.52)) {
      setIsDismissing(true);
      closeTimerRef.current = setTimeout(() => {
        closeTimerRef.current = null;
        if (onClose) onClose();
      }, 210);
    } else {
      setOffsetY(0);
    }
  };

  const dragProgress = Math.max(0, Math.min(1, offsetY / 260));
  const liveScale = isDismissing ? 0.94 : 1 - dragProgress * 0.04;

  const sheetStyle = isDismissing
    ? {
        transform: 'translate3d(0, 104%, 0) scale(0.94)',
        opacity: 0,
        transition: 'transform 210ms cubic-bezier(0.32, 0.72, 0, 1), opacity 190ms ease-out',
        willChange: 'transform, opacity'
      }
    : offsetY !== 0
      ? {
          transform: `translate3d(0, ${offsetY}px, 0) scale(${liveScale.toFixed(4)})`,
          transition: isDragging
            ? 'none'
            : 'transform 280ms cubic-bezier(0.22, 1.12, 0.36, 1)',
          willChange: 'transform'
        }
      : {
          transition: isDragging
            ? 'none'
            : 'transform 280ms cubic-bezier(0.22, 1.12, 0.36, 1)'
        };

  const backdropStyle = isDismissing
    ? {
        opacity: 0,
        transition: 'opacity 200ms ease-out'
      }
    : offsetY > 0
      ? {
          opacity: Math.max(0.32, 1 - dragProgress * 0.68),
          transition: isDragging ? 'none' : 'opacity 260ms ease'
        }
      : {};

  const dragHandleProps = {
    onTouchStart,
    onTouchMove,
    onTouchEnd: finishDrag,
    onTouchCancel: finishDrag
  };

  return { dragHandleProps, sheetStyle, backdropStyle, isDragging, isDismissing, offsetY };
}

export function ModalDragHandle({ dragHandleProps, isDragging = false, variant = 'light', overlay = false }) {
  return React.createElement(
    'div',
    {
      className: `modal-drag-handle-bar${overlay ? ' is-overlay' : ''}${variant === 'dark' ? ' is-dark' : ''}${isDragging ? ' is-dragging' : ''}`,
      'aria-hidden': 'true',
      ...dragHandleProps
    },
    React.createElement('span', { className: 'modal-drag-handle-pill' })
  );
}
