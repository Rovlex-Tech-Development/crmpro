export const AUTH_RATE_LIMIT_METADATA_KEY = 'authRateLimit';

export type AuthRateLimitKind = 'login' | 'refresh';

export const RATE_LIMIT_CONFIG_KEYS = {
  plane: 'app.name',
  windowSeconds: 'rateLimit.windowSeconds',
  loginPerEmail: 'rateLimit.loginPerEmail',
  loginPerIp: 'rateLimit.loginPerIp',
  refreshPerIp: 'rateLimit.refreshPerIp',
} as const;

export const DEFAULT_RATE_LIMIT_WINDOW_SECONDS = 900;
export const DEFAULT_LOGIN_PER_EMAIL_LIMIT = 5;
export const DEFAULT_LOGIN_PER_IP_LIMIT = 20;
export const DEFAULT_REFRESH_PER_IP_LIMIT = 60;

// Both backends share one Redis, so keys carry the plane name: without it the
// tenant and admin planes would decrement the same counter and could lock each
// other out. Both configuration files set app.name (`api`, `admin-api`;
// see configuration.spec.ts); the default only keeps keys
// well-formed if that is ever missing.
export const RATE_LIMIT_KEY_PREFIX = 'rate-limit';
export const DEFAULT_RATE_LIMIT_PLANE = 'default';

// RFC 5321 caps an address at 254 characters; longer input is not an email and
// must not become an unbounded Redis key.
export const MAX_EMAIL_KEY_LENGTH = 254;

export const RATE_LIMIT_MESSAGE = 'Too many requests. Please try again later.';
