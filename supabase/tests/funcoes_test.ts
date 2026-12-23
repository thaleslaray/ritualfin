// deno test --no-config --no-lock --no-check --node-modules-dir=none --import-map=supabase/tests/import_map.json --allow-env --allow-read supabase/tests/funcoes_test.ts
import { registrado } from './stub_servidor.ts';
import { tocados } from './stub_supabase.ts';
import { exportTransactionsToCsv } from '../../src/utils/exportCsv.ts';

const ok = (cond: boolean, msg: string) => { if (!cond) throw new Error(msg); };
const meu = { importId: 'i1', fileUrl: 'casal-ana/ofx/a.ofx', monthId: 'm1', coupleId: 'casal-ana' };

for (const nome of ['process-ofx', 'process-print']) {
  Deno.test(`${nome} confere o dono`, async () => {
    for (const k of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'LOVABLE_API_KEY']) Deno.env.set(k, 'x');
    await import(`../functions/${nome}/index.ts`);
    const chamar = async (token: string, body: unknown) => {
      tocados.length = 0;
      const res = await registrado.handler!(
        new Request('http://local', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(body) }),
      );
      await res.body?.cancel();
      return res.status;
    };
    ok((await chamar('chave-publica', meu)) === 401 && !tocados.length, 'sem login passou');
    for (const alheio of [
      { coupleId: 'casal-bia' }, { fileUrl: 'casal-bia/ofx/a.ofx' }, { fileUrl: 'casal-ana/../casal-bia/a' },
      { monthId: 'm2' }, { importId: 'i2' },
    ]) {
      ok((await chamar('jwt-ana', { ...meu, ...alheio })) === 403 && !tocados.length, `passou ${JSON.stringify(alheio)}`);
    }
    await chamar('jwt-ana', meu);
    ok(tocados[0] === meu.fileUrl, 'o dono foi recusado');
  });
}

Deno.test('CSV sem fórmula', async () => {
  let blob: Blob | undefined;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const g = globalThis as any;
  g.document = { createElement: () => ({ setAttribute() {}, click() {} }), body: { appendChild() {}, removeChild() {} } };
  URL.createObjectURL = (b) => ((blob = b as Blob), 'blob:x');
  URL.revokeObjectURL = () => {};
  exportTransactionsToCsv(
    [{ merchant: '=HYPERLINK("http://example.com")', amount: 1, transaction_date: '2026-01-02', category: '@x' }],
    [{ category: '+cmd', planned_amount: 0 }],
    'Janeiro',
  );
  const csv = await blob!.text();
  ok(!/(^|,|\n)"?[=+@]/.test(csv), csv);
  ok(csv.includes(`"'=HYPERLINK(""http://example.com"")"`), 'aspas mal escapadas');
});
