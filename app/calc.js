// Regras e contas. Sem acesso à tela, para poder ser testado sozinho.
const R = {
  limite: {2025: 81000, 2026: 81000, 2027: 110000, 2028: 140000},
  pct: {com: .08, pas: .16, ser: .32},
  // Tabela anual do ano-calendário 2026 (12 x a tabela mensal vigente)
  faixas: [[29145.60, 0], [33919.80, .075], [45012.60, .15], [55976.16, .225], [Infinity, .275]],
  simplMax: 17640, dep: 2275.08, educ: 3561.50,
  das: {com: 82.05, ser: 86.05, pas: 86.05, mix: 87.05}
};
const limiteMei = (ano, mesAbertura) => {
  const l = R.limite[ano] || (ano > 2028 ? 140000 : 81000);
  return mesAbertura > 1 ? l / 12 * (13 - mesAbertura) : l;
};
function tabela(base) {
  let imp = 0, de = 0;
  for (const [ate, a] of R.faixas) { if (base > de) imp += (Math.min(base, ate) - de) * a; de = ate; }
  return imp;
}
// rend = rendimentos tributáveis do ano; ded = deduções comprovadas
function irAnual(rend, ded = 0) {
  if (rend <= 0) return {imposto: 0, desconto: 0, modelo: 'simplificado', bruto: 0, reducao: 0};
  const simp = Math.min(rend * .2, R.simplMax), desconto = Math.max(simp, ded);
  const bruto = tabela(Math.max(0, rend - desconto));
  let red = rend <= 60000 ? 2694.15 : rend <= 88200 ? Math.max(0, 8429.73 - .095575 * rend) : 0;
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
const limpa = t => String(t).replace(/\d[\d.\-\/ ]{4,}\d/g, m => m.replace(/\D/g, '').length >= 6 ? '•••' : m).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').slice(0, 120).trim();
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
/* Desconto mensal de 2026: INSS (Portaria MPS/MF 13/2026) e IR na fonte (Leis 15.191 e 15.270/2025). */
const INSS = [[1621, .075], [2902.84, .09], [4354.27, .12], [8475.55, .14]], c2 = v => Math.round(v * 100) / 100;
function inssMes(s) { let q = 0, de = 0; for (const [ate, a] of INSS) { if (s > de) q += (Math.min(s, ate) - de) * a; de = ate; } return c2(q); }
function irMes(s, ded = 0, dep = 0) {
  const d = Math.max(607.2, ded + dep * 189.59), b = Math.max(0, s - d), [a, k] = b <= 2428.8 ? [0, 0] : b <= 2826.65 ? [.075, 182.16] : b <= 3751.05 ? [.15, 394.16] : b <= 4664.68 ? [.225, 675.49] : [.275, 908.73];
  const cheio = Math.max(0, b * a - k), red = Math.min(cheio, s <= 5000 ? 312.89 : s <= 7350 ? Math.max(0, 978.62 - .133145 * s) : 0); return {ir: c2(cheio - red), cheio: c2(cheio), red: c2(red), base: c2(b)};
}
/* Simples Nacional: alíquota efetiva pela receita dos últimos 12 meses. */
const SN = {ate: [180e3, 360e3, 720e3, 18e5, 36e5, 48e5], I: [[.04, 0], [.073, 5940], [.095, 13860], [.107, 22500], [.143, 87300], [.19, 378e3]], II: [[.045, 0], [.078, 5940], [.1, 13860], [.112, 22500], [.147, 85500], [.3, 72e4]], III: [[.06, 0], [.112, 9360], [.135, 17640], [.16, 35640], [.21, 125640], [.33, 648e3]], IV: [[.045, 0], [.09, 8100], [.102, 12420], [.14, 39780], [.22, 183780], [.33, 828e3]], V: [[.155, 0], [.18, 4500], [.195, 9900], [.205, 17100], [.23, 62100], [.305, 54e4]]};
function simples(anexo, rbt, mes, folha = 0, ano = 2026) {
  const fr = rbt > 0 ? folha / rbt : 0, an = anexo === 'V' && fr >= .28 ? 'III' : anexo, i = SN.ate.findIndex(l => rbt <= l); if (i < 0) return {fora: 1, an, fr}; let [a, k] = SN[an][i]; if (i === 5 && ano >= 2027) a -= .001;
  const ef = rbt > 0 ? Math.max(0, (rbt * a - k) / rbt) : a; return {an, fr, ef, das: c2(mes * ef), faixa: i + 1, sub: rbt > 36e5};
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
if (typeof module !== 'undefined') module.exports = {inssMes, irMes, simples, lerBoleto, acharBoleto, mod10, soma11, percentual, projetaCarteira, projeta, limpa, digest, R, irAnual, folgaSemIr, mei, rende, numero, lerOfx, lerCsv, limiteMei, tabela};
