/* Public browser configuration. Never put service-role or provider secret keys here. */
window.TA_CONFIG = Object.freeze({
  // Required: your Supabase project URL and anon key (Project Settings > API).
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
  AI_FUNCTION: 'ai-assistant',
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024,
});
