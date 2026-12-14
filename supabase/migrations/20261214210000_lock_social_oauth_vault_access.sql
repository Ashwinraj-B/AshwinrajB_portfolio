-- Keep decrypted LinkedIn OAuth credentials inaccessible to browser-authenticated roles.
-- The application verifies the signed-in admin session before invoking these
-- functions from server routes; the service-role key is never sent to the browser.
REVOKE ALL ON FUNCTION public.social_sync_store_token(text,text,text,text,text,text,text[],timestamptz)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.social_sync_get_token(text)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.social_sync_disconnect(text)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.social_sync_store_token(text,text,text,text,text,text,text[],timestamptz)
  TO service_role;
GRANT EXECUTE ON FUNCTION public.social_sync_get_token(text)
  TO service_role;
GRANT EXECUTE ON FUNCTION public.social_sync_disconnect(text)
  TO service_role;
