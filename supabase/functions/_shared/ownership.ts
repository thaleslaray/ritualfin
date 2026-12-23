// As funções usam a chave service_role (ignora RLS): o dono precisa ser conferido aqui.
export interface ImportRequest {
  importId: string;
  fileUrl: string;
  monthId: string;
  coupleId: string;
}

// Devolve a resposta de recusa, ou null se tudo pertence ao casal de quem chamou.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function denyUnlessOwner(req: Request, supabase: any, body: ImportRequest, cors: Record<string, string>): Promise<Response | null> {
  const deny = (status: number, error: string) =>
    new Response(JSON.stringify({ error }), { status, headers: { ...cors, "Content-Type": "application/json" } });

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth, error } = token ? await supabase.auth.getUser(token) : { data: null, error: true };
  if (error || !auth?.user) return deny(401, "Não autenticado");

  const { data: profile } = await supabase.from("profiles").select("couple_id").eq("id", auth.user.id).maybeSingle();
  const couple = profile?.couple_id;
  if (!couple || body.coupleId !== couple) return deny(403, "Acesso negado");

  const path = String(body.fileUrl);
  if (!path.startsWith(`${couple}/`) || path.split("/").includes("..")) return deny(403, "Acesso negado");

  for (const [table, id] of [["imports", body.importId], ["months", body.monthId]]) {
    const { data } = await supabase.from(table).select("id").eq("id", id).eq("couple_id", couple).maybeSingle();
    if (!data) return deny(403, "Acesso negado");
  }
  return null;
}
