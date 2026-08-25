const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

export const getSafeHref = (value: string): string => {
  if (value === '#') return value;

  try {
    const url = new URL(value, window.location.href);
    if (url.origin === window.location.origin && value.startsWith('#')) return value;
    return SAFE_PROTOCOLS.has(url.protocol) ? value : '#';
  } catch {
    return '#';
  }
};
