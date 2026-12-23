// Dublê: "jwt-ana" é do casal "casal-ana"; mês e importação "m1"/"i1" são dele.
export const tocados: string[] = [];
const linhas: Record<string, Record<string, string>[]> = {
  profiles: [{ id: 'ana', couple_id: 'casal-ana' }],
  imports: [{ id: 'i1', couple_id: 'casal-ana' }],
  months: [{ id: 'm1', couple_id: 'casal-ana' }],
};
function consulta(tabela: string) {
  const filtros: [string, string][] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q: any = {
    select: () => q,
    or: () => q,
    eq: (c: string, v: string) => (filtros.push([c, v]), q),
    maybeSingle: () => Promise.resolve({ data: linhas[tabela]?.find((l) => filtros.every(([c, v]) => l[c] === v)) ?? null }),
  };
  return q;
}
export const createClient = () => ({
  auth: {
    getUser: (t: string) =>
      Promise.resolve(t === 'jwt-ana' ? { data: { user: { id: 'ana' } }, error: null } : { data: { user: null }, error: true }),
  },
  from: consulta,
  storage: {
    from: () => ({
      download: (p: string) => (tocados.push(p), Promise.resolve({ data: null, error: { message: 'sem arquivo' } })),
    }),
  },
});
