-- Keep the public agent catalog read-only and remove anonymous execution
-- from the Community helper wrappers. RLS policies remain unchanged.
REVOKE ALL PRIVILEGES ON TABLE public.agent_catalog_templates
  FROM anon, authenticated;
GRANT SELECT ON TABLE public.agent_catalog_templates
  TO anon, authenticated;

REVOKE ALL PRIVILEGES ON TABLE public.agent_catalog_counts
  FROM anon, authenticated;
GRANT SELECT ON TABLE public.agent_catalog_counts
  TO anon, authenticated;

REVOKE ALL PRIVILEGES ON FUNCTION public.community_is_moderator()
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.community_is_moderator()
  TO authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public.community_moderate_message(uuid, text, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.community_moderate_message(uuid, text, text)
  TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
