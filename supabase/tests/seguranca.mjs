// Prova as regras de acesso das migrations. Saída diferente de 0 = há buraco.
import { load, as } from './banco.mjs';

const db = await load(decodeURIComponent(new URL('../..', import.meta.url).pathname), { quiet: true });
const ANA = '00000000-0000-0000-0000-00000000000a';
const BIA = '00000000-0000-0000-0000-00000000000b';
let falhas = 0;
const check = (nome, ok) => { if (!ok) falhas++; console.log(`${ok ? 'ok  ' : 'FALHA'} ${nome}`); };
await db.query(`insert into auth.users(id, email) values ($1,'ana@example.com'), ($2,'bia@example.com')`, [ANA, BIA]);
const casal = async (id) => (await db.query(`select couple_id from profiles where id=$1`, [id])).rows[0].couple_id;
const casalBia = await casal(BIA);
check('cadastro continua criando o casal', !!casalBia && !!(await casal(ANA)));

const troca = await as(db, 'authenticated', ANA, `update profiles set couple_id='${casalBia}' where id='${ANA}' returning 1`);
check('usuário não entra no casal dos outros', /forbidden/.test(troca.error ?? '') && (await casal(ANA)) !== casalBia);
const nome = await as(db, 'authenticated', ANA, `update profiles set full_name='Ana' where id='${ANA}' returning 1`);
check('usuário continua editando o perfil', nome.rows?.length === 1);
await db.query(`update profiles set couple_id=$1 where id=$2`, [casalBia, ANA]);
check('o dono do banco ainda junta o casal', (await casal(ANA)) === casalBia);

console.log(falhas ? `${falhas} falha(s)` : 'tudo certo');
process.exit(falhas ? 1 : 0);
