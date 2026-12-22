// Leitura de NFS-e (PDF do modelo nacional ou XML) e conferência com o que entrou na conta. Sem tela.
const MESN = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
function mesRef(txt, emissao) {
  const m = /(janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s*(?:de|\/|-)?\s*(20\d\d)/i.exec(txt || '');
  return m ? m[2] + '-' + String(MESN.findIndex(x => x.slice(0, 3) === m[1].toLowerCase().slice(0, 3)) + 1).padStart(2, '0') : emissao.slice(0, 7);
}
// itens: [{s, x, y}] de cada pedaço de texto da página; y cresce para cima
function lerDanfse(itens) {
  const L = itens.map(i => ({...i, s: i.s.trim()})).filter(i => i.s), tudo = L.map(i => i.s).join(' ');
  if (!/NFS-?e/i.test(tudo)) return null;
  const sob = e => L.filter(i => i !== e && Math.abs(i.x - e.x) < 14 && e.y - i.y > 1 && e.y - i.y < 24).sort((a, b) => b.y - a.y);
  const abaixo = (r, ok) => { for (const e of L.filter(i => r.test(i.s))) { const c = sob(e).find(i => ok.test(i.s)); if (c) return c.s; } return ''; };
  const V = /\d[\d.]*,\d\d/, D = /\d\d\/\d\d\/\d{4}/, nv = s => parseFloat(s.replace(/[^\d,]/g, '').replace(',', '.'));
  const liq = abaixo(/^VALOR L[ÍI]QUIDO DA NFS-e$/i, V);
  let valor = abaixo(/VALOR DA OPERA|VALOR DO SERVI/i, V);
  if (!valor) { const m = /VALOR (?:DA OPERA[ÇC][ÃA]O|DO SERVI[ÇC]O)[^\d]{0,80}?R\$\s*([\d.]+,\d\d)/i.exec(tudo); valor = m ? m[1] : liq; }
  const em = (D.exec(abaixo(/DATA E HORA DA EMISS[ÃA]O DA NFS-e/i, D) || tudo) || [''])[0];
  if (!valor || !em) return null;
  const nomes = L.filter(i => /^Nome \/ Nome Empresarial/i.test(i.s)).sort((a, b) => b.y - a.y), d = em.split('/').reverse().join('-');
  return {num: abaixo(/N[ÚU]MERO DA NFS-e/i, /^\d+$/), d, ref: mesRef(tudo, d), valor: nv(valor), liq: liq ? nv(liq) : nv(valor), tom: nomes[1] ? sob(nomes[1])[0]?.s || '' : '', chave: (/\b\d{50}\b/.exec(tudo) || [''])[0], canc: /NFS-?e\s+(CANCELADA|SUBSTITU[IÍ]DA)/i.test(tudo)};
}
function lerXmlNota(doc) {
  const T = (n, k) => n?.getElementsByTagNameNS('*', k)[0], g = (...n) => { for (const k of n) { const s = T(doc, k)?.textContent.trim(); if (s) return s; } return ''; };
  const valor = parseFloat(g('vServ', 'ValorServicos')), d = g('dhProc', 'dhEmi', 'DataEmissao').slice(0, 10);
  if (!(valor > 0) || !/^\d{4}-\d\d-\d\d$/.test(d)) return null;
  const toma = T(doc, 'toma') || T(doc, 'TomadorServico') || T(doc, 'Tomador'), nm = T(toma, 'xNome') || T(toma, 'RazaoSocial');
  return {num: g('nNFSe', 'Numero'), d, ref: mesRef(g('xDescServ', 'Discriminacao'), d), valor, liq: parseFloat(g('vLiq', 'ValorLiquidoNfse')) || valor, tom: nm ? nm.textContent.trim() : '', chave: (T(doc, 'infNFSe')?.getAttribute('Id') || '').replace(/\D/g, ''), canc: false};
}
// ent: [{i, d, v, t}] entradas possíveis. Cada depósito serve para uma nota só.
function confere(notas, ent) {
  const usados = new Set(), res = new Map(), t = s => new Date(s + 'T12:00').getTime(), DIA = 864e5, c2 = v => Math.round(v * 100);
  const jan = n => { const a = Math.min(t(n.ref + '-01'), t(n.d) - 20 * DIA), b = t(n.d) + 75 * DIA; return ent.filter(e => !usados.has(e.i) && t(e.d) >= a && t(e.d) <= b).sort((x, y) => Math.abs(t(x.d) - t(n.d)) - Math.abs(t(y.d) - t(n.d))); };
  const vivas = notas.filter(n => !n.canc).sort((a, b) => a.d < b.d ? -1 : 1), poe = (n, l, s) => { l.forEach(e => usados.add(e.i)); res.set(n.i, {s, l, soma: l.reduce((q, e) => q + e.v, 0)}); };
  for (const n of vivas) { const e = jan(n).find(e => c2(e.v) === c2(n.liq) || c2(e.v) === c2(n.valor)); if (e) poe(n, [e], 'ok'); }
  // pagamento dividido em 2 ou 3
  for (const n of vivas) if (!res.has(n.i)) {
    const l = jan(n).slice(0, 14), al = c2(n.liq); let a = null;
    for (let i = 0; i < l.length && !a; i++) for (let j = i + 1; j < l.length && !a; j++) { const s = c2(l[i].v) + c2(l[j].v); if (s === al) a = [l[i], l[j]]; for (let k = j + 1; k < l.length && !a; k++) if (s + c2(l[k].v) === al) a = [l[i], l[j], l[k]]; }
    if (a) poe(n, a, 'ok');
  }
  // valor diferente: só quando o nome do cliente aparece no depósito
  const lim = s => String(s).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), pal = s => lim(s).split(/[^A-Z0-9]+/).filter(w => w.length > 3 && !/^(LTDA|EIRELI|COMERCIO|SERVICOS)$/.test(w)).slice(0, 2);
  for (const n of vivas) if (!res.has(n.i)) {
    const w = pal(n.tom), l = n.ok || !w.length ? [] : jan(n).filter(e => w.every(p => lim(e.t).includes(p)) && e.v < n.liq * 1.5), g = []; let q = 0;
    for (const e of l) if (q + e.v <= n.liq + .01) { g.push(e); q += e.v; }
    g.length ? poe(n, g, 'parcial') : l[0] ? poe(n, [l[0]], 'parcial') : res.set(n.i, {s: n.ok ? 'mao' : 'nada', l: [], soma: 0});
  }
  return {res, usados};
}
if (typeof module !== 'undefined') module.exports = {lerDanfse, confere, mesRef};
