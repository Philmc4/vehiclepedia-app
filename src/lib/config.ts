/** The website, which is also the API. */
export const SITE_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'https://vehiclepedia.co.uk').replace(/\/$/, '');
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const SUPPORT_EMAIL = 'hello@vehiclepedia.co.uk';
