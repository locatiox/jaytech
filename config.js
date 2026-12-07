// Supabase browser configuration.
// The publishable key is designed for frontend use.
// NEVER place a service_role / secret key in this file.
window.NERIKA_SUPABASE_URL = "https://kzqdiznjxaqmqksminta.supabase.co";
window.NERIKA_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_x-JOclgAHew2hKMWXHOWlw_xbBsc2tc";
window.nerikaSupabase = window.supabase.createClient(
  window.NERIKA_SUPABASE_URL,
  window.NERIKA_SUPABASE_PUBLISHABLE_KEY
);
