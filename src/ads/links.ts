const useProductionValues = process.env.EXPO_PUBLIC_ADMOB_USE_PRODUCTION_IDS === '1';

/** `app.config.ts` stops a production build when either value is missing. */
export const PRIVACY_POLICY_URL =
  process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL ||
  (useProductionValues ? null : 'https://example.com/');

export const SUPPORT_EMAIL =
  process.env.EXPO_PUBLIC_SUPPORT_EMAIL || (useProductionValues ? null : 'test@example.com');
