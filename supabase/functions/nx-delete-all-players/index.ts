import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401);

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return json({ error: "Server configuration missing" }, 500);

    const callerClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false },
    });
    const { data: authData, error: authError } = await callerClient.auth.getUser();
    if (authError || !authData.user) return json({ error: "Invalid session" }, 401);

    const body = await req.json().catch(() => ({}));
    if (body?.confirmation !== "DELETE ALL PLAYERS") {
      return json({ error: "Confirmation phrase missing" }, 400);
    }

    const adminClient = createClient(url, serviceKey, { auth: { persistSession: false } });
    const { data: roleRows, error: roleError } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", authData.user.id);
    if (roleError) return json({ error: "Could not verify administrator role" }, 500);
    if (!(roleRows ?? []).some((row) => row.role === "admin")) {
      return json({ error: "Administrator permission required" }, 403);
    }

    const { data: callerProfile, error: callerProfileError } = await adminClient
      .from("player_profiles")
      .select("username")
      .eq("user_id", authData.user.id)
      .maybeSingle();
    if (callerProfileError) return json({ error: "Could not verify admin username" }, 500);
    if ((callerProfile?.username ?? "").trim().toLowerCase() !== "yusuf") {
      return json({ error: "Only the Yusuf admin account may delete all other accounts" }, 403);
    }

    // Collect the full user list before deleting; deleting during pagination can skip users.
    const users: Array<{ id: string }> = [];
    for (let page = 1; page <= 100; page++) {
      const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return json({ error: "Could not list accounts: " + error.message }, 500);
      users.push(...data.users.map((user) => ({ id: user.id })));
      if (data.users.length < 1000) break;
      if (page === 100) return json({ error: "Too many accounts; deletion stopped safely" }, 413);
    }

    const targets = users.filter((user) => user.id !== authData.user.id);
    let deletedCount = 0;
    const failures: string[] = [];

    for (const user of targets) {
      // Remove app-owned rows first to avoid foreign-key restrictions on auth.users.
      const { error: profileError } = await adminClient.from("player_profiles").delete().eq("user_id", user.id);
      if (profileError) {
        failures.push(user.id + ": profile cleanup failed: " + profileError.message);
        continue;
      }
      const { error: roleCleanupError } = await adminClient.from("user_roles").delete().eq("user_id", user.id);
      if (roleCleanupError) {
        failures.push(user.id + ": role cleanup failed: " + roleCleanupError.message);
        continue;
      }
      const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);
      if (deleteError) {
        failures.push(user.id + ": auth deletion failed: " + deleteError.message);
        continue;
      }
      deletedCount++;
    }

    return json({
      deleted_count: deletedCount,
      failed_count: failures.length,
      failures: failures.slice(0, 20),
      kept_user_id: authData.user.id,
    }, failures.length ? 207 : 200);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected server error" }, 500);
  }
});
