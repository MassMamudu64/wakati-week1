SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'profiles',
    'businesses',
    'business_memberships',
    'services'
  )
ORDER BY table_name;