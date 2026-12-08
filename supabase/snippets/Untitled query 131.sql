SELECT
  email,
  email_confirmed_at IS NOT NULL AS confirmed,
  created_at,
  last_sign_in_at
FROM auth.users
ORDER BY created_at DESC
LIMIT 10;