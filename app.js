// Interface da Caneta Vermelha: fases de trabalho, registo do percurso, reflexão e relatório.
{
const $ = i => document.getElementById(i), T = $('texto'), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NOMES = { orto: 'Ortografia', acento: 'Acentuação', gram: 'Gramática', pont: 'Pontuação' };
const EXTRA = { var: 'Outra variedade', voc: 'Vocabulário', rep: 'Repetição' }, TODOS = { ...NOMES, ...EXTRA };
const NIVEIS = { 2: 'Até ao 6.º ano', 3: '7.º ao 9.º ano', sec: 'Ensino secundário' };
// Listas de verificação: [nome do tipo de texto, pontos a confirmar]. Podem ser editadas.
const GENEROS = {
  2: [['Narrativa', 'Apresentei as personagens, o tempo e o lugar.|Contei um problema e o modo como se resolveu.|Os acontecimentos estão por ordem.'], ['Texto de opinião', 'Disse logo no início qual é a minha opinião.|Dei pelo menos duas razões.|Terminei com uma conclusão.'], ['Descrição', 'Descrevi do geral para o pormenor.|Usei adjetivos precisos.|Falei do que se vê, se ouve e se sente.'], ['Carta ou e-mail', 'Comecei com uma saudação.|Adequei o tratamento ao destinatário.|Despedi-me e assinei.']],
  3: [['Narrativa', 'A ação tem um início, um desenvolvimento e um desfecho.|Há um momento de descrição ou de diálogo.|Mantive os tempos verbais coerentes.'], ['Texto de opinião', 'Apresentei claramente o meu ponto de vista.|Justifiquei-o com dois argumentos e exemplos.|Concluí sem repetir apenas o início.'], ['Comentário', 'Identifiquei o tema do texto.|Apoiei a interpretação em passagens do texto.|Expliquei o efeito de um recurso expressivo.'], ['Resumo', 'Guardei só as ideias essenciais.|Usei palavras minhas, sem copiar frases.|Não acrescentei opiniões.']],
  sec: [['Exposição sobre um tema', 'Delimitei o tema na introdução.|Fundamentei cada ideia com um exemplo ou uma citação.|Mantive um tom objetivo e um registo formal.'], ['Apreciação crítica', 'Descrevi sucintamente o objeto.|Apresentei um juízo de valor fundamentado.|Usei vocabulário adequado à área (cinema, pintura, livro).'], ['Texto de opinião', 'Defendi um ponto de vista com clareza.|Apresentei dois argumentos, cada um com um exemplo significativo.|Os conectores mostram a relação entre as ideias.'], ['Síntese', 'Respeitei a ordem e o peso das ideias do texto de partida.|Usei palavras minhas e um discurso objetivo.|Não acrescentei informação nem comentários.']]
};
const COMUM = ['Respondi a tudo o que o enunciado pede.', 'Cada parágrafo tem uma ideia principal.', 'Li o texto em voz baixa, frase a frase.'];
const EX = 'No sábado passado eu e a minha familia fomos à praia. O sol estava óptimo, mas a agua estava fria.\nO meu irmão, que têm seis anos, encontrou um carangueijo e quiz levá-lo para casa. A minha mãe disse que não podia-mos, porque os animais não são brinquedos.\nHá tarde, os meus primos chegou com uma bola e ficámos lá até ao pôr do sol. Na minha opinião foi o melhor dia das férias e a praia e muito bonita';

const hash = location.hash.slice(1).toLowerCase(), semSol = /sem-solucoes/.test(hash), soProcura = /so-procura/.test(hash);
const novo = () => ({ H: [], fase: 'escrever', sel: null, t0: '', ini: 0, seq: 0, chk: {}, ref: {}, dif: false, log: [], ent: null });
const anota = (a, e) => { if (S.ini) S.log.push([Date.now(), a, e ? e.txt.replace(/\s+/g, ' ').trim() : '']); }; // sequência do trabalho, com a hora
let S = novo(), antes = '', rel, foraDoTexto = true;

const riq = e => e.tipo === 'voc' || e.tipo === 'rep';
const cl = e => e.o.tipo === 'var' ? 'v' : riq(e) ? 's' : e.o.certo ? '' : 'd'; // classe visual
const vaos = e => [{ i: e.i, f: e.f }, ...(e.mais || [])];
const abertos = () => S.H.filter(e => e.st === 'aberto').sort((a, b) => a.i - b.i);
const erros = () => S.H.filter(e => e.certo), pl = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const nivel = () => $('nivel').value, genero = () => GENEROS[nivel()][+$('genero').value || 0];

// ---------- linguagem adequada ao nível
const SIMPLES = [['É uma palavra esdrúxula aparente: a sílaba tónica vem antes de', 'A sílaba mais forte (tónica) vem antes de'], ['quando formam hiato com a vogal anterior, ou seja, quando se leem em sílabas separadas', 'quando se leem numa sílaba separada da vogal anterior'], ['é tónico e forma hiato', 'é forte e fica numa sílaba à parte'], ['por razões de etimologia', 'por causa da história da palavra'], ['locução adverbial', 'expressão'], ['locução', 'expressão'], ['é redundante (pleonasmo)', 'está a mais'], [' é átona', ' é fraca'], ['vogais átonas', 'vogais fracas']];
const diz = s => { s = s.replace(' (próclise)', ''); if (nivel() !== 'sec') s = s.replace('Num texto de exame', 'Num texto escolar'); if (nivel() === '2') for (const [a, b] of SIMPLES) s = s.replace(a, b); return s; };

// ---------- guardar e recuperar (só neste separador)
const estado = () => ({ ...S, sel: null, v2: 1, t: T.value, a: $('min').value, b: $('max').value, nv: nivel(), g: $('genero').value, c: $('codigo').value });
const guarda = () => { entrega(); const e = estado(); try { sessionStorage.setItem('caneta', JSON.stringify(e)); } catch (x) {} try { self.claude?.hot?.snapshot?.(() => estado()); } catch (x) {} };
function repoe(s) {
  if (!s || typeof s.t !== 'string') return; T.value = s.t; $('min').value = s.a || ''; $('max').value = s.b || '';
  if (!s.v2) return; // formato antigo: aproveita só o texto
  if (NIVEIS[s.nv]) $('nivel').value = s.nv; generos(s.g); $('codigo').value = s.c || '';
  const n = novo(); for (const k in n) if (k in s) n[k] = s[k]; S = n;
}

// ---------- acompanhar cada erro enquanto o texto muda
function desloca(n) { // ajusta a posição de cada ocorrência depois de uma alteração no texto
  const m = Math.min(n.length, antes.length); let a = 0, z = 0;
  while (a < m && n[a] === antes[a]) a++; while (z < m - a && n[n.length - 1 - z] === antes[antes.length - 1 - z]) z++;
  const dl = n.length - antes.length, fv = antes.length - z;
  const mv = (x, cola) => cola ? { i: x.i <= a ? x.i : x.i >= fv ? x.i + dl : a, f: x.f >= fv ? x.f + dl : x.f <= a ? x.f : fv + dl } : { i: x.i >= fv ? x.i + dl : Math.min(x.i, a), f: x.f <= a ? x.f : x.f >= fv ? x.f + dl : a };
  const toca = x => x.i <= fv && x.f >= a; // a alteração encosta à ocorrência
  for (const e of S.H) { const c = e.st !== 'ok' && !riq(e) && toca(e) && e.f - e.i < 3 * e.txt.length + 40, p = mv(e, c); e.i = p.i; e.f = Math.max(p.i, p.f); if (e.mais) e.mais = e.mais.map(x => mv(x)).filter(x => x.f > x.i); }
  antes = n;
}
const limpa = s => s.toLowerCase().replace(/\s+/g, ' ').trim(), cerca = s => ' ' + limpa(s).replace(/([.,;:!?»«"()])/g, ' $1 ').replace(/\s+/g, ' ').trim() + ' ';
function desfecho(e) { // a ocorrência desapareceu: foi corrigida, reescrita ou apagada?
  let i = e.i, f = e.f; const t = T.value, L = /[A-Za-zÀ-ÖØ-öø-ÿ\-]/; while (i > 0 && L.test(t[i]) && L.test(t[i - 1])) i--; while (f < t.length && f > i && L.test(t[f - 1]) && L.test(t[f])) f++;
  const c = t.slice(i, f), sol = e.o.sol.map(limpa);
  if (!limpa(c)) return !sol.some(Boolean) ? (e.tipo === 'pont' || /oralidade|preferir/.test(e.titulo) ? 'ok' : 'apagado') : 'apagado';
  return !sol.some(Boolean) || sol.some(s => s && cerca(c).includes(cerca(s))) ? 'ok' : 'mudado';
}
function analisar(tudo) {
  const t = T.value, l = Banco.rever(t, nivel()), usados = new Set(), livres = [];
  const c0 = T.selectionStart, aEscrever = e => !foraDoTexto && document.activeElement === T && c0 >= e.i && c0 <= e.f;
  const casa = (e, o) => { usados.add(e); Object.assign(e, { i: o.i, f: o.f, mais: o.mais, vezes: o.vezes }); const mudou = e.o.txt !== o.txt; e.o = { tipo: o.tipo, titulo: o.titulo, explica: o.explica, pista: o.pista, sol: o.sol, certo: o.certo, txt: o.txt }; if (e.st !== 'ign') e.st = 'aberto'; if (!riq(e) && !aEscrever(e) && e.visto !== o.txt) { if (mudou || e.visto !== e.o.txt) { e.tent++; if (tudo !== 'nova' && e.visto !== undefined && e.lg !== undefined) anota('tentativa falhada (escreveu «' + o.txt.trim() + '»)', e); } e.visto = o.txt; e.n0 = e.n; } };
  const sobre = (e, o) => o.i < e.f && o.f > e.i || o.i === e.i;
  for (const o of l) { // 1.º: a mesma ocorrência
    const e = S.H.find(e => !usados.has(e) && (o.id ? e.id === o.id : !e.id && e.o.titulo === o.titulo && sobre(e, o) && (e.st !== 'ign' || e.o.txt === o.txt)));
    if (e) casa(e, o); else livres.push(o);
  }
  for (const o of livres) { // 2.º: tentativa que deu origem a outro erro; 3.º: ocorrência nova
    const e = !o.id && S.H.find(e => !usados.has(e) && !e.id && e.st !== 'ign' && e.st !== 'ok' && sobre(e, o));
    if (e) { casa(e, o); continue; }
    if (S.H.some(e => e.st === 'ign' && e.o.titulo === o.titulo && e.o.txt === o.txt)) continue;
    if (tudo) { const n = { k: ++S.seq, id: o.id, tipo: o.tipo, titulo: o.titulo, txt: o.txt, certo: o.certo, st: 'aberto', n: 0, tent: 0, visto: o.txt }; S.H.push(n); n.o = o; casa(n, o); n.tent = 0; n.lg = ''; }
  }
  for (const e of S.H) if (!usados.has(e) && e.st !== 'ign' && e.st !== 'ok') { e.st = riq(e) ? 'ok' : desfecho(e); e.fim = S.fase; }
  for (const e of S.H) { const s = e.st === 'aberto' || e.st === 'ign' ? '' : e.st; if (s !== (e.lg || '') && (s === 'ok' || !aEscrever(e))) { anota(s ? (riq(e) || !e.certo ? 'alterado' : resultado(e)) : 'voltou a aparecer', e); e.lg = s; } }
  if (S.sel && !abertos().some(e => e.k === S.sel)) S.sel = null;
  desenha(); guarda();
}
// grau de ajuda usado em cada erro já resolvido
const ajuda = e => e.st === 'aberto' ? 5 : e.st !== 'ok' ? 4 : e.n === 2 ? 3 : e.n === 1 ? 2 : e.fim === 'procurar' ? 0 : 1;
const AJUDA = ['corrigido só com o número de erros', 'corrigido com o erro sublinhado', 'corrigido com pista', 'corrigido depois de ver a solução', '', 'por corrigir'];
const resultado = e => e.st === 'ign' ? 'ignorado pelo aluno' : e.st === 'mudado' ? 'frase mudada' : e.st === 'apagado' ? 'texto apagado' : AJUDA[ajuda(e)];

// ---------- folha
function marcas() {
  const t = T.value; let h = '', p = 0;
  const l = S.fase !== 'corrigir' ? [] : abertos().flatMap(e => vaos(e).map(x => ({ ...x, e, z: 'vs'.includes(cl(e) || '-') ? 1 : 0 }))).sort((a, b) => a.i - b.i || a.z - b.z);
  for (const x of l) { if (x.i < p || x.f <= x.i || (x.z && l.some(y => !y.z && y.i < x.f && y.f > x.i))) continue; h += esc(t.slice(p, x.i)) + '<mark class="' + cl(x.e) + (x.e.k === S.sel ? ' a' : '') + '">' + esc(t.slice(x.i, x.f)) + '</mark>'; p = x.f; }
  $('marcas').innerHTML = h + esc(t.slice(p)) + '\n';
  T.style.height = 'auto'; T.style.height = T.scrollHeight + 'px';
}

// ---------- painel
const mostra = e => e.o.txt.replace(/\s+/g, ' ').trim() || 'espaço';
function cartao(e) {
  const o = e.o, on = e.k === S.sel, ha = o.sol.some(s => s.trim()), enr = cl(e) === 's';
  let c = '';
  if (on) {
    c = '<div class="c">' + (e.tent && o.txt !== e.txt ? '<p class="aviso">Mudaste, mas ainda não está certo. Lê a regra e tenta outra vez.</p>' : '') + '<h3>' + esc(o.titulo) + '</h3><p>' + esc(diz(o.explica)) + '</p>';
    if (e.n > 0 && o.pista) c += '<p class="dica"><b>' + (enr ? 'Ideias' : 'Pista') + '.</b> ' + esc(diz(o.pista)) + '</p>';
    if (e.n > 1 && ha && !semSol) c += '<p class="dica"><b>Solução.</b> ' + o.sol.filter(s => s.trim()).map(s => '«' + esc(s.trim()) + '»').join(' ou ') + '. Escreve-a tu na folha.</p>';
    c += '<div class="b">' + (o.pista && e.n < 1 ? '<button data-a="1">' + (enr ? 'Dá-me ideias' : 'Dá-me uma pista') + '</button>' : ha && !semSol && e.n < 2 ? '<button data-a="2">Mostrar a solução</button>' : '') + '<button data-a="i">' + (EXTRA[e.tipo] ? 'Manter como está' : 'Ignorar') + '</button></div></div>';
  }
  return '<div class="it ' + cl(e) + (on ? ' on' : '') + '" data-k="' + e.k + '"><button aria-expanded="' + on + '"><span class="x">' + esc(mostra(e)) + '</span><small>' + TODOS[o.tipo] + (e.vezes > 1 ? ' (' + e.vezes + ' vezes)' : '') + '</small></button>' + c + '</div>';
}
function painelProcura(e) {
  const t = T.value, ps = []; let p = 0;
  for (const x of t.split('\n')) { if (x.trim()) ps.push([p, p + x.length]); p += x.length + 1; }
  const linhas = ps.map(([a, b], n) => { const q = e.filter(x => x.i >= a && x.i <= b), por = Object.keys(NOMES).map(k => [NOMES[k].toLowerCase(), q.filter(x => x.o.tipo === k).length]).filter(x => x[1]); return '<li class="' + (q.length ? '' : 'ok') + '"><b>' + q.length + '</b><span>' + (n + 1) + '.º parágrafo<small>' + (q.length ? por.map(x => x[0] + ': ' + x[1]).join(', ') : 'nada por corrigir') + '</small></span></li>'; }).join('');
  $('procura').innerHTML = '<ul>' + linhas + '</ul>' + (soProcura ? '' : '<button class="p" id="mostrar">' + (e.length ? 'Já procurei. Mostrar os erros' : 'Continuar') + '</button>');
}
function desenha() {
  marcas();
  const l = abertos(), pr = S.fase === 'procurar', co = S.fase === 'corrigir', v = co ? l : [];
  const e = l.filter(o => !riq(o) && o.o.certo), x = l.filter(o => EXTRA[o.tipo]), d = l.length - e.length - x.length;
  $('intro').hidden = S.fase !== 'escrever'; $('procura').hidden = !pr; $('leg').hidden = !v.length;
  $('rever').textContent = co || pr ? 'Rever de novo' : 'Rever o texto';
  $('tit').textContent = pr ? (e.length ? 'Procura tu primeiro' : 'Nenhum erro por corrigir') : !co ? 'Como funciona' : !l.length ? 'Nada por assinalar' : e.length ? pl(e.length, 'erro por corrigir', 'erros por corrigir') : d ? pl(d, 'ponto a confirmar', 'pontos a confirmar') : 'Agora enriquece o texto';
  $('resumo').textContent = pr ? (e.length ? 'A caneta encontrou ' + pl(e.length, 'erro', 'erros') + '. Relê o texto devagar e corrige na folha os que descobrires. Os números descem quando acertares.' : 'Relê o texto uma última vez: a caneta não apanha tudo.') : !co ? '' : !l.length ? 'Relê o texto uma última vez: a caneta não apanha tudo.' : (e.length && d ? 'E ' + pl(d, 'ponto a confirmar', 'pontos a confirmar') + '. ' : '') + (e.length || d ? 'Escolhe um e corrige na folha.' + (x.length ? ' Depois, vê ' + pl(x.length, 'sugestão', 'sugestões') + ' para melhorar o texto.' : '') : pl(x.length, 'sugestão', 'sugestões') + '. Muda só o que fizer sentido.');
  if (pr) painelProcura(e);
  const gr = [['Corrigir', v.filter(o => !EXTRA[o.tipo])], ['Outra variedade do português', v.filter(o => o.tipo === 'var')], ['Enriquecer o texto', v.filter(riq)]].filter(g => g[1].length);
  $('lista').innerHTML = gr.map(g => (gr.length > 1 || EXTRA[g[1][0].tipo] ? '<h3 class="grupo">' + g[0] + '</h3>' : '') + g[1].map(cartao).join('')).join('');
  registo(); reflexao(); contar(); entrega(); if (S.dif) diferencas();
}

// ---------- percurso
function registo() {
  const v = erros().filter(e => e.st !== 'ign'), ex = S.H.filter(e => EXTRA[e.tipo]), ver = S.fase === 'corrigir';
  $('registo').hidden = !ver || !v.length && !ex.length; if ($('registo').hidden) return;
  const ok = v.filter(e => e.st === 'ok'), so = ok.filter(e => e.n === 0);
  $('sintese').textContent = !v.length ? '' : !ok.length ? 'À medida que corrigires, vês aqui de quanta ajuda precisaste.' : 'Corrigiste ' + ok.length + ' de ' + pl(v.length, 'erro', 'erros') + ', ' + so.length + ' sem pista nem solução.';
  const mx = Math.max(1, ...Object.keys(NOMES).map(t => v.filter(e => e.tipo === t).length));
  $('barras').innerHTML = Object.entries(NOMES).map(([t, n]) => { const x = v.filter(e => e.tipo === t); return '<div class="linha"><span>' + n + '</span><div class="trilho">' + [0, 1, 2, 3, 4, 5].map(a => { const q = x.filter(e => ajuda(e) === a).length; return q ? '<s class="a' + a + '" style="width:' + q / mx * 100 + '%" title="' + q + '"></s>' : ''; }).join('') + '</div><b>' + x.filter(e => e.st === 'ok').length + ' de ' + x.length + '</b></div>'; }).join('');
  $('escolhas').innerHTML = ex.length ? '<h3 style="margin-top:20px">As minhas escolhas</h3>' + Object.entries(EXTRA).map(([t, n]) => { const x = ex.filter(e => e.tipo === t), c = s => x.filter(e => e.st === s).length, a = x.length - c('ign') - c('aberto'); return x.length ? '<p>' + n + ': ' + pl(a, 'alterada', 'alteradas') + ', ' + pl(c('ign'), 'mantida', 'mantidas') + ', ' + c('aberto') + ' por decidir</p>' : ''; }).join('') : '';
}
const topo = () => { const m = new Map(); for (const e of erros()) if (e.st !== 'ign') { if (!m.has(e.titulo)) m.set(e.titulo, []); m.get(e.titulo).push(e); } return [...m].sort((a, b) => b[1].length - a[1].length || b[1].reduce((s, e) => s + e.n + e.tent, 0) - a[1].reduce((s, e) => s + e.n + e.tent, 0)).slice(0, 2); };
let chaveRef = '';
function reflexao() {
  const l = topo(); $('reflexao').hidden = S.fase !== 'corrigir' || !l.length; if ($('reflexao').hidden) { chaveRef = ''; return; }
  const k = l.map(([t, e]) => t + e.length).join('|'); if (k === chaveRef || $('regras').contains(document.activeElement)) return; chaveRef = k;
  $('regras').innerHTML = l.map(([t, e], n) => { const r = S.ref[t] || {}; return '<div data-t="' + esc(t) + '"><h3>' + esc(t) + '</h3><p>' + pl(e.length, 'vez', 'vezes') + ' neste texto: ' + e.slice(0, 4).map(x => '«' + esc(x.txt.trim() || 'espaço') + '»').join(', ') + '</p><label>A regra, por palavras minhas<textarea id="regra' + n + '" data-c="regra" lang="pt-PT" spellcheck="false">' + esc(r.regra || '') + '</textarea></label><label>Uma frase minha que aplica a regra<textarea id="frase' + n + '" data-c="frase" lang="pt-PT" spellcheck="false">' + esc(r.frase || '') + '</textarea></label><p class="ver" aria-live="polite"></p></div>'; }).join('');
}
function diferencas() { // compara palavra a palavra a primeira e a última versão
  const a = S.t0.split(/(\s+)/).filter(Boolean), b = T.value.split(/(\s+)/).filter(Boolean); let i = 0, z = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++; while (z < a.length - i && z < b.length - i && a[a.length - 1 - z] === b[b.length - 1 - z]) z++;
  const x = a.slice(i, a.length - z), y = b.slice(i, b.length - z), n = y.length + 1; let h = esc(a.slice(0, i).join(''));
  if (x.length * y.length > 6e6) h += '<del>' + esc(x.join('')) + '</del><ins>' + esc(y.join('')) + '</ins>';
  else {
    const M = new Uint16Array((x.length + 1) * n); for (let p = x.length - 1; p >= 0; p--) for (let q = y.length - 1; q >= 0; q--) M[p * n + q] = x[p] === y[q] ? M[(p + 1) * n + q + 1] + 1 : Math.max(M[(p + 1) * n + q], M[p * n + q + 1]);
    let p = 0, q = 0, D = '', I = ''; const fecha = () => { const sp = D && I && /\S$/.test(D) ? ' ' : ''; h += (D.trim() ? '<del>' + esc(D) + '</del>' + sp : '') + (I.trim() ? '<ins>' + esc(I) + '</ins>' : esc(I)); D = I = ''; };
    while (p < x.length || q < y.length) if (p < x.length && q < y.length && x[p] === y[q]) { fecha(); h += esc(x[p]); p++; q++; } else if (q >= y.length || p < x.length && M[(p + 1) * n + q] >= M[p * n + q + 1]) D += x[p++]; else I += y[q++];
    fecha();
  }
  $('dif').innerHTML = S.t0 === T.value ? 'Ainda não mudaste nada desde a primeira versão.' : h + esc(a.slice(a.length - z).join(''));
}
function contar() {
  const n = Motor.conta(T.value), a = +$('min').value || 0, b = +$('max').value || 0;
  $('palavras').innerHTML = '<b>' + n + '</b> ' + (n === 1 ? 'palavra' : 'palavras') + (a && n < a ? ', faltam ' + (a - n) : b && n > b ? ', ' + (n - b) + ' a mais' : a || b ? ', dentro do limite' : '');
}

// ---------- preparação: nível, tipo de texto e lista de verificação
function generos(g) { $('genero').innerHTML = GENEROS[nivel()].map((x, i) => '<option value="' + i + '">' + esc(x[0]) + '</option>').join(''); if (GENEROS[nivel()][g]) $('genero').value = g; verifica(); }
const pontos = () => [COMUM[0], ...genero()[1].split('|'), ...COMUM.slice(1)];
function verifica() { $('lista2').innerHTML = pontos().map((p, i) => '<label><input type="checkbox" id="c' + i + '" data-p="' + esc(p) + '"' + (S.chk[p] ? ' checked' : '') + '>' + esc(p) + '</label>').join(''); }
$('lista2').onchange = e => { S.chk[e.target.dataset.p] = e.target.checked; guarda(); };
$('nivel').onchange = () => { generos(); S.fase === 'escrever' ? guarda() : analisar(true); };
$('genero').onchange = () => { verifica(); guarda(); }; $('codigo').oninput = guarda;

// ---------- ações
function escolhe(k, foco) {
  S.sel = k; desenha(); const e = S.H.find(z => z.k === k); if (!e) return;
  const el = [...$('lista').children].find(z => z.dataset && +z.dataset.k === k), as = document.querySelector('aside');
  if (foco) { T.focus({ preventScroll: true }); T.setSelectionRange(e.i, e.f); }
  if (!el) return; if (getComputedStyle(as).position === 'sticky') as.scrollTop = el.offsetTop - as.offsetTop - 90; else if (!foco) el.scrollIntoView({ block: 'nearest' });
}
function comeca() { S.t0 = T.value; S.ini = Date.now(); S.log = []; anota('começou a revisão'); }
function corrigir() { if (S.fase === 'procurar') anota('viu os erros sublinhados'); S.fase = 'corrigir'; analisar(true); const l = abertos(); if (!S.sel && l.length) escolhe((l.find(o => !EXTRA[o.tipo]) || l[0]).k, false); }
$('rever').onclick = () => {
  if (!T.value.trim()) { T.focus(); $('resumo').textContent = 'Escreve primeiro o teu texto na folha.'; return; }
  foraDoTexto = true; if (S.fase === 'corrigir') { corrigir(); return; }
  if (S.fase === 'escrever') { comeca(); S.fase = 'procurar'; }
  analisar(true); if (matchMedia('(max-width:820px)').matches) $('tit').scrollIntoView({ block: 'start' });
};
$('procura').onclick = e => { if (e.target.id === 'mostrar') { foraDoTexto = true; corrigir(); } };
$('exemplo').onclick = () => { if (T.value.trim() && T.value !== EX) { $('resumo').textContent = 'Apaga ou copia primeiro o teu texto. O exemplo ia substituí-lo.'; return; } S = novo(); T.value = antes = EX; comeca(); S.fase = 'procurar'; analisar(true); };
$('letra').onclick = e => { const g = $('folha').classList.toggle('g'); e.target.setAttribute('aria-pressed', g); e.target.textContent = g ? 'Letra normal' : 'Letra maior'; marcas(); };
$('apagar').onclick = () => { $('confirma').hidden = !$('confirma').hidden; $('pergunta').textContent = (porEntregar() && S.ini ? 'Ainda não entregaste as últimas alterações. ' : '') + 'Apagar o texto, o registo e a reflexão?'; };
$('nao').onclick = () => { $('confirma').hidden = true; };
$('sim').onclick = () => { $('confirma').hidden = true; T.value = antes = ''; S = novo(); $('dif').hidden = true; $('verDif').setAttribute('aria-expanded', false); verifica(); desenha(); guarda(); T.focus(); };
$('min').oninput = $('max').oninput = () => { contar(); guarda(); };
T.oninput = () => { foraDoTexto = false; desloca(T.value); marcas(); contar(); clearTimeout(rel); rel = setTimeout(() => S.fase === 'escrever' ? guarda() : analisar(false), 700); };
T.onblur = () => { if (S.fase === 'escrever' || foraDoTexto) return; foraDoTexto = true; clearTimeout(rel); rel = setTimeout(() => analisar(false), 250); };
T.onclick = () => { if (S.fase !== 'corrigir' || T.selectionStart !== T.selectionEnd) return; const c = T.selectionStart, na = z => vaos(z).some(x => c >= x.i && c <= x.f), l = abertos(), o = l.find(z => !EXTRA[z.tipo] && na(z)) || l.find(na); if (o && o.k !== S.sel) escolhe(o.k, false); };
$('lista').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return; const k = +b.closest('.it').dataset.k, e = S.H.find(z => z.k === k), a = b.dataset.a; if (!e) return;
  if (!a) { if (k === S.sel) { S.sel = null; desenha(); } else escolhe(k, true); return; }
  if (a === 'i') { e.st = 'ign'; anota(EXTRA[e.tipo] ? 'mantido como estava' : 'ignorado', e); S.sel = null; analisar(false); return; }
  e.n = +a; anota(e.n === 2 ? 'pediu a solução' : riq(e) ? 'pediu ideias' : 'pediu uma pista', e); desenha(); guarda(); const n = $('lista').querySelector('.on .b button'); if (n) n.focus({ preventScroll: true });
};
$('regras').oninput = ev => {
  const d = ev.target.closest('[data-t]'), r = S.ref[d.dataset.t] = S.ref[d.dataset.t] || {}; r[ev.target.dataset.c] = ev.target.value; guarda();
  if (ev.target.dataset.c === 'frase') { clearTimeout(reflexao.r); reflexao.r = setTimeout(() => { const v = ev.target.value, n = Motor.conta(v) > 2 ? Banco.rever(v, nivel()).filter(o => o.certo).length : -1; d.querySelector('.ver').textContent = n < 0 ? '' : n ? 'A caneta encontrou ' + pl(n, 'erro', 'erros') + ' nesta frase. Relê-a.' : 'A caneta não encontrou erros nesta frase. Confirma se aplica mesmo a regra.'; }, 900); }
};
$('verDif').onclick = e => { S.dif = !S.dif; $('dif').hidden = !S.dif; e.currentTarget.setAttribute('aria-expanded', S.dif); if (S.dif) diferencas(); guarda(); };

// ---------- ouvir o texto: só com vozes instaladas no aparelho, para o texto nunca sair daqui
{
  const ss = self.speechSynthesis, voz = () => { const v = ss.getVoices().filter(v => v.localService && /^pt/i.test(v.lang)); return v.find(v => /pt[-_]PT/i.test(v.lang)) || v[0]; };
  const B = $('ouvir'), para = () => { B.textContent = 'Ouvir'; };
  if (ss) {
    const ve = () => { B.hidden = !voz(); }; ve(); ss.addEventListener?.('voiceschanged', ve);
    B.onclick = () => { if (ss.speaking) { ss.cancel(); para(); return; } const a = T.selectionStart, b = T.selectionEnd, t = (b > a ? T.value.slice(a, b) : T.value).trim(); if (!t) return; const fr = t.match(/[^.!?\n]+[.!?\n]*/g) || [t]; fr.forEach((f, i) => { const u = new SpeechSynthesisUtterance(f); u.voice = voz(); u.lang = u.voice.lang; u.rate = .9; if (i === fr.length - 1) u.onend = para; u.onerror = para; ss.speak(u); }); B.textContent = 'Parar'; };
  }
}

// ---------- relatório e linha de dados
const copia = async (b, t) => { const o = b.dataset.o || (b.dataset.o = b.textContent); let m = 'Copiado'; try { await navigator.clipboard.writeText(t); } catch (e) { const x = document.createElement('textarea'); x.value = t; document.body.append(x); x.select(); if (!document.execCommand('copy')) m = 'Não foi possível copiar'; x.remove(); } b.textContent = m; setTimeout(() => b.textContent = o, 1800); return m === 'Copiado'; };
const num = x => x.toFixed(1).replace('.', ',');
function dados() {
  const E = erros(), v = E.filter(e => e.st !== 'ign'), p0 = Motor.conta(S.t0), p1 = Motor.conta(T.value), q = f => v.filter(f).length;
  return [['Código', $('codigo').value.trim() || 'sem código'], ['Data', new Date().toLocaleDateString('pt-PT')], ['Nível', NIVEIS[nivel()]], ['Tipo de texto', genero()[0]], ['Ajuda disponível', soProcura ? 'só procura' : semSol ? 'sem soluções' : 'completa'], ['Palavras (início)', p0], ['Palavras (fim)', p1],
    ['Erros detetados', v.length], ['Erros por 100 palavras', num(p0 ? v.length / p0 * 100 : 0)], ...Object.entries(NOMES).map(([t, n]) => [n, q(e => e.tipo === t)]),
    ['Só com o número de erros', q(e => ajuda(e) === 0)], ['Com o erro sublinhado', q(e => ajuda(e) === 1)], ['Com pista', q(e => ajuda(e) === 2)], ['Com solução', q(e => ajuda(e) === 3)], ['Frase mudada', q(e => e.st === 'mudado')], ['Texto apagado', q(e => e.st === 'apagado')], ['Por corrigir', q(e => e.st === 'aberto')], ['Ignorados', E.length - v.length], ['Tentativas falhadas', v.reduce((s, e) => s + e.tent, 0)], ['Minutos de revisão', S.ini ? Math.max(1, Math.round((Date.now() - S.ini) / 6e4)) : 0]];
}
const campo = s => String(s).replace(/[\t\n\r]+/g, ' ').replace(/^([=+\-@])/, "'$1");
$('copiaC').onclick = e => copia(e.currentTarget, dados().map(x => x[0]).join('\t'));
$('copiaL').onclick = e => copia(e.currentTarget, dados().map(x => campo(x[1])).join('\t'));
// oculta = true: enquanto o aluno procura, não revela os erros que ele ainda não descobriu
function relatorio(oculta) {
  const POR = '- ainda por descobrir', oc = h => oculta && h.st === 'aberto';
  const L = ['Caneta Vermelha: relatório do percurso', '', ...dados().slice(0, 9).map(x => x[0] + ': ' + x[1])];
  const linha = h => oc(h) ? POR : '- «' + h.txt.replace(/\s+/g, ' ').trim() + '»: ' + h.titulo + ' (' + resultado(h) + (h.tent ? ', ' + pl(h.tent, 'tentativa falhada', 'tentativas falhadas') : '') + ')';
  for (const [t, n] of Object.entries(NOMES)) { const x = erros().filter(h => h.tipo === t); if (x.length) L.push('', n + ': ' + x.length, ...x.map(linha)); }
  const d = S.H.filter(h => !h.certo && !EXTRA[h.tipo]); if (d.length) L.push('', 'Pontos a confirmar: ' + d.length, ...d.map(h => oc(h) ? POR : '- «' + h.txt.trim() + '»: ' + h.titulo + ' (' + (h.st === 'ign' ? 'mantido pelo aluno' : h.st === 'aberto' ? 'por decidir' : 'alterado') + ')'));
  for (const [t, n] of Object.entries(EXTRA)) { const x = S.H.filter(h => h.tipo === t); if (x.length) L.push('', n + ': ' + x.length, ...x.map(h => oc(h) ? POR : '- «' + h.txt.trim() + '»' + (h.vezes > 1 ? ', ' + h.vezes + ' vezes' : '') + ' (' + (h.st === 'ign' ? 'mantida pelo aluno' : h.st === 'aberto' ? 'por decidir' : h.n ? 'alterada com ajuda' : 'alterada sem ajuda') + ')')); }
  const r = topo().map(([t]) => [t, S.ref[t]]).filter(x => x[1] && (x[1].regra || x[1].frase)); if (r.length) L.push('', 'O que aprendi', ...r.flatMap(([t, x]) => ['- ' + t, '  Regra: ' + (x.regra || 'por preencher'), '  Exemplo: ' + (x.frase || 'por preencher')]));
  L.push('', 'Lista de verificação', ...pontos().map(p => (S.chk[p] ? '[x] ' : '[ ] ') + p));
  return L.join('\n');
}
$('copiaR').onclick = e => copia(e.currentTarget, relatorio());

// ---------- entrega: ver, copiar, guardar e avisar
const hora = t => new Date(t).toLocaleTimeString('pt-PT');
const pacote = (fim, oculta) => [relatorio(oculta), '', 'Sequência do trabalho', ...S.log.filter(x => !oculta || !/^(tentativa|voltou)/.test(x[1])).map(([t, a, x]) => hora(t) + ' ' + a + (x ? ': «' + x + '»' : '')), ...(fim ? [hora(Date.now()) + ' ' + fim] : []), '', '=== PRIMEIRA VERSÃO ===', S.t0, '', '=== ÚLTIMA VERSÃO ===', T.value].join('\n');
const chave = () => S.log.length + $('codigo').value + relatorio() + T.value;
// há trabalho que se perde ao fechar? O exemplo da app não conta.
function porEntregar() { return S.ini ? S.t0 !== EX && (!S.ent || S.ent.k !== chave()) : !!T.value.trim(); }
function entrega() {
  $('entrega').hidden = S.fase === 'escrever'; if ($('entrega').hidden) return;
  const oc = S.fase === 'procurar', p = pacote('', oc); if ($('previa').textContent !== p) $('previa').textContent = p;
  $('oculto').hidden = !oc || !abertos().length;
  const e = S.ent, m = !e ? 'Ainda não copiaste nem guardaste este trabalho.' : e.k !== chave() ? 'Mudaste o trabalho depois das ' + hora(e.h) + '. Copia-o outra vez.' : e.m + ' às ' + hora(e.h) + (/^F/.test(e.m) ? '. Falta entregar: copia tudo e cola no formulário.' : '. Agora cola no formulário e envia antes de fechares.');
  if ($('estado').textContent !== m) $('estado').textContent = m; $('estado').classList.toggle('ok', !!e && e.k === chave());
}
const fecha = () => { clearTimeout(rel); foraDoTexto = true; analisar(false); }; // conclui a análise que ainda estiver a meio
const entregue = (m, k) => { S.ent = { h: Date.now(), m, k }; guarda(); };
$('copiaTudo').onclick = async e => { const b = e.currentTarget; fecha(); const k = chave(); if (await copia(b, pacote('copiou o trabalho'))) entregue('Trabalho copiado', k); };
// No Claude, guardar ficheiros depende de uma autorização da página; fora dele, usa-se o descarregamento normal.
let desc = null; const noClaude = !!(self.claude && self.claude.use);
if (noClaude) { $('ficheiro').hidden = true; self.claude.use('downloads').then(d => { desc = d; $('ficheiro').hidden = !d; }).catch(() => {}); }
$('ficheiro').onclick = async () => {
  fecha(); const k = chave(), d = new Date(), z = n => String(n).padStart(2, '0'), t = '\ufeff' + pacote('guardou o ficheiro').replace(/\r?\n/g, '\r\n');
  const cod = $('codigo').value.trim().normalize('NFD').replace(/[^\w -]/g, '').replace(/ +/g, '-') || 'sem-codigo', nome = 'caneta-vermelha-' + cod + '-' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + '.txt';
  try {
    if (noClaude) await desc.save({ filename: nome, data: t });
    else { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([t], { type: 'text/plain;charset=utf-8' })); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1e4); }
    entregue('Ficheiro guardado', k);
  } catch (x) { $('estado').textContent = 'O ficheiro não foi guardado. Usa o botão de copiar.'; }
};
addEventListener('pagehide', guarda); // não perde o que foi escrito no último instante
if (self.top === self) addEventListener('beforeunload', e => { if (porEntregar()) { e.preventDefault(); e.returnValue = ''; } });

// ---------- arranque
function arranca(h) {
  const n = /2ciclo/.test(hash) ? '2' : /3ciclo/.test(hash) ? '3' : /secundario/.test(hash) ? 'sec' : ''; if (n) $('nivel').value = n; generos();
  let s = h && h.v2 ? h : null; if (!s) try { s = JSON.parse(sessionStorage.getItem('caneta') || 'null'); } catch (e) {}
  repoe(s); if (soProcura && S.fase === 'corrigir') S.fase = 'procurar'; $('dif').hidden = !S.dif; $('verDif').setAttribute('aria-expanded', S.dif); verifica();
  antes = T.value; if (S.fase === 'escrever') desenha(); else analisar(false);
}
const hot = self.claude && self.claude.hot; if (hot && hot.ready) hot.ready(arranca); else arranca(hot && hot.data);
const ro = new ResizeObserver(() => marcas()); ro.observe($('folha').parentElement);
if (document.fonts) document.fonts.ready.then(marcas);
}
