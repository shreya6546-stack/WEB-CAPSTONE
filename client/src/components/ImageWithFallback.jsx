import { useEffect, useState } from 'react';

const FALLBACK_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 500'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230F2537'/%3E%3Cstop offset='100%25' stop-color='%231F7A7A'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='800' height='500' fill='url(%23g)'/%3E%3Cpath d='M0 370 Q200 280 420 350 T800 320 L800 500 L0 500 Z' fill='%23FAF8F5' fill-opacity='0.14'/%3E%3Ccircle cx='640' cy='125' r='44' fill='%23F0EBE3' fill-opacity='0.28'/%3E%3Ctext x='400' y='260' text-anchor='middle' fill='%23FAF8F5' font-family='Georgia, serif' font-size='28' opacity='0.85'%3ETripora Curated Travel%3C/text%3E%3C/svg%3E";

export default function ImageWithFallback({
  src,
  alt,
  className = '',
  style = {},
  loading = 'lazy',
}) {
  const normalizedSrc = typeof src === 'string' ? src.trim() : '';
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [normalizedSrc]);

  return (
    <img
      src={!normalizedSrc || failed ? FALLBACK_SVG : normalizedSrc}
      alt={alt || 'Travel destination'}
      className={className}
      style={style}
      onError={() => {
        if (!failed) setFailed(true);
      }}
      loading={loading}
    />
  );
}
