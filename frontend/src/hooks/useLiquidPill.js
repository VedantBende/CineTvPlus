import { useRef, useState, useEffect, useLayoutEffect, useCallback } from 'react';

/**
 * Tracks the active item inside a segmented/tab bar so a Liquid Glass
 * pill glides fluidly across tabs on selection changes without snapping
 * during minor container resizes or sibling font updates.
 */
export default function useLiquidPill(activeKey, deps = []) {
  const containerElRef = useRef(null);
  const [containerEl, setContainerEl] = useState(null);
  const itemRefs = useRef({});
  const hasMeasuredRef = useRef(false);

  const [pillState, setPillState] = useState({
    left: 0,
    top: 4,
    width: 0,
    height: 0,
    visible: false,
    animate: false,
    moveSeq: 0,
  });

  const containerRef = useCallback((node) => {
    containerElRef.current = node;
    if (!node) {
      hasMeasuredRef.current = false;
    }
    setContainerEl((prev) => (prev === node ? prev : node));
  }, []);

  const setItemRef = useCallback(
    (key) => (el) => {
      if (el) {
        itemRefs.current[key] = el;
      } else {
        delete itemRefs.current[key];
      }
    },
    []
  );

  const measure = useCallback(
    (fromResize = false) => {
      const container = containerElRef.current;
      const activeEl = activeKey != null ? itemRefs.current[activeKey] : null;
      if (!container || !activeEl) {
        setPillState((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }

      const nextLeft = activeEl.offsetLeft;
      const nextTop = activeEl.offsetTop;
      const nextWidth = activeEl.offsetWidth;
      const nextHeight = activeEl.offsetHeight;

      if (nextWidth === 0 || nextHeight === 0) {
        setPillState((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }

      const wasMeasured = hasMeasuredRef.current;
      hasMeasuredRef.current = true;

      setPillState((prev) => {
        const positionChanged =
          Math.abs(nextLeft - prev.left) > 1 || Math.abs(nextTop - prev.top) > 1;
        const sizeChanged =
          Math.abs(nextWidth - prev.width) > 1 || Math.abs(nextHeight - prev.height) > 1;

        if (prev.visible && !positionChanged && !sizeChanged) {
          return prev;
        }

        const canAnimate = prev.visible && wasMeasured;
        const shouldMorph = !fromResize && canAnimate && positionChanged;

        return {
          left: nextLeft,
          top: nextTop,
          width: nextWidth,
          height: nextHeight,
          visible: true,
          animate: canAnimate || prev.animate,
          moveSeq: shouldMorph ? prev.moveSeq + 1 : prev.moveSeq,
        };
      });
    },
    [activeKey]
  );

  useLayoutEffect(() => {
    measure(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerEl, measure, ...deps]);

  useEffect(() => {
    if (!containerEl) return undefined;

    const rafId = requestAnimationFrame(() => measure(true));
    const activeEl = activeKey != null ? itemRefs.current[activeKey] : null;

    let resizeObserver;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => measure(true));
      resizeObserver.observe(containerEl);
      if (activeEl) {
        resizeObserver.observe(activeEl);
      }
    }

    let mutationObserver;
    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(() => measure(true));
      mutationObserver.observe(containerEl, { childList: true });
    }

    let intersectionObserver;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          measure(true);
        }
      });
      intersectionObserver.observe(containerEl);
    }

    const handleResize = () => measure(true);
    window.addEventListener('resize', handleResize);

    let cancelled = false;
    document.fonts?.ready?.then(() => {
      if (!cancelled) measure(true);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      if (mutationObserver) mutationObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
      window.removeEventListener('resize', handleResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerEl, activeKey, measure, ...deps]);

  return { containerRef, setItemRef, pillState };
}
