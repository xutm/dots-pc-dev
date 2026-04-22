'use client';

import { useCallback, useRef } from 'react';

const BOTTOM_THRESHOLD_PX = 80;

export function useStickyAutoScroll<T extends HTMLElement>() {
  const containerRef = useRef<T>(null);
  const shouldAutoScrollRef = useRef(true);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;

    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    shouldAutoScrollRef.current = distanceToBottom <= BOTTOM_THRESHOLD_PX;
  }, []);

  const pinToBottom = useCallback(() => {
    const el = containerRef.current;
    shouldAutoScrollRef.current = true;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, []);

  const maybePinToBottom = useCallback(() => {
    if (!shouldAutoScrollRef.current) return;

    const el = containerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, []);

  return {
    containerRef,
    handleScroll,
    pinToBottom,
    maybePinToBottom,
  };
}
