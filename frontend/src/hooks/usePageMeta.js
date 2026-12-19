import { useEffect, useState } from 'react';

const MEDIA_QUERY = '(prefers-reduced-motion: reduce)';
const DEFAULT_TITLE = 'CineTv+ - Stream Movies & TV Shows';

export function usePageMeta(title, { description, robots } = {}) {
  useEffect(() => {
    if (title) {
      document.title = title;
    }

    const setMeta = (name, content) => {
      if (!content) return;
      let tag = document.querySelector(`meta[name="${name}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('name', name);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    if (description) {
      setMeta('description', description);
    }

    if (robots) {
      setMeta('robots', robots);
    } else {
      const existing = document.querySelector('meta[name="robots"]');
      if (existing) existing.setAttribute('content', 'index, follow');
    }
    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [title, description, robots]);
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.(MEDIA_QUERY).matches
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(MEDIA_QUERY);
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export default usePageMeta;
