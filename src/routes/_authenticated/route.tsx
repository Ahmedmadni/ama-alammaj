import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });

    // Authorization is decided by the database, not by the client: has_role()
    // runs server-side against user_roles, and every admin table is
    // additionally protected by its own RLS policy. A non-admin who reaches
    // an /admin URL directly is redirected here and would still read nothing.
    const { data: isAdmin } = await supabase.rpc("has_role", {
      _user_id: data.user.id,
      _role: "admin",
    });
    if (!isAdmin) throw redirect({ to: "/" });

    return { user: data.user, isAdmin: true as const };
  },
  component: () => <Outlet />,
});
