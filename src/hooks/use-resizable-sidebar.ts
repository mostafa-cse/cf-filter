import { useState, useEffect, useCallback, useRef } from 'react';

export function useResizableSidebar(
  minWidth: number = 280,
  maxWidth: number = 680,
  defaultWidth: number = 340
) {
  const [sidebarWidth, setSidebarWidth] = useState(defaultWidth);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);

  const getEffectiveMaxWidth = useCallback(
    (vw: number) => Math.max(minWidth, Math.min(maxWidth, vw - 320)),
    [minWidth, maxWidth]
  );

  const startResizing = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const stopResizing = useCallback(() => {
    setIsResizing(false);
  }, []);

  const resize = useCallback(
    (e: MouseEvent) => {
      if (!isResizing) return;
      const effectiveMaxWidth = getEffectiveMaxWidth(window.innerWidth);
      const clamped = Math.max(minWidth, Math.min(effectiveMaxWidth, e.clientX));
      setSidebarWidth(clamped);
    },
    [isResizing, minWidth, getEffectiveMaxWidth]
  );

  useEffect(() => {
    const handleWindowResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, []);

  useEffect(() => {
    if (!isResizing) return;

    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    window.addEventListener('blur', stopResizing);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
      window.removeEventListener('blur', stopResizing);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, resize, stopResizing]);

  const effectiveSidebarWidth = Math.max(
    minWidth,
    Math.min(sidebarWidth, getEffectiveMaxWidth(viewportWidth))
  );

  return { sidebarWidth: effectiveSidebarWidth, sidebarRef, startResizing, isResizing };
}
