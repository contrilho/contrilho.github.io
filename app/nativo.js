// Liga o app às funções do Android, no mesmo formato que ele já usa.
{
const P = window.Ponte, esp = {}; let n = 0;
window.__volta = (i, v) => { const f = esp[i]; delete esp[i]; f?.(v); };
const pede = (f, id = ++n) => new Promise(r => { esp[id] = r; f(id); });
const json = s => { let j; try { j = JSON.parse(s); } catch { throw {code: 'formato'}; } if (j?.erro) throw {code: {401: 'chave', 403: 'chave', 400: 'chave', 429: 'rate_limited'}[j.erro] || 'rede'}; return j; };
const pl = c => pede(i => P.pluggy(i, c)).then(json);
const lista = s => Array.isArray(s?.results) ? s.results : (() => { throw {code: 'formato'}; })();
const bruto = P.ler(); if (bruto === 'erro') window.__erroCofre = true;
const D = bruto && bruto !== 'erro' ? JSON.parse(bruto) : {}; let t;
const grava = () => { if (window.__erroCofre) return Promise.reject(); if (!t) t = new Promise((ok, no) => setTimeout(() => { t = null; P.gravar(JSON.stringify(D)) ? ok() : no(Error('cofre')); }, 60)); return t; };
const itens = {}; let feito = 0;
async function carrega() { if (Date.now() - feito < 6e4) return; for (const k in itens) delete itens[k]; for (const i of JSON.parse(P.itens())) { itens[i] = await pl('/items/' + i); await le(i); } feito = Date.now(); }
// O item do Meu Pluggy pode chegar sem o nome do banco: descubro pela própria conta. Do CPF ou CNPJ só fica "é empresa ou não".
const COMPE = {'001':'Banco do Brasil','033':'Santander','077':'Inter','085':'Ailos','102':'XP','104':'Caixa','197':'Stone','237':'Bradesco','260':'Nubank','290':'PagBank','323':'Mercado Pago','336':'C6 Bank','341':'Itaú','348':'XP Banking','380':'PicPay','403':'Cora','422':'Safra','208':'BTG Pactual','637':'Sofisa Direto','748':'Sicredi','756':'Sicoob'};
const NOMES = [[/\bnu ?(pagamentos|financeira|bank|conta)/i,'Nubank'],[/mercado ?pago/i,'Mercado Pago'],[/\binter\b/i,'Inter'],[/\bxp\b/i,'XP Banking'],[/bradesco/i,'Bradesco'],[/ita[uú]/i,'Itaú'],[/santander/i,'Santander'],[/caixa econ/i,'Caixa'],[/banco do brasil/i,'Banco do Brasil'],[/sicredi/i,'Sicredi'],[/sicoob/i,'Sicoob'],[/picpay/i,'PicPay'],[/\bc6\b/i,'C6 Bank'],[/sofisa/i,'Sofisa Direto'],[/pagseguro|pagbank/i,'PagBank'],[/\bbtg\b/i,'BTG Pactual'],[/ailos|viacredi/i,'Ailos']];
const cnpj = v => String(v || '').replace(/\D/g, '').length === 14, contas = {}, info = {};
async function le(i) {
  const l = contas[i] = lista(await pl('/accounts?itemId=' + i)), cn = String(itens[i]?.connector?.name || ''); let pj = /empresa|\bpj\b|business/i.test(cn) || l.some(c => cnpj(c.taxNumber) || /\d{2}\.?\d{3}\.?\d{3}/.test(c.owner || ''));
  if (!pj && !l.some(c => String(c.taxNumber || '').replace(/\D/g, '').length === 11)) try { const d = await pl('/identity?itemId=' + i); pj = /cnpj/i.test(d.documentType || '') || cnpj(d.document) || cnpj(d.taxNumber); } catch {}
  let n = cn; if (!n || /pluggy/i.test(n)) { n = ''; for (const c of [...l].sort((a, b) => (a.type === 'CREDIT') - (b.type === 'CREDIT'))) { n = COMPE[String(c.bankData?.transferNumber || '').slice(0, 3)] || NOMES.find(x => x[0].test(`${c.name} ${c.marketingName || ''}`))?.[1]; if (n) break; } n ||= 'Banco ' + i.slice(0, 4); }
  info[i] = {pj, n: pj && !/empresa|\bpj\b/i.test(n) ? n + ' Empresas' : n}; return l;
}
const nome = i => info[i]?.n || itens[i]?.connector?.name || 'Banco';
const F = {
  list_connections: async () => { feito = 0; await carrega(); return {connections: Object.values(itens).map(i => ({id: i.id, institution: nome(i.id), pj: !!info[i.id]?.pj, status: i.status, lastUpdatedAt: i.lastUpdatedAt}))}; },
  get_balances: async () => { await carrega(); const o = []; for (const i in itens) for (const {taxNumber, owner, number, ...c} of contas[i] || []) o.push({...c, pj: !!info[i]?.pj, itemId: i, institution: nome(i), automaticallyInvestedBalance: c.bankData?.automaticallyInvestedBalance, creditLimit: c.creditData?.creditLimit}); return {accounts: o}; },
  get_investments: async () => { await carrega(); const o = []; for (const i in itens) for (const v of lista(await pl('/investments?itemId=' + i + '&pageSize=500'))) o.push({...v, itemId: i, institution: nome(i)}); return {investments: o}; },
  search_transactions: async q => { const x = await pl('/v2/transactions?' + new URLSearchParams({accountId: q.accountId, dateFrom: q.from, ...(q.cursor ? {after: q.cursor} : {})})); return {transactions: lista(x), nextCursor: x.next ? new URLSearchParams(x.next.replace(/^[^?]*\?/, '')).get('after') : null}; }};
const db = {collection: () => ({get: async () => { if (window.__erroCofre) throw 0; return {docs: Object.entries(D).map(([id, v]) => ({id, data: () => v})), metadata: {fromCache: false}}; }, doc: k => ({set: v => { D[k] = v; return grava(); }, delete: () => { delete D[k]; return grava(); }})})};
const U = {db, user: {id: async () => 'eu'}, mcp: {callTool: async (s, f, q) => ({payload: await F[f](q || {})})}, downloads: {save: ({filename, data}) => pede(() => P.salvar(filename, data), -2).then(ok => { if (!ok) throw 0; })}};
window.claude = {use: async k => U[k] || null};
const num = s => parseFloat(String(s).replace(',', '.'));
window.NAT = {ios: !!P.ios,
  copiar: s => P.copiar(s), temChave: () => P.temChave(), gravaChave: (i, s, l) => { feito = 0; return P.gravaChave(i, s, JSON.stringify(l)); }, apagaChave: () => P.apagaChave(), apagaTudo: async () => { if (t) await t.catch(() => {}); for (const k in D) delete D[k]; const r = await P.apagaTudo?.(); try { localStorage.clear(); } catch {} return r !== false; }, mais: l => { feito = 0; return P.mais(JSON.stringify(l)); }, colar: async () => await P.colar(),
  mercado: async () => { const v = async s => num(json(await pede(i => P.bcb(i, s)))[0].valor), d = await v(1), e = await v(432), c = await v(4389); if (!(d > 1 && d < 20 && e > 0 && e < 60 && c > 0 && c < 60)) throw 0; return {dolar: d, selic: e, cdi: c}; },
  temAviso: () => P.temAviso(), pedeAviso: () => pede(() => P.pedeAviso(), -4), desligaAviso: () => P.desligaAviso(), avisos: l => P.avisos(JSON.stringify(l)), testaAviso: () => P.testaAviso(), travado: () => P.travado(), trava: v => P.trava(v), mandaApp: () => P.mandaApp(), ...(P.ios ? {} : {manda: x => P.manda(x), mandaPdf: (n, d) => P.mandaPdf(n, d), zap: t => P.zap(t), zapPdf: (n, d) => P.zapPdf(n, d), leitor: () => pede(i => P.leitor(i)).then(JSON.parse), limpaLeitor: n => P.limpaLeitor(String(n)), som: n => P.escolheSom(n), somAtual: () => P.somAtual()}), abreLeitor: () => P.abreLeitor?.(), tributos: () => pede(i => P.tributos(i)).then(JSON.parse), fixa: () => P.fixa(), versao: () => P.versao(), procura: () => pede(i => P.procura(i)).then(JSON.parse), atualiza: () => pede(i => P.atualiza(i)).then(JSON.parse), fixado: () => P.fixado()};
window.__arquivos = l => window.__recebe(l.map(f => new File([Uint8Array.from(atob(f.b), c => c.charCodeAt())], f.n, {type: f.t})));
addEventListener('error', e => { try { P.erro(String(e.message || 'arquivo') + ' ' + String(e.filename || '').split('/').pop() + ':' + (e.lineno || '')); } catch {} }, true);
addEventListener('unhandledrejection', e => { try { P.erro(String(e.reason?.message || e.reason?.code || e.reason)); } catch {} });
{ let q = 0; const v = setInterval(() => { if (document.querySelector('#nav button') || q++ > 200) { clearInterval(v); if (q <= 200) P.pronto(); } }, 100); }
}
