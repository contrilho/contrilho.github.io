/* Contrilho no iPhone: faz o papel que o Android faz no outro app. Os dados ficam no aparelho, cifrados com uma chave que o navegador não deixa copiar. */
{
const VER = '3.18', LINK = 'https://contrilho.github.io/', q = s => document.querySelector(s), volta = (i, v) => window.__volta(i, v);
const PLUGGY = /^(\/(accounts|investments|identity)\?itemId=[0-9a-f-]{36}(&pageSize=500)?|\/items\/[0-9a-f-]{36}|\/v2\/transactions\?[A-Za-z0-9=&%._~+-]{1,1500})$/;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1, dentro = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const tela = h => { q('#main').innerHTML = h; for (const s of ['#nav', '#fab', '#olho', '#euB', 'footer']) q(s).style.display = 'none'; };
let bd, chave, token = '', ate = 0, ch = null, aviso = null, fila = Promise.resolve();
// Face ID / Touch ID: chave de acesso do próprio iPhone (WebAuthn + PRF, iOS novo). Somado à senha.
const sb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), tb64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
let bioOK = false; try { window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(v => bioOK = !!v).catch(() => {}); } catch {}
const pede = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const abre = () => { const r = indexedDB.open('contrilho', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); return pede(r); };
const pega = k => pede(bd.transaction('c').objectStore('c').get(k));
const poe = (k, v) => new Promise((ok, no) => { const t = bd.transaction('c', 'readwrite'), s = t.objectStore('c'); v === null ? s.delete(k) : s.put(v, k); t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });
const te = new TextEncoder(), td = new TextDecoder();
async function tranca(k, texto) { const iv = crypto.getRandomValues(new Uint8Array(12)), b = await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData: te.encode(k)}, chave, te.encode(texto)); await poe(k, {iv, b}); }
async function destranca(k) { const o = await pega(k); return o ? td.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: o.iv, additionalData: te.encode(k)}, chave, o.b)) : ''; }
const falhou = () => { q('#aviso').textContent = 'Não consegui guardar a última mudança. Veja se o iPhone tem espaço livre e faça um backup em Meus dados.'; };
const guarda = (k, t) => { fila = fila.then(() => tranca(k, t)).catch(falhou); };
const L = (k, v) => { try { if (v === undefined) return localStorage.getItem('ct-' + k); localStorage.setItem('ct-' + k, v); } catch { return null; } };
async function rede(u, o = {}) { const c = new AbortController(), t = setTimeout(() => c.abort(), 30000); try { const r = await fetch(u, {...o, signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', cache: 'no-store'}); return r.ok ? await r.text() : JSON.stringify({erro: r.status}); } catch { return '{"erro":"rede"}'; } finally { clearTimeout(t); } }
async function entra() { if (token && Date.now() < ate) return ''; const r = JSON.parse(await rede('https://api.pluggy.ai/auth', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({clientId: ch.i, clientSecret: ch.s})})); if (!r.apiKey) return JSON.stringify({erro: r.erro || 'rede'}); token = r.apiKey; ate = Date.now() + 54e5; return ''; }
async function compartilha(o) { try { await navigator.share(o); return true; } catch (e) { return e?.name === 'AbortError'; } }
function ponte(dados) {
  window.Ponte = {ios: true, ler: () => dados, gravar: t => { guarda('dados', t); return true; },
    itens: () => JSON.stringify(ch?.l || []), temChave: () => !!ch, gravaChave: (i, s, l) => { ch = {i, s, l: JSON.parse(l)}; token = ''; guarda('chaves', JSON.stringify(ch)); return true; }, mais: l => { if (!ch) return false; ch.l = [...new Set([...ch.l, ...JSON.parse(l)])]; guarda('chaves', JSON.stringify(ch)); return true; }, colar: () => navigator.clipboard.readText().catch(() => ''), apagaTudo: async () => { ch = null; token = ''; let ok = true; fila = fila.then(async () => { await poe('dados', null); await poe('chaves', null); }).catch(() => { ok = false; }); await fila; return ok; }, apagaChave: () => { ch = null; token = ''; fila = fila.then(() => poe('chaves', null)).catch(falhou); },
    pluggy: async (id, c) => { if (!ch || !PLUGGY.test(c)) return volta(id, '{"erro":401}'); let r; for (let n = 0; n < 2; n++) { r = await entra(); if (r) break; r = await rede('https://api.pluggy.ai' + c, {headers: {'X-API-KEY': token}}); if (!/^\{"erro":(401|403)\}$/.test(r)) break; token = ''; } volta(id, r); },
    forcar: async (id, item) => { if (!ch || !/^[0-9a-f-]{36}$/i.test(item)) return volta(id, '{"erro":401}'); let r; for (let n = 0; n < 2; n++) { r = await entra(); if (r) break; r = await rede('https://api.pluggy.ai/items/' + item, {method: 'PATCH', headers: {'X-API-KEY': token, 'Content-Type': 'application/json'}, body: '{}'}); if (!/^\{"erro":(401|403)\}$/.test(r)) break; token = ''; } volta(id, r); },
    bioDisp: () => false, bioTem: () => !!L('wa'), bioApaga: () => { try { localStorage.removeItem('ct-wa'); } catch {} },
    bioGuarda: async (id, raw) => { try { const salt = crypto.getRandomValues(new Uint8Array(32)); const cred = await navigator.credentials.create({publicKey: {rp: {id: location.hostname, name: 'Contrilho'}, user: {id: crypto.getRandomValues(new Uint8Array(16)), name: 'contrilho', displayName: 'Contrilho'}, challenge: crypto.getRandomValues(new Uint8Array(32)), pubKeyCredParams: [{type: 'public-key', alg: -7}, {type: 'public-key', alg: -257}], authenticatorSelection: {authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred'}, timeout: 6e4, extensions: {prf: {}}}}); const got = await navigator.credentials.get({publicKey: {challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{type: 'public-key', id: cred.rawId}], userVerification: 'required', timeout: 6e4, extensions: {prf: {eval: {first: salt}}}}}); const prf = got.getClientExtensionResults().prf; if (!prf || !prf.results || !prf.results.first) return volta(id, '!sem suporte'); const key = await crypto.subtle.importKey('raw', prf.results.first, {name: 'AES-GCM'}, false, ['encrypt']); const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, sb64(raw)); L('wa', JSON.stringify({id: tb64(cred.rawId), salt: tb64(salt), iv: tb64(iv), ct: tb64(ct)})); volta(id, 'ok'); } catch (e) { volta(id, '!' + (e && e.name || e)); } },
    bioAbre: async (id) => { try { const s = JSON.parse(L('wa') || 'null'); if (!s) return volta(id, '!sem cadastro'); const got = await navigator.credentials.get({publicKey: {challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{type: 'public-key', id: sb64(s.id)}], userVerification: 'required', timeout: 6e4, extensions: {prf: {eval: {first: sb64(s.salt)}}}}}); const prf = got.getClientExtensionResults().prf; if (!prf || !prf.results || !prf.results.first) return volta(id, '!sem suporte'); const key = await crypto.subtle.importKey('raw', prf.results.first, {name: 'AES-GCM'}, false, ['decrypt']); const raw = await crypto.subtle.decrypt({name: 'AES-GCM', iv: sb64(s.iv)}, key, sb64(s.ct)); volta(id, tb64(raw)); } catch (e) { volta(id, '!' + (e && e.name || e)); } },
    bcb: async (id, s) => volta(id, [1, 432, 4389].includes(s) ? await rede(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${s}/dados/ultimos/1?formato=json`) : '{"erro":"serie"}'),
    copiar: s => navigator.clipboard?.writeText(s).catch(() => {}),
    salvar: (nome, d) => { const f = new File([d], nome, {type: /\.pdf$/.test(nome) ? 'application/pdf' : /\.csv$/.test(nome) ? 'text/csv' : 'text/plain'}); (async () => { if (ios && navigator.canShare?.({files: [f]}) && await compartilha({files: [f]})) return volta(-2, true); const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); volta(-2, true); })(); },
    temAviso: () => false, pedeAviso: () => volta(-4, false), desligaAviso() {}, avisos() {}, testaAviso() {}, travado: () => false, trava() {},
    mandaApp: async () => { if (!navigator.share || !await compartilha({title: 'Contrilho', text: 'Contrilho: suas contas numa tela só, com ou sem MEI', url: LINK})) navigator.clipboard?.writeText(LINK); },
    tributos: async id => volta(id, await rede('../tributos.json')),
    fixa: () => true, fixado: () => true, versao: () => VER, procura: id => setTimeout(() => volta(id, '{}'), 0), atualiza: id => setTimeout(() => volta(id, '{}'), 0),
    pronto() {}, abriu() {}, som() {}, erro() {}};
}
const carrega = s => new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = () => no(Error(s)); document.body.append(e); });
(async () => {
  if (window.top !== window.self) return tela('<section><h1>Abra direto pelo link</h1><p>Por segurança, o app não abre dentro de outra página.</p></section>');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (ios && !dentro) return tela('<section class="guia"><img src="icone-180.png" width="84" height="84" alt=""><h1>Coloque o Contrilho no seu iPhone</h1><p>É grátis e não passa pela App Store.</p><ol><li><p><b>Toque em Compartilhar.</b> É o quadrado com a seta para cima. Se não aparecer, toque antes nos três pontos.</p></li><li><p><b>Toque em Adicionar à Tela de Início.</b> Role a lista para achar. Se aparecer "Abrir como App", deixe ligado.</p></li><li><p><b>Toque em Adicionar</b> e abra pelo ícone novo.</p></li></ol><p>Use sempre pelo ícone. É lá que seus dados ficam guardados.</p></section>');
  let dados = '';
  try {
    bd = await abre(); chave = await pega('chave');
    if (!chave) { if (await pega('dados')) dados = 'erro'; else { chave = await crypto.subtle.generateKey({name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']); await poe('chave', chave); } }
    if (dados !== 'erro') { try { dados = await destranca('dados'); } catch { dados = 'erro'; } try { const c = await destranca('chaves'); ch = c ? JSON.parse(c) : null; } catch { ch = null; } }
    navigator.storage?.persist?.().catch(() => {});
  } catch { return tela('<section><h1>Não consegui guardar dados aqui</h1><p>Saia da navegação privada, confira se há espaço livre e abra de novo.</p></section>'); }
  ponte(dados);
  try { for (const s of ['nativo.js', 'abertura.js', 'tributos.js', 'calc.js', 'banco.js', 'notas.js', 'app.js']) await carrega(s); } catch (e) { tela('<section><h1>O app não carregou inteiro</h1><p>Confira a internet e abra de novo. Seus dados continuam guardados.</p></section>'); }
})();
}
