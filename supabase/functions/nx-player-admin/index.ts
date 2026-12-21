import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return reply({ error: "Login required" }, 401);
    const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) return reply({ error: "Server configuration missing" }, 500);
    const caller = createClient(url, anon, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } });
    const { data: auth, error: authErr } = await caller.auth.getUser();
    if (authErr || !auth.user) return reply({ error: "Invalid session" }, 401);
    const admin = createClient(url, service, { auth: { persistSession: false } });
    const { data: roleRows, error: roleErr } = await admin.from("user_roles").select("role").eq("user_id", auth.user.id);
    if (roleErr || !(roleRows ?? []).some((r) => r.role === "admin")) return reply({ error: "Admin permission required" }, 403);
    const { data: adminProfile, error: profileErr } = await admin.from("player_profiles").select("username").eq("user_id", auth.user.id).maybeSingle();
    if (profileErr || (adminProfile?.username ?? "").trim().toLowerCase() !== "yusuf-admin") return reply({ error: "Only Yusuf-Admin may use this player management action" }, 403);
    const body = await req.json().catch(() => ({}));
    if (body?.action === "ban_all") {
      const { data: admins, error: adminsErr } = await admin.from("user_roles").select("user_id").eq("role", "admin");
      if (adminsErr) return reply({ error: adminsErr.message }, 500);
      const protectedIds = (admins ?? []).map((r) => r.user_id);
      let query = admin.from("player_profiles").update({ is_banned: true, updated_at: new Date().toISOString() }).neq("user_id", auth.user.id);
      if (protectedIds.length) query = query.not("user_id", "in", "(" + protectedIds.join(",") + ")");
      const { data, error } = await query.select("user_id");
      if (error) return reply({ error: error.message }, 500);
      return reply({ banned_count: data?.length ?? 0 });
    }
    if (body?.action === "ban_player" || body?.action === "unban_player") {
      const targetId = String(body?.user_id ?? "");
      if (!targetId || targetId === auth.user.id) return reply({ error: "Invalid target" }, 400);
      const { data: targetRoles, error: targetRoleErr } = await admin.from("user_roles").select("role").eq("user_id", targetId);
      if (targetRoleErr) return reply({ error: targetRoleErr.message }, 500);
      if ((targetRoles ?? []).some((r) => r.role === "admin")) return reply({ error: "Admin accounts are protected" }, 403);
      const banned = body.action === "ban_player";
      const { data, error } = await admin.from("player_profiles")
        .update({ is_banned: banned, updated_at: new Date().toISOString() })
        .eq("user_id", targetId)
        .select("user_id");
      if (error) return reply({ error: error.message }, 500);
      if (!data?.length) return reply({ error: "Player profile not found" }, 404);
      return reply({ user_id: targetId, is_banned: banned });
    }
    if (body?.action === "delete_profile") {
      const targetId = String(body?.user_id ?? "");
      if (!targetId || targetId === auth.user.id) return reply({ error: "Invalid target" }, 400);
      const { data: targetRoles, error: targetRoleErr } = await admin.from("user_roles").select("role").eq("user_id", targetId);
      if (targetRoleErr) return reply({ error: targetRoleErr.message }, 500);
      if ((targetRoles ?? []).some((r) => r.role === "admin")) return reply({ error: "Admin profiles are protected" }, 403);
      const { data, error } = await admin.from("player_profiles").delete().eq("user_id", targetId).select("user_id");
      if (error) return reply({ error: error.message }, 500);
      return reply({ deleted_profile: (data?.length ?? 0) > 0, note: "The Supabase login account was not deleted." });
    }
    return reply({ error: "Unknown action" }, 400);
  } catch (e) {
    return reply({ error: e instanceof Error ? e.message : "Unexpected error" }, 500);
  }
});