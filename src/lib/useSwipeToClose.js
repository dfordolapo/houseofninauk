import React, { useEffect, useRef, useState } from 'react';

/**
 * Smooth mobile drag-down-from-top-to-close hook for modals & bottom sheets.
 * Only binds to the top grab handle / header strip so body scrolling and horizontal swipes never fight it.
 */
export function useSwipeToClose({ isOpen = true, onClose, threshold = 85 } = {}) {
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const touchStateRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    lockedAxis: null
  });

  useEffect(() => {
    if (!isOpen) {
      setOffsetY(0);
      setIsDragging(false);
      touchStateRef.current.active = false;
      touchStateRef.current.lockedAxis = null;
    }
  }, [isOpen]);

  const onTouchStart = (e) => {
    if (!e.touches || e.touches.length !== 1) return;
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
    if (!st.active || !e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - st.startX;
    const dy = t.clientY - st.startY;

    if (!st.lockedAxis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      st.lockedAxis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
    }

    if (st.lockedAxis !== 'y') return;
    if (dy <= 0) {
      setOffsetY(0);
      return;
    }

    setIsDragging(true);
    setOffsetY(Math.min(dy, 420));
  };

  const finishDrag = () => {
    const st = touchStateRef.current;
    if (!st.active) return;
    st.active = false;
    st.lockedAxis = null;

    const elapsed = Math.max(1, performance.now() - st.startTime);
    const velocity = offsetY / elapsed; // px per ms
    setIsDragging(false);

    if (offsetY >= threshold || (offsetY >= 42 && velocity > 0.55)) {
      setOffsetY(0);
      if (onClose) onClose();
    } else {
      setOffsetY(0);
    }
  };

  const sheetStyle = offsetY > 0
    ? {
        transform: `translateY(${offsetY}px)`,
        transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
      }
    : (isDragging
        ? { transition: 'none' }
        : { transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' });

  const dragHandleProps = {
    onTouchStart,
    onTouchMove,
    onTouchEnd: finishDrag,
    onTouchCancel: finishDrag
  };

  return { dragHandleProps, sheetStyle, isDragging, offsetY };
}

export function ModalDragHandle({ dragHandleProps, variant = 'light', overlay = false }) {
  return React.createElement(
    'div',
    {
      className: `modal-drag-handle-bar${overlay ? ' is-overlay' : ''}${variant === 'dark' ? ' is-dark' : ''}`,
      'aria-hidden': 'true',
      ...dragHandleProps
    },
    React.createElement('span', { className: 'modal-drag-handle-pill' })
  );
}
