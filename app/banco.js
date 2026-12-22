// Tradução dos dados do Open Finance (conector Pluggy Passport) para o formato do app. Sem tela, para testar sozinho.
const PCAT = [[/credit card payment/, 'fat'], [/same person|internal transfer/, 'trans'], [/interests charged|late payment|tax on financial|overdraft|bank fees/, 'juros'], [/loan|financing/, 'divida'], [/salary|payroll/, 'sal'], [/interests and dividends|proceeds/, 'rend'],
  [/grocer|supermarket/, 'merc'], [/food|restaurant|leisure|entertain|travel|cinema|game|sport/, 'lazer'], [/education|school|university/, 'educ'], [/donation|religi/, 'igreja'], [/health|pharmac|hospital|dent|optic/, 'saude'], [/fuel|gas station|taxi|ride|parking|toll|transport|automotive|vehicle/, 'transp'],
  [/rent|housing|utilit|electric|water|internet|telecom|mobile/, 'casa'], [/digital|streaming|software|music/, 'assin'], [/investment|fixed income|treasury/, 'inv'], [/shopping|cloth|electronic|houseware|pet /, 'compra']];
const ENTRA = ['sal', 'rend', 'trans'], INTERNO = /dindim|cofrinho|caixinha|reserva (programada|por gastos)|dinheiro (retirado|reservado)|porquinho/i;
// t: lançamento do conector; card: se a conta é cartão; temCartao: se o cartão desse banco também está ligado
const semAc = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const soNome = x => { const d = semAc(String(x || '')); if (String(d).includes('|') && /pix|transfer|ted/i.test(d)) return String(d).split('|').pop().replace(/[^A-Za-zÀ-ÿ ]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase(); const m = /(?:pix|transfer[eê]ncia|ted)\b.*?(?:recebid[oa]|enviad[oa])[\s\-:]*(.*)$/i.exec(String(d || '')); return m ? m[1].replace(/[^A-Za-zÀ-ÿ ]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase() : ''; };
// O nome do titular é o que mais aparece nas transferências que o banco já marcou como da mesma pessoa
function meuNome(l) { const c = {}; for (const t of l) if (/same person/i.test(t.category || '')) { const n = soNome(t.description); if (n.includes(' ')) c[n] = (c[n] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || ''; }
const ehPJ = (c, b) => c.pj === true || b?.pj === true || /empresa|\bpj\b|business|empresarial/i.test(`${b?.institution || ''} ${c.institution || ''}`);
function classifica(t, card, temCartao, pj, eu) {
  const v = (t.type === 'CREDIT' ? 1 : -1) * Math.abs(+t.amount || 0), d = String(t.description || ''), k = (PCAT.find(([r]) => r.test(String(t.category || '').toLowerCase())) || [])[1];
  if (INTERNO.test(d)) return [v, 'trans', 0];
  if (/empr[eé]stimo/i.test(d) && v < 0) return [v, 'divida', 0];
  const meu = k === 'trans' || eu && soNome(d) === eu;
  if (k === 'fat' || /pagamento.*(fatura|cart[aã]o de cr[eé]dito)/i.test(d)) return card || temCartao ? [v, 'trans', 0] : [v, pj ? 'pess' : 'outs', 1];
  if (pj) {
    if (meu) return v < 0 ? [v, 'ret', 0] : [v, 'trans', 1];
    if (v > 0) return k === 'rend' || card ? [v, 'naorec', 0] : [v, null, 1];
    if (k === 'inv') return [v, 'inv', 0];
    const q = dono(d, t.category); return [v, q.d === 'n' ? 'desp' : 'pess', 1];
  }
  if (card && v > 0) return [v, 'out', 1];
  if (meu) return [v, 'trans', v > 0 ? 1 : 0];
  if (v > 0) return ENTRA.includes(k) ? [v, k, 0] : [v, 'out', 1];
  return k && !['sal', 'rend'].includes(k) ? [v, k, 0] : [v, null, 0];
}
function investimento(i, pj) {
  const s = `${i.subtype || ''} ${i.name || ''}`.toUpperCase(), cdi = /CDI|SELIC/.test(String(i.rateType || '').toUpperCase());
  let tipo = i.type === 'EQUITY' ? (/FII|REAL_ESTATE/.test(s) ? 'fii' : 'acao') : /LCI|LCA/.test(s) ? 'lci' : /TREASURY|TESOURO/.test(s) ? (/SELIC/.test(s) ? 'selic' : 'outro') : /CDB|RDB|\bLC\b/.test(s) && cdi ? 'cdb' : 'outro';
  if (tipo === 'lci' && !cdi) tipo = 'outro';
  const bal = +i.balance || 0, am = +i.amount || bal;
  return {id: 'p-' + i.id, nome: `${i.institution || ''} ${i.subtype && i.subtype.length < 9 ? i.subtype : ''}`.trim() || 'Investimento', tipo, tit: pj ? 'pj' : 'pf', valor: Math.max(am, bal), liq: bal, taxa: tipo === 'selic' ? 100 : +i.rate || 100, inicio: String(i.date || '').slice(0, 10), ...(/^20\d\d-\d\d-\d\d/.test(i.dueDate || '') ? {vence: i.dueDate.slice(0, 10)} : {}), pl: 1};
}
// De quem é o gasto? Olha a descrição e a categoria do banco. n: negócio, p: pessoal, d: depende do uso
const DONO = [
  [/\bdas\b|simples nac|simei|pgmei|minist[eé]rio da fazenda|contador|contabil|certificado digital|cart[oó]rio|junta comercial/i, 'n', 'Taxa ou serviço da empresa.'],
  [/nu pagamentos|fatura|cart[aã]o de cr[eé]dito|credit card payment/i, 'd', 'Fatura de cartão: só conta a parte das compras que foi do trabalho.'],
  [/faculd|univers|vitru|uniasselvi|unicesumar|estacio|anhanguera|escola|col[eé]gio|curso|mensalidade|education|school/i, 'p', 'Faculdade e curso são seus, não da empresa.'],
  [/igreja|minist[eé]rio (?!d[aeo] )|d[ií]zimo|oferta|donation|religi/i, 'p', 'Dízimo e oferta são pessoais. Pagar pelo CNPJ não diminui imposto: conta como retirada sua.'],
  [/netflix|spotify|prime video|disney|youtube|cinema|steam|playstation|xbox|bar |balada|show|ingresso|hotel|viagem|leisure|entertain|music|game|travel|sport/i, 'p', 'Lazer é pessoal.'],
  [/internet|fibra|telecom|claro|vivo|\btim\b|\boi\b|unifique|telefon|celular|mobile/i, 'd', 'Internet e celular contam se você usa no trabalho e a conta vem no CNPJ.'],
  [/farm[aá]c|drogar|hospital|cl[ií]nic|dentist|m[eé]dic|psic[oó]|academia|health|pharmac/i, 'p', 'Saúde é pessoal. No CPF ainda pode descontar do imposto.'],
  [/restaur|lanche|ifood|pizz|burger|padaria|food|eating/i, 'd', 'Comida só conta em atendimento ou viagem a trabalho, com nota no CNPJ.'],
  [/super ?merc|\bmercado\b(?! ?(pago|livre))|atacad|a[cç]ougue|grocer/i, 'p', 'Mercado é pessoal. Material para o trabalho conta, com nota no CNPJ.'],
  [/aluguel|condom|energia|celesc|casan|[aá]gua|luz|rent|housing|utilit/i, 'd', 'Conta de casa é pessoal. Se for do local de trabalho, conta.'],
  [/posto|combust|uber|99 ?app|ped[aá]gio|estaciona|oficina|fuel|taxi|ride|parking|transport|automotive/i, 'd', 'Combustível e transporte contam se foi para o trabalho, com nota no CNPJ.'],
  [/anthropic|claude|openai|google|microsoft|adobe|canva|hosting|dominio|software|digital|assinatura/i, 'd', 'Aplicativo conta se for ferramenta de trabalho.'],
  [/material|ferrament|papelaria|gr[aá]fica|fornecedor|distribuid|embalag|uniforme|equipament|office/i, 'n', 'Material de trabalho conta, com nota no CNPJ.'],
  [/mercado ?livre|shopee|amazon|magalu|shein|roupa|cloth|shopping|houseware|electronic/i, 'd', 'Compra conta se for equipamento ou material de trabalho, com nota no CNPJ.']];
const grupo = (txt, cat) => { const k = (PCAT.find(([r]) => r.test(String(cat || '').toLowerCase())) || [])[1]; return ['merc','lazer','educ','igreja','saude','transp','casa','assin','compra'].includes(k) ? k : ''; };
function dono(txt, cat) { for (const [x, d, m] of DONO) if (x.test(txt + ' | ' + (cat || ''))) return {d, m}; return {d: 'd', m: 'Não sei o que é. Conta se foi para o trabalho e tem nota no CNPJ.'}; }
const mesmo = t => String(t).split('|').pop().toLowerCase().replace(/pix enviado|pelo pix|enviad[oa]|pagamento|compra|no d[eé]bito|no cr[eé]dito|transfer[eê]ncia/g, '').replace(/[^a-zà-ÿ]+/g, ' ').trim().slice(0, 40);
if (typeof module !== 'undefined') module.exports = {grupo, dono, mesmo, meuNome, soNome, ehPJ, classifica, investimento};
