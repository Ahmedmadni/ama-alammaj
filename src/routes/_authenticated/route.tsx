import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { PERMISSIONS, fetchMyPermissions } from "@/lib/permissions";
import { IdleSessionGuard } from "@/components/masar/idle-session-guard";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });

    // Authorization is decided by the database, never by the client: the
    // permission set comes from my_permissions() (SECURITY DEFINER over
    // user_roles -> role_permissions), and every table is additionally guarded
    // by its own RLS policy. This gate only decides what to *render* — someone
    // who forces an /admin URL past it still reads nothing they may not read.
    //
    // The gate is a permission, not a role, so an employee or a marketer can
    // enter their own area while a plain 'user' cannot enter at all.
    const permissions = await fetchMyPermissions();
    if (!permissions.has(PERMISSIONS.dashboardAccess)) throw redirect({ to: "/" });

    return { user: data.user, permissions };
  },
  component: () => (
    <>
      <Outlet />
      <IdleSessionGuard />
    </>
  ),
});
