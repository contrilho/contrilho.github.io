// Regras e contas. Sem acesso à tela, para poder ser testado sozinho.
/* As tabelas ficam em tributos.json. O app baixa a edição nova sozinho; se vier fora do formato ou com número absurdo, fica com a que já tem. */
if (typeof TRIB0 === 'undefined' && typeof require !== 'undefined') globalThis.TRIB0 = require('./tributos.js');
function validaTrib(o) {
  const n = (v, a, b) => { if (typeof v !== 'number' || !(v >= a && v <= b)) throw 0; return v; }, T = (v, m) => { if (typeof v !== 'string' || !v.trim() || v.length > m) throw 0; return v.replace(/[\u0000-\u001f<>]/g, ' '); }, D = v => { if (!/^20\d\d-\d\d-\d\d$/.test(v)) throw 0; return v; };
  const tab = (l, q, m, al, k) => { if (!Array.isArray(l) || l.length !== q) throw 0; let a = 0, b = -1; return l.map(x => { n(x[0], a + .01, m); n(x[1], Math.max(0, b), al); a = x[0]; b = x[1]; return k ? [x[0], x[1], n(x[2], 0, 5000)] : [x[0], x[1]]; }); };
  const F = (x, f) => { const s = {}; for (const k in f) s[k] = n(x[k], f[k][0], f[k][1]); return s; };
  try {
    if (o.formato !== 1) throw 0; const s = {formato: 1, v: n(o.v, 2026e6, 2099e6), conferido: D(o.conferido), aviso: T(o.aviso, 200), limmei: {}, anos: {}, novidades: []};
    for (const y in o.limmei) { if (!/^20[2-4]\d$/.test(y)) throw 0; s.limmei[y] = n(o.limmei[y], 81000, 400000); }
    for (const y in o.anos) { if (!/^20[2-4]\d$/.test(y)) throw 0; const a = o.anos[y], N = {ate: a.sn.ate.map(v => n(v, 1e5, 2e7)), sub: n(a.sn.sub, 1e6, 2e7), fr: n(a.sn.fr, .1, .5)};
      if (N.ate.length !== 6 || N.ate.some((v, i) => i && v <= N.ate[i - 1])) throw 0; for (const x of ['I', 'II', 'III', 'IV', 'V']) { if (a.sn[x].length !== 6) throw 0; let b = 0; N[x] = a.sn[x].map(q => { n(q[0], Math.max(.02, b), .45); b = q[0]; return [q[0], n(q[1], 0, 2e6)]; }); }
      s.anos[y] = {min: n(a.min, 1600, 4000), inss: tab(a.inss, 4, 20000, .2), irm: tab(a.irm, 5, 1e12, .4, 1), irx: F(a.irx, {simp: [300, 2000], dep: [100, 600], ate: [3000, 15000], ate2: [4000, 20000], red: [0, 3000], k: [0, 5000], c: [0, 1]}),
        ira: {faixas: tab(a.ira.faixas, 5, 1e12, .4), ...F(a.ira, {simp: [10000, 50000], dep: [1500, 8000], educ: [2000, 15000], ate: [36000, 180000], ate2: [48000, 240000], red: [0, 40000], k: [0, 60000], c: [0, 1]})}, mei: F(a.mei, {inss: [.03, .11], cam: [.08, .2], iss: [0, 20], icms: [0, 20], cbs: [0, 20], limcam: [2e5, 8e5]}), sn: N,
        emp: F(a.emp, {irpj: [.05, .3], adic: [0, .2], adicate: [1e5, 1e6], csll: [.03, .2], limlp: [4e7, 3e8], acrde: [1e6, 5e7], acri: [0, .5], acrc: [0, .5], pis: [0, .1], pisr: [0, .2], cbs: [0, .2], ibs: [0, .3], cpp: [0, .3], rat: [0, .06], terc: [0, .1], fgts: [0, .12], prej: [0, 1]}), falta: a.falta.slice(0, 8).map(q => T(q, 300))}; }
    if (!s.anos[2026] || !s.limmei[2026]) throw 0;
    s.novidades = o.novidades.slice(0, 12).map(q => { if (!/^https:\/\/[a-z0-9.-]+\//.test(q.u) || /["'<>\s]/.test(q.u) || q.u.length > 400) throw 0; return {t: T(q.t, 120), r: T(q.r, 500), de: D(q.de), u: q.u}; }); return s;
  } catch { return null; }
}
let TB = validaTrib(TRIB0), G = TB.anos[2026], GY = 2026, CAM = false;
const anoTab = y => Object.keys(TB.anos).map(Number).filter(a => a <= y).sort((a, b) => b - a)[0] || 2026;
const usaAno = (y, cam) => { GY = anoTab(y); G = TB.anos[GY]; CAM = !!cam; };
const trocaTrib = o => { const s = validaTrib(o); if (!s || s.v < TB.v || s.v === TB.v && s.conferido <= TB.conferido) return 0; const novo = s.v > TB.v; TB = s; usaAno(GY, CAM); return novo ? 2 : 1; };
const R = {pct: {com: .08, pas: .16, ser: .32}, get dep() { return G.ira.dep; }, get educ() { return G.ira.educ; }};
// Valor da guia do MEI: INSS sobre o salário mínimo, mais ICMS, ISS e, a partir de 2027, CBS e IBS
function dasMei(y, ativ, cam) { const g = TB.anos[anoTab(y)], m = g.mei, f = m.cbs; return Math.round((g.min * (cam ? m.cam : m.inss) + f + (cam || ativ === 'com' ? m.icms : ativ === 'mix' ? m.icms + m.iss : m.iss)) * 100) / 100; }
const limiteMei = (ano, mesAbertura) => {
  const ys = Object.keys(TB.limmei).map(Number).filter(a => a <= ano).sort((a, b) => b - a), l = CAM ? TB.anos[anoTab(ano)].mei.limcam : TB.limmei[ys[0] || 2026];
  return mesAbertura > 1 ? l / 12 * (13 - mesAbertura) : l;
};
function tabela(base) {
  let imp = 0, de = 0;
  for (const [ate, a] of G.ira.faixas) { if (base > de) imp += (Math.min(base, ate) - de) * a; de = ate; }
  return imp;
}
// rend = rendimentos tributáveis do ano; ded = deduções comprovadas
function irAnual(rend, ded = 0) {
  if (rend <= 0) return {imposto: 0, desconto: 0, modelo: 'simplificado', bruto: 0, reducao: 0};
  const simp = Math.min(rend * .2, G.ira.simp), desconto = Math.max(simp, ded);
  const bruto = tabela(Math.max(0, rend - desconto));
  const z = G.ira; let red = rend <= z.ate ? z.red : rend <= z.ate2 ? Math.max(0, z.k - z.c * rend) : 0;
  red = Math.min(red, bruto);
  const imposto = Math.round((bruto - red) * 100) / 100;
  return {imposto: imposto < 1 ? 0 : imposto, desconto, modelo: ded > simp ? 'completo' : 'simplificado', bruto, reducao: red};
}
// Quanto de rendimento tributável extra ainda cabe sem sair imposto
function folgaSemIr(outros, ded) {
  if (irAnual(outros, ded).imposto > 0) return 0;
  let a = 0, b = 200000;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; irAnual(outros + m, ded).imposto > 0 ? b = m : a = m; }
  return Math.floor(a);
}
// d: {com,ser,pas,desp,ret,outros,ded}
function mei(d, ano, mesAb) {
  const receita = d.com + d.ser + d.pas;
  const parcela = d.com * R.pct.com + d.ser * R.pct.ser + d.pas * R.pct.pas;
  const lucro = Math.max(0, receita - d.desp);
  const isento = Math.min(lucro, parcela);
  const podeIsento = Math.max(0, isento - d.ret);
  const excedente = Math.max(0, d.ret - isento);          // já retirado acima da parcela isenta
  const resto = Math.max(0, lucro - Math.max(isento, d.ret)); // lucro que ainda está na conta, acima da parcela
  const folga = folgaSemIr(d.outros + excedente, d.ded);
  const atencao = Math.min(resto, folga);
  const base = irAnual(d.outros, d.ded).imposto;
  const agora = irAnual(d.outros + excedente, d.ded).imposto;
  const tudo = irAnual(d.outros + Math.max(0, lucro - isento), d.ded).imposto;
  const lim = limiteMei(ano, mesAb);
  const faixa = receita <= lim ? (receita > lim * .8 ? 'perto' : 'ok') : receita <= lim * 1.2 ? 'ate20' : 'mais20';
  return {receita, parcela, lucro, isento, podeIsento, excedente, resto, atencao, base, agora, tudo, custoExcedente: agora - base, custoTudo: tudo - base, lim, faixa, uso: receita / lim};
}
const dia = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dias = (a, b) => Math.max(0, Math.round((dia(b) - dia(a)) / 864e5));
function uteis(a, b) { let n = 0; const d = dia(a), f = dia(b); while (d < f) { if (d.getDay() % 6) n++; d.setDate(d.getDate() + 1); } return n; }
const IOF = [100,96,93,90,86,83,80,76,73,70,66,63,60,56,53,50,46,43,40,36,33,30,26,23,20,16,13,10,6,3];
const regressiva = n => n <= 180 ? .225 : n <= 360 ? .2 : n <= 720 ? .175 : .15;
function aliquota(tipo, tit, inicio, n) {
  if (tipo === 'poup') return tit === 'pf' ? 0 : regressiva(n);
  if (tipo === 'lci' && tit === 'pf') return inicio >= '2027-01-01' ? .05 : 0;
  return regressiva(n);
}
// v: {tipo,tit,valor,taxa,inicio}; m: {cdi,dolar}
function rende(v, m, hoje) {
  if (v.pl) { const f = Math.pow(1 + m.cdi / 100, 1 / 252) - 1, fixo = ['cdb', 'selic', 'lci'].includes(v.tipo); return {bruto: v.valor, liquido: v.liq, ir: v.valor - v.liq, diario: fixo ? v.valor * f * (v.taxa || 100) / 100 : 0, al: 0}; }
  if (v.tipo === 'usd') return {bruto: v.valor * m.dolar, liquido: v.valor * m.dolar, ir: 0, diario: 0, al: 0};
  if (['acao', 'fii', 'outro'].includes(v.tipo)) return {bruto: v.valor, liquido: v.valor, ir: 0, diario: 0, al: 0};
  const n = dias(v.inicio, hoje), u = uteis(v.inicio, hoje);
  let bruto, diario;
  if (v.tipo === 'poup') { bruto = v.valor * Math.pow(1.005, Math.floor(n / 30.4375)); diario = bruto * .005 / 21; }
  else { const f = 1 + (Math.pow(1 + m.cdi / 100, 1 / 252) - 1) * (v.taxa || 100) / 100; bruto = v.valor * Math.pow(f, u); diario = bruto * (f - 1); }
  const g = bruto - v.valor, iof = v.tipo !== 'poup' && v.tipo !== 'lci' && n < 30 ? g * IOF[n] / 100 : 0;
  const al = aliquota(v.tipo, v.tit, v.inicio, n), ir = (g - iof) * al;
  return {bruto, liquido: bruto - iof - ir, ir, iof, diario, al};
}
// Passar p% do faturamento do ano para o CPF. Nunca passa do lucro: acima dele não é lucro para distribuir.
function percentual(d, x, p) {
  const quer = x.receita * p / 100, total = Math.min(quer, x.lucro), isento = Math.min(total, x.isento), trib = total - isento;
  const sem = irAnual(d.outros + trib, d.ded).imposto - irAnual(d.outros, d.ded).imposto;
  return {p, quer, total, isento, trib, sem: Math.max(0, sem), falta: Math.max(0, quer - x.lucro), jaFoi: d.ret, resta: Math.max(0, total - d.ret)};
}
// Projeção para frente, com aporte mensal. taxaAno em % ao ano, já ajustada ao tipo.
function projeta({valor, aporte = 0, meses, tipo, tit, taxaAno, inicio}) {
  const i = tipo === 'poup' ? .005 : Math.pow(1 + taxaAno / 100, 1 / 12) - 1; let bruto = 0, liquido = 0, posto = 0;
  for (let m = 0; m < meses || m === 0; m++) { const v = (m ? 0 : valor) + aporte, r = meses - m; if (!v) continue;
    const f = v * Math.pow(1 + i, r), g = f - v, d = new Date(dia(inicio)); d.setMonth(d.getMonth() + m);
    const al = tipo === 'livre' ? .15 : aliquota(tipo, tit, iso(d), Math.round(r * 30.4375));
    posto += v; bruto += f; liquido += f - Math.max(0, g) * al; }
  if (tipo === 'selic') liquido -= Math.max(0, posto - 1e4) * .002 * meses / 12;
  return {posto, bruto, liquido, ganho: liquido - posto};
}
// Carteira real para frente. Sem valor: mantém o que existe. Com valor: divide o dinheiro novo na mesma proporção.
// Dólar, ações e fundos ficam parados: ninguém sabe a cotação futura.
function projetaCarteira(l, m, hoje, meses, valor) {
  const at = l.map(v => ({v, r: rende(v, m, hoje)})), tot = at.reduce((s, i) => s + i.r.liquido, 0); if (!(tot > 0)) return null;
  const n = Math.round(meses * 30.4375), itens = at.map(({v, r}) => {
    const fixo = !['usd', 'acao', 'fii', 'outro'].includes(v.tipo), peso = r.liquido / tot, base = valor > 0 ? valor * peso : r.liquido; let fim = base;
    if (fixo && valor > 0) fim = projeta({valor: base, meses, tipo: v.tipo, tit: v.tit, taxaAno: 100 * (Math.pow(1 + (Math.pow(1 + m.cdi / 100, 1 / 252) - 1) * (v.taxa || 100) / 100, 252) - 1), inicio: hoje}).liquido;
    else if (fixo) { const i = v.tipo === 'poup' ? Math.pow(1.005, meses) : Math.pow(1 + (Math.pow(1 + m.cdi / 100, 1 / 252) - 1) * (v.taxa || 100) / 100, 21 * meses), b = r.bruto * i, al = aliquota(v.tipo, v.tit, v.inicio, dias(v.inicio, hoje) + n); fim = b - Math.max(0, b - v.valor) * al - (v.pl ? r.bruto - r.liquido : 0); }
    return {v, peso, base, fim, fixo}; });
  return {itens, base: itens.reduce((s, i) => s + i.base, 0), fim: itens.reduce((s, i) => s + i.fim, 0)};
}
// Tira CPF, CNPJ, telefone, agência e conta da descrição antes de guardar
const limpa = t => String(t).replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '•••').replace(/\b[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}\b/gi, '•••').replace(/\b(ag|ag[eê]ncia|cc|c\/c|conta|cta|cart[aã]o|final|senha|cvv)([\s.:nº°-]*)\d{3,}(-[\dx])?\b/gi, '$1$2•••').replace(/\d[\d.\-\/ ]{4,}\d/g, m => m.replace(/\D/g, '').length >= 6 ? '•••' : m).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').slice(0, 120).trim();
function digest(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
function numero(s) {
  s = String(s).replace(/[R$\s"]/g, ''); if (!s) return NaN;
  const neg = /^\(.*\)$|-$|D$/i.test(s) || s[0] === '-'; s = s.replace(/[^\d.,]/g, '');
  const v = s.lastIndexOf(','), p = s.lastIndexOf('.');
  if (v > p) s = s.replace(/\./g, '').replace(',', '.');
  else if (p > v && v >= 0) s = s.replace(/,/g, '');
  else if (p >= 0 && v < 0 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return s ? (neg ? -1 : 1) * parseFloat(s) : NaN;
}
function lerData(s) {
  let m = /^\s*"?(\d{4})-?(\d{2})-?(\d{2})/.exec(s); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^\s*"?(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4}|\d{2})/.exec(s);
  return m ? `${m[3].length < 3 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}
function lerOfx(t) {
  const c = (b, k) => (new RegExp('<' + k + '>([^<\\r\\n]*)', 'i').exec(b) || [])[1]?.trim() || '';
  const saldo = numero(c((/<LEDGERBAL>[\s\S]*/i.exec(t) || [''])[0], 'BALAMT'));
  const itens = t.split(/<STMTTRN>/i).slice(1).map(b => ({d: lerData(c(b, 'DTPOSTED')), v: numero(c(b, 'TRNAMT')), t: [c(b, 'NAME'), c(b, 'MEMO')].filter((x, i, a) => x && a.indexOf(x) === i).join(' '), f: c(b, 'FITID')})).filter(x => x.d && x.v);
  return {itens, saldo: isNaN(saldo) ? null : saldo};
}
function partir(l, s) { const o = []; let c = '', q = 0; for (const ch of l) ch === '"' ? q ^= 1 : ch === s && !q ? (o.push(c), c = '') : c += ch; o.push(c); return o.map(x => x.trim()); }
function lerCsv(t) {
  const L = t.replace(/^\uFEFF/, '').split(/\r?\n/).filter(x => x.trim()), norm = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const h = L.findIndex(l => /data|date/.test(norm(l)) && /valor|amount|credito|entrada|value/.test(norm(l)));
  if (h < 0) return {itens: [], saldo: null};
  const s = [';', '\t', ','].sort((a, b) => L[h].split(b).length - L[h].split(a).length)[0], H = partir(L[h], s).map(norm), ix = r => H.findIndex(x => r.test(x));
  const D = ix(/data|date/), V = ix(/valor|amount|value/), C = ix(/credito|entrada/), B = ix(/debito|saida/), T = ix(/descri|histor|title|memo|lancamento|detalhe/), I = ix(/^id|identificador/);
  const itens = L.slice(h + 1).map(l => { const p = partir(l, s); let v = V >= 0 ? numero(p[V] || '') : NaN;
    if (isNaN(v)) { const c = numero(p[C] || ''), b = numero(p[B] || ''); v = c ? Math.abs(c) : b ? -Math.abs(b) : NaN; }
    return {d: lerData(p[D] || ''), v, t: p[T] || 'Sem descrição', f: I >= 0 ? p[I] : ''}; }).filter(x => x.d && x.v);
  return {itens, saldo: null};
}
/* Desconto mensal: INSS e IR na fonte. */
const c2 = v => Math.round(v * 100) / 100;
function inssMes(s) { let q = 0, de = 0; for (const [ate, a] of G.inss) { if (s > de) q += (Math.min(s, ate) - de) * a; de = ate; } return c2(q); }
function irMes(s, ded = 0, dep = 0) {
  const x = G.irx, d = Math.max(x.simp, ded + dep * x.dep), b = Math.max(0, s - d), [, a, k] = G.irm.find(f => b <= f[0]);
  const cheio = Math.max(0, b * a - k), red = Math.min(cheio, s <= x.ate ? x.red : s <= x.ate2 ? Math.max(0, x.k - x.c * s) : 0); return {ir: c2(cheio - red), cheio: c2(cheio), red: c2(red), base: c2(b)};
}
/* Autônomo: 20% sobre o que recebeu, entre o mínimo e o teto, ou 11% sobre o mínimo. */
const inssAut = (v, pl) => v > 0 ? c2(pl === '11' ? G.min * .11 : Math.min(G.inss[3][0], Math.max(G.min, v)) * .2) : 0;
/* Simples Nacional: alíquota efetiva pela receita dos últimos 12 meses. */
function simples(anexo, rbt, mes, folha = 0) {
  const N = G.sn, fr = rbt > 0 ? folha / rbt : 0, an = anexo === 'V' && fr >= N.fr ? 'III' : anexo, i = N.ate.findIndex(l => rbt <= l); if (i < 0) return {fora: 1, an, fr}; const [a, k] = N[an][i];
  const ef = rbt > 0 ? Math.max(0, (rbt * a - k) / rbt) : a; return {an, fr, ef, das: c2(mes * ef), faixa: i + 1, sub: rbt > N.sub};
}
/* O que a empresa faz: anexo do Simples, presunção de IRPJ e CSLL, e se paga ISS ou ICMS. */
const ATV = {com: ['Comércio', 'I', .08, .12, 'icms'], ind: ['Indústria', 'II', .08, .12, 'icms'], ser: ['Serviços em geral', 'III', .32, .32, 'iss'], int: ['Serviço intelectual ou técnico', 'V', .32, .32, 'iss'], hosp: ['Clínica com serviço hospitalar, exame', 'V', .08, .12, 'iss'], obra: ['Obra, limpeza, vigilância, advocacia', 'IV', .32, .32, 'iss'], carga: ['Transporte de carga', 'III', .08, .12, 'icms'], pas: ['Transporte de passageiros', 'III', .16, .12, 'iss']};
/* Imposto do ano nos três regimes. e: receita, folha (com pró-labore), pro (só pró-labore), compras, despesas, prej, iss, icms, red (desconto na CBS). */
function regimes(e) {
  const E = G.emp, [, anexo, pi, pc, lo] = ATV[e.atv] || ATV.ser, r = Math.max(0, e.receita), fol = Math.max(0, e.folha), pro = Math.min(fol, Math.max(0, e.pro)), sal = fol - pro, com = Math.max(0, e.compras), tot = l => c2(l.reduce((q, x) => q + x[1], 0)), fim = (l, o = {}) => { l = l.map(x => [x[0], c2(x[1]), x[2] || '']); const t = tot(l); return {l, total: t, ef: r ? t / r : 0, mes: c2(t / 12), ...o}; };
  const cpp = sal * (E.cpp + E.rat + E.terc) + pro * E.cpp, local = lo === 'iss' ? r * e.iss : Math.max(0, r - com) * e.icms, nl = lo === 'iss' ? 'ISS' : 'ICMS', dest = r * (lo === 'iss' ? e.iss : e.icms), adic = b => b * E.irpj + Math.max(0, b - E.adicate) * E.adic;
  const cbs = Math.max(0, ((r - dest) * (1 - e.red) - com) * (E.cbs + E.ibs)), nv = E.cbs > 0, o = {};
  const q = simples(anexo, r, r, fol); if (q.fora) o.sn = {fora: 'O Simples vai até ' + (G.sn.ate[5] / 1e6).toLocaleString('pt-BR') + ' milhões por ano.'};
  else { const l = [['DAS', r * q.ef, `Anexo ${q.an}, ${q.faixa}ª faixa`]]; if (anexo === 'IV') l.push(['INSS da folha', sal * (E.cpp + E.rat) + pro * E.cpp, 'Fora do DAS no Anexo IV']); if (q.sub) l.push([nl, local, 'Fora do DAS acima de R$ 3,6 milhões']); o.sn = fim(l, {q}); }
  if (r > E.limlp) o.lp = {fora: 'O Lucro Presumido vai até ' + E.limlp / 1e6 + ' milhões por ano.'};
  else { const ex = Math.max(0, r - E.acrde), bi = pi * (r + ex * E.acri), bc = pc * (r + ex * E.acrc); o.lp = fim([['IRPJ', adic(bi), `${E.irpj * 100}% sobre lucro presumido de ${Math.round(pi * 100)}% da receita`], ['CSLL', bc * E.csll, `${E.csll * 100}% sobre ${Math.round(pc * 100)}% da receita`], nv ? ['CBS e IBS', cbs, 'Cobrados por fora do preço, já com o crédito das compras'] : ['PIS e Cofins', r * E.pis, 'Sobre a receita'], [nl, local, ''], ['INSS da folha', cpp, 'Parte da empresa']], {bi, bc, ex}); }
  const pis = nv ? 0 : Math.max(0, (r - (lo === 'icms' ? dest : 0) - com) * E.pisr), bruto = r - com - Math.max(0, e.despesas) - fol - sal * E.fgts - cpp - local - pis, usa = Math.min(Math.max(0, e.prej), Math.max(0, bruto) * E.prej), lucro = Math.max(0, bruto - usa);
  o.lr = fim([['IRPJ', adic(lucro), 'Sobre o lucro de verdade'], ['CSLL', lucro * E.csll, ''], nv ? ['CBS e IBS', cbs, 'Cobrados por fora do preço, já com o crédito das compras'] : ['PIS e Cofins', pis, 'Com o crédito das compras'], [nl, local, ''], ['INSS da folha', cpp, 'Parte da empresa']], {bruto: c2(bruto), usa: c2(usa), lucro: c2(lucro)});
  const v = ['sn', 'lp', 'lr'].filter(k => !o[k].fora); o.melhor = r > 0 ? v.sort((a, b) => o[a].total - o[b].total)[0] : ''; return o;
}
/* Boleto: confere os dígitos e lê valor e vencimento. 47 números é de banco; 48 é conta de luz, água, imposto. */
const mod10 = s => { let q = 0; [...s].reverse().forEach((c, i) => { const n = +c * (i % 2 ? 1 : 2); q += n > 9 ? n - 9 : n; }); return (10 - q % 10) % 10; };
const soma11 = s => { let q = 0, p = 2; for (const c of [...s].reverse()) { q += +c * p; p = p === 9 ? 2 : p + 1; } return q % 11; };
function lerBoleto(txt, hj = new Date()) {
  let s = String(txt).replace(/\D/g, ''); if (s.length === 47) {
    if (mod10(s.slice(0, 9)) !== +s[9] || mod10(s.slice(10, 20)) !== +s[20] || mod10(s.slice(21, 31)) !== +s[31]) return null;
    const c = s.slice(0, 4) + s.slice(33) + s.slice(4, 9) + s.slice(10, 20) + s.slice(21, 31), g = 11 - soma11(c); if ((g > 9 ? 1 : g) !== +s[32]) return null;
    const f = +s.slice(33, 37), v = +s.slice(37) / 100; let d = ''; if (f >= 1000) { const a = new Date(1997, 9, 7 + f, 12), b = new Date(2025, 1, 22 + f - 1000, 12), x = Math.abs(a - hj) < Math.abs(b - hj) ? a : b; d = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }
    return {lin: s, v, d};
  }
  if (s.length === 48 && s[0] === '8') { const onze = '89'.includes(s[2]), dv = b => { if (!onze) return mod10(b); const r = soma11(b); return r < 2 ? 0 : 11 - r; }; let c = ''; for (let i = 0; i < 4; i++) { const b = s.slice(i * 12, i * 12 + 11); if (dv(b) !== +s[i * 12 + 11]) return null; c += b; } return {lin: s, v: '68'.includes(s[2]) ? +c.slice(4, 15) / 100 : 0, d: ''}; }
  return null;
}
const acharBoleto = t => { for (const r of [/\d{5}[. ]?\d{5}\s*\d{5}[. ]?\d{6}\s*\d{5}[. ]?\d{6}\s*\d\s*\d{14}/g, /8\d{10}[- ]?\d\s*\d{11}[- ]?\d\s*\d{11}[- ]?\d\s*\d{11}[- ]?\d/g]) for (const m of String(t).match(r) || []) { const b = lerBoleto(m); if (b) return b.lin; } return ''; };
/* Aviso do banco sobre boleto: tira emissor, valor e vencimento, se estiverem escritos. Devolve null se não for boleto a pagar. */
function lerAviso(txt, em) {
  const s = String(txt || '').replace(/[\u0000-\u001f\u00a0]+/g, ' ').replace(/ +/g, ' ').trim().slice(0, 500);
  if (!/\bboletos?\b|\bDDA\b/i.test(s)) return null;
  if (/\b(foi|est[aá]) pag[oa]\b|pag(ou|amos) |pagamento (de boleto )?(foi )?(realizad|confirmad|efetuad|aprovad|agendad)|comprovante|voc[eê] (emitiu|gerou|recebeu um pagamento)|seu cliente|parcel[ae]|cashback|empr[eé]stimo|pague (seus |qualquer |um |o )?boletos? (com|no|pelo|usando|em at[eé])|cancelad|baixad[oa]/i.test(s)) return null;
  const mv = /R\$ ?(\d{1,3}(?:\.\d{3})+,\d\d|\d+,\d\d|\d{1,3}(?:\.\d{3})+|\d+)(?!\d)/.exec(s), v = mv ? parseFloat(mv[1].replace(/\./g, '').replace(',', '.')) : 0;
  if (!v && !/nov[oa]s?|registrad|emitid|cheg(ou|aram)|encontr|venc|receb|pendente|identific|a pagar|dispon[ií]ve|em seu nome|no seu (cpf|cnpj|nome)/i.test(s)) return null;
  const h = new Date(em + 'T12:00'), f = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; let d = '', m;
  if (m = /\b(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{4}|\d\d))?\b(?!,)/.exec(s.replace(mv ? mv[0] : /$^/, ' '))) { let y = m[3] ? +(m[3].length < 3 ? '20' + m[3] : m[3]) : h.getFullYear(); const x = new Date(y, m[2] - 1, +m[1], 12); if (!m[3] && x < h - 864e5 * 60) x.setFullYear(y + 1); if (x.getMonth() === m[2] - 1) d = f(x); }
  else if (m = /\b(\d{1,2}) de (jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*/i.exec(s)) { const x = new Date(h.getFullYear(), 'janfevmarabrmaijunjulagosetoutnovdez'.indexOf(m[2].toLowerCase()) / 3, +m[1], 12); if (x < h - 864e5 * 60) x.setFullYear(x.getFullYear() + 1); d = f(x); }
  else if (/venc\w* (é )?amanh[aã]/i.test(s)) { const x = new Date(h); x.setDate(x.getDate() + 1); d = f(x); } else if (/venc\w* (é )?hoje/i.test(s)) d = f(h);
  const lim = s.replace(/R\$ ?[\d.,]*\d/g, ' | ').replace(/\b\d{1,2}[\/.]\d{1,2}([\/.]\d{2,4})?\b/g, ' | ').replace(/ +/g, ' '), NAO = /^(cpf|cnpj|dda|boletos?|r\$|valor|venc\w*|hoje|amanh[aã]|pagamento|conta|app|abra|toque|confira|veja|voc[eê]|seu|sua|nov[oa]|nubank|inter|ita[uú]|bradesco|santander|caixa|banco|c6|picpay)\b/i; let e = '';
  for (const r of [/(?:benefici[aá]rio|emissor|cedente|emitid[oa] por|enviad[oa] por|registrad[oa] por|cobran[cç]a de|empresa):? +([^|,;!?:]{2,60})/i, /boletos? (?:novo )?(?:\| )?(?:d[aeo]|por) +(?!\|)([^|,;!?:]{2,60})/i, /\| ?(?:d[aeo]|para|por) +([^|,;!?:]{2,60})/i, /^([A-ZÀ-Ý][^|,;!?:]{1,50}?) (?:emitiu|registrou|enviou|gerou)/, /[.!:] +([A-ZÀ-Ý][^|,;!?:]{1,50}?) (?:no valor|com venc|\|)/]) { const q = r.exec(lim); if (!q) continue; const n = q[1].split(/ (?:no valor|com venc|que venc|venc\w*|em seu|no seu|para voc|foi|cheg\w+|est[aá]|em aberto|dispon\w+|registrad\w*|no dia|dia|at[eé]|no|na) |\. |\.$| - | • /i)[0].replace(/[ .\-•]+(no valor|com|e|de|que vence|vence)?$/i, '').trim(); if (n.length > 1 && !NAO.test(n) && /^[A-ZÀ-Ý0-9]/.test(n)) { e = n.slice(0, 50); break; } }
  return {e, v: v > 0 && v < 1e7 ? v : 0, d};
}
if (typeof module !== 'undefined') module.exports = {lerAviso, validaTrib, trocaTrib, usaAno, dasMei, regimes, inssAut, ATV, tb: () => TB, inssMes, irMes, simples, lerBoleto, acharBoleto, mod10, soma11, percentual, projetaCarteira, projeta, limpa, digest, R, irAnual, folgaSemIr, mei, rende, numero, lerOfx, lerCsv, limiteMei, tabela};
