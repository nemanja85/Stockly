/**
 * Returns where to go after login. Only paths inside the app are allowed,
 * so a crafted login link can't send someone to another site.
 */
export function getSafeRedirect(value: string | undefined): string {
  if (!value?.startsWith('/')) {
    return '/';
  }

  try {
    const url = new URL(value, window.location.origin);

    // Rejects forms like "//evil.test" and "/\evil.test", which resolve to another origin.
    return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : '/';
  } catch {
    return '/';
  }
}
