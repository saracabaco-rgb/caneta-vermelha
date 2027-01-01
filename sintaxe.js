// Regras de sintaxe da Caneta Vermelha: concordância, modo verbal, regência, pronomes e palavras que se confundem.
// Devolve ocorrências com o mesmo formato do motor. certo: true = erro; false = a confirmar pelo aluno.
var Sintaxe = (function () {
  const { tokens, frases, analisa, exata, DET, PES, TEMPO, NUMP, flexiona } = Motor._;
  const bx = s => s.toLowerCase(), fin = a => a.c === 'v' && a.p && !/^(inf|ger|ppa)$/.test(a.t);
  const maius = (o, s) => /^[A-ZÀ-Ý]/.test(o) ? s[0].toUpperCase() + s.slice(1) : s;
  const conc = (a, p, n) => a.p.split('_').includes(p) && a.n === n;
  const forma = (lem, t, p, n) => flexiona([{ lem, t }], p, n);
  const ehNome = a => /^(nc|a_nc|np)$/.test(a.c);

  // PALAVRAS QUE SE CONFUNDEM: [expressão, palavra a mudar (grupo 1), solução, é erro certo?, explicação, pista]. Pode ser editada.
  const CONFUSAS = [
    [/(?:^|[^a-zà-ÿ])(afim) de(?![a-zà-ÿ])/gi, 'a fim', 1, '«A fim de» significa «para» e escreve-se em duas palavras. «Afim» quer dizer «semelhante».', 'Troca por «com o objetivo de».'],
    [/(?:^|[^a-zà-ÿ])(?:uma|a|da|na|de) (viajem)(?![a-zà-ÿ])/gi, 'viagem', 1, 'O nome «viagem» escreve-se com «g». «Viajem», com «j», é uma forma do verbo «viajar».', 'É um nome ou um verbo?'],
    [/(?:^|[^a-zà-ÿ])que (?:eles|elas|vocês) (viagem)(?![a-zà-ÿ])/gi, 'viajem', 1, 'A forma do verbo «viajar» escreve-se com «j». «Viagem», com «g», é o nome.', 'É um nome ou um verbo?'],
    [/(?:^|[^a-zà-ÿ])(?:a|uma|da|na|grande) (perca)(?= d[aeo])/gi, 'perda', 1, 'O nome é «perda». «Perca» é uma forma do verbo «perder» (que eu perca).', 'Muda uma letra.'],
    [/(?:^|[^a-zà-ÿ])(derivado) (?:ao?s?|às?)(?![a-zà-ÿ])/gi, 'devido', 0, 'Para indicar a causa, usa-se «devido a». «Derivado» quer dizer «que vem de» e constrói-se com «de».', 'Troca por «por causa de».'],
    [/(?:^|[.!?\n]\s*|ontem,? |também |não |já )(ouve) (?=um|uma|muit|vári|algu|pouc|dois|duas|três|quatro|acidente|uma)/gi, 'houve', 0, '«Houve» é do verbo «haver» (= aconteceu, existiu) e leva «h». «Ouve» é do verbo «ouvir».', 'Troca por «aconteceu» ou «existiu».'],
    [/(?:^|[^a-zà-ÿ])(?:dou|dar|deu|dei|dá|um|bom|teu|meu|seu|o) (concelho)(?= (?:à|ao|a ti|para ti|amigo|de amigo|que te|é que|:))/gi, 'conselho', 0, '«Conselho» é uma opinião que se dá a alguém. «Concelho» é um município.', 'Trata-se de uma recomendação ou de um território?'],
    [/(?:^|[^a-zà-ÿ])(comprimento)s? (?=ao? todos|aos? (?:amigos?|professora?|colegas?))/gi, 'cumprimento', 0, '«Cumprimento» é uma saudação. «Comprimento» é uma medida.', 'É uma saudação ou uma medida?'],
    [/(?:^|[^a-zà-ÿ])(concerto) (?:do|da|dos|das) (?:carro|telhado|bicicleta|computador|telemóvel|máquina|relógio|mota|porta|janela|sapatos)/gi, 'conserto', 1, '«Conserto» é uma reparação. «Concerto» é um espetáculo de música.', 'Troca por «reparação».'],
    [/(?:^|[^a-zà-ÿ])(conserto) (?:de|da|do) (?:música|banda|piano|rock|verão|grupo|cantora?)/gi, 'concerto', 1, '«Concerto» é um espetáculo de música. «Conserto» é uma reparação.', 'Troca por «espetáculo».'],
    [/(?:^|[^a-zà-ÿ])(assento) (?=agudo|grave|circunflexo|gráfico)/gi, 'acento', 1, '«Acento» é o sinal gráfico. «Assento» é o lugar onde nos sentamos.', 'Falas de um sinal ou de uma cadeira?'],
    [/(?:^|[^a-zà-ÿ])(coser) (?:as |os |a |o )?(?:batatas?|arroz|massa|peixe|carne|legumes|ovos?|bolo|pão|sopa)/gi, 'cozer', 1, '«Cozer» é cozinhar. «Coser» é costurar.', 'É na panela ou com uma agulha?'],
    [/(?:^|[^a-zà-ÿ])(cozer) (?:as |os |a |o |um )?(?:botão|botões|roupa|calças|bainha|camisa|vestido|meias)/gi, 'coser', 1, '«Coser» é costurar. «Cozer» é cozinhar.', 'É na panela ou com uma agulha?'],
    [/(?:^|[^a-zà-ÿ])(mau)[ -]estar(?![a-zà-ÿ])/gi, 'mal', 1, 'O nome escreve-se «mal-estar», com «mal» (o contrário de «bem») e hífen.', 'Pensa no contrário: bem-estar.'],
    [/(?:^|[^a-zà-ÿ])(bem vind[oa]s?)(?![a-zà-ÿ])/gi, m => m.replace(' ', '-'), 1, 'Esta palavra composta escreve-se com hífen.', 'Liga as duas palavras.'],
    [/(?:^|[^a-zà-ÿ])(há dias atrás|há anos atrás|há meses atrás)(?![a-zà-ÿ])/gi, m => m.replace(/ atrás/i, ''), 1, 'O verbo «haver» já indica tempo passado, por isso «atrás» é redundante.', 'Retira uma palavra.'],
    [/(?:^|[^a-zà-ÿ])(menas)(?![a-zà-ÿ])/gi, 'menos', 1, '«Menos» é uma palavra invariável: nunca muda para o feminino.', 'Diz-se «menos água», «menos pessoas».'],
    [/(?:^|[^a-zà-ÿ])(ao nível d[aeo]s?)(?= (?:escrita|leitura|linguagem|personagens|comportamento))/gi, '', 0, 'Esta expressão repete-se muito nos textos escolares e quase sempre pode desaparecer.', 'Experimenta «em», «quanto a» ou «no que diz respeito a».'],
    [/(?:^|[.!?]\s+|\n)(Prontos),/g, '', 0, '«Prontos» é uma muleta da oralidade. Num texto escrito, não acrescenta nada.', 'Lê a frase sem esta palavra.'],
    [/, (tipo),/gi, '', 0, '«Tipo» é aqui uma muleta da oralidade. Num texto escrito, não acrescenta nada.', 'Lê a frase sem esta palavra ou usa «por exemplo».']
  ];

  function rever(t) {
    const out = [], juntos = out.juntos = []; // juntos: posição dos «e» que unem dois sujeitos (não são «é»)
    const E = (i, f, tipo, certo, titulo, explica, pista, sol) => { if (!out.some(o => i < o.f && f > o.i)) out.push({ i, f, tipo, certo: !!certo, titulo, explica, pista: pista || '', sol: [].concat(sol || []).filter(Boolean), txt: t.slice(i, f) }); };
    for (const [re, sol, certo, ex, pi] of CONFUSAS) { let m; re.lastIndex = 0; while ((m = re.exec(t))) { const i = m.index + m[0].indexOf(m[1]), s = typeof sol === 'function' ? sol(m[1]) : sol; E(i, i + m[1].length, 'orto', certo, sol ? 'Palavras que se confundem' : 'Marca de oralidade', ex, pi, s && maius(m[1], s)); } }

    for (const fr of frases(tokens(t))) {
      const N = fr.length, w = fr.map(x => bx(x.s)), W = j => w[j] || '', an = fr.map(x => x.k === 'w' ? analisa(x.s) : []);
      const P0 = fr.findIndex(x => x.k === 'w'); if (P0 < 0) continue;
      const perg = fr.some(x => x.s === '?');
      const er = (a, b, ...r) => E(fr[a].i, fr[b].f, ...r), r = (j, s) => s && maius(fr[j].s, s);
      const soV = j => W(j) === 'são' || an[j] && an[j].length > 0 && an[j].every(a => a.c === 'v') && an[j].some(fin);
      const inic = j => j === P0 || W(j - 1) === ',';
      // grupo nominal a partir de j: devolve {f: último índice, g, n, p}
      const grupo = j => {
        if (PES[W(j)]) return { f: j, p: PES[W(j)][0], n: PES[W(j)][1], g: /^elas?$/.test(W(j)) ? 'f' : /^eles?$/.test(W(j)) ? 'm' : '', nuc: j };
        const d = DET[W(j)] || (W(j) === 'a' ? { g: 'f', n: 's' } : null); let k = j;
        if (d && !/^(d[aeo]|n[aeo]|num|pel|ao|à)/.test(W(j))) { k++; if (/^(meus?|minhas?|teus?|tuas?|seus?|suas?|noss[oa]s?|voss[oa]s?|outr[oa]s?)$/.test(W(k)) && an[k + 1] && an[k + 1].some(ehNome)) k++; }
        else if (/^(meus?|minhas?|teus?|tuas?)$/.test(W(j))) return null;
        const prop = fr[k] && fr[k].k === 'w' && /^[A-ZÀ-Ý]/.test(fr[k].s) && (k > P0 || an[k].some(a => a.c === 'np'));
        if (prop) { while (fr[k + 1] && fr[k + 1].k === 'w' && /^[A-ZÀ-Ý]/.test(fr[k + 1].s)) k++; return { f: k, p: '3', n: 's', g: d ? d.g : (an[k].find(a => a.c === 'np') || {}).g || '', nuc: k }; }
        if (d && k > j && an[k] && an[k].some(a => /^(nc|a_nc)$/.test(a.c) && (!a.n || a.n === d.n)) && (d.n === 'p') === /s$/.test(w[k])) return { f: k, p: '3', n: d.n, g: d.g, nuc: k };
        return null;
      };
      const verboConj = (v, p, n, sujeito) => {
        const f = an[v].filter(a => fin(a) && a.t !== 'i'), sol = flexiona(f, p, n);
        er(v, v, 'gram', true, 'Concordância do verbo com o sujeito', 'O sujeito é «' + sujeito + '». ' + (p === '1' ? 'Equivale a «nós»' : 'Equivale a «eles» ou «elas»') + ', por isso o verbo vai para o plural.', 'Substitui o sujeito por «' + (p === '1' ? 'nós' : 'eles') + '» e lê a frase.', r(v, sol));
      };

      // --- sujeito composto: «Eu e o meu primo foi», «A Maria e o João foi»
      { let s = P0; if (/^(ontem|hoje|depois|então|amanhã|agora|mais|no|na|um)$/.test(W(s))) { const q = W(s + 1) === ',' ? s + 2 : /^(ontem|hoje|depois|amanhã|agora)$/.test(W(s)) ? s + 1 : s; s = q; }
        const a = grupo(s);
        if (a && W(a.f + 1) === 'e') { const b = grupo(a.f + 2); if (b) { juntos.push(fr[a.f + 1].i); let v = b.f + 1; while (/^(não|já|também|nunca|se|me|te|lhe)$/.test(W(v))) v++;
          const p = a.p === '1' || b.p === '1' ? '1' : '3';
          if (soV(v) && !an[v].some(z => z.n === 'p' && (p === '3' ? /3/.test(z.p) : /1/.test(z.p))) && an[v].filter(z => fin(z) && z.t !== 'i').length) verboConj(v, p, 'p', t.slice(fr[s].i, fr[b.f].f));
          else if (p === '1' && soV(v) && an[v].filter(fin).every(z => z.p === '3')) verboConj(v, '1', 'p', t.slice(fr[s].i, fr[b.f].f)); } } }

      // --- sujeito + ser/estar/ficar + adjetivo
      { const a = grupo(P0); if (a && a.g && a.p === '3' && !/^(gente|maioria|parte|metade|resto|grupo|par|você)$/.test(w[a.nuc])) {
        let v = a.f + 1; while (/^(não|já|também|nunca|ainda)$/.test(W(v))) v++;
        if (soV(v) && an[v].some(z => /^(ser|estar|ficar|parecer|andar|continuar)$/.test(z.lem) && fin(z) && z.n === a.n)) {
          let k = v + 1; while (/^(muito|tão|bastante|sempre|mais|menos|todos|todas|já|ainda|demasiado|um|pouco)$/.test(W(k))) k++;
          const ad = an[k] || [], d = W(k + 1);
          if (ad.length && ad.every(z => z.c === 'adj' || z.t === 'ppa' || z.c === 'a_nc' || z.c === 'v') && ad.some(z => z.c !== 'v' || z.t === 'ppa') && (!d || /^([.,;!?]|e|mas|porque|com|por|pel[oa]s?|de|d[oa]s?|quando|em|n[oa]s?|depois|naquele|para|ontem|hoje)$/.test(d))) {
            const ok = (z, x) => (x === 'n' ? !z.n || z.n === a.n : !z.g || z.g === a.g), aj = ad.filter(z => z.c !== 'v' || z.t === 'ppa');
            if (!aj.some(z => ok(z, 'n') && ok(z, 'g'))) {
              const num = aj.some(z => ok(z, 'g')), b = w[k].replace(/s$/, ''), c = [b, b.replace(/[oa]$/, a.g === 'f' ? 'a' : 'o'), b.replace(/es$|e$/, ''), b.replace(/ão$/, 'ona')].flatMap(z => a.n === 'p' ? [z + 's', z + 'es'] : [z]);
              const sol = c.find(z => exata(z).some(y => (y.c !== 'v' || y.t === 'ppa') && ok(y, 'n') && ok(y, 'g')));
              if (sol) er(k, k, 'gram', !aj.some(z => z.c === 'a_nc') || num, 'Concordância do adjetivo', 'O adjetivo concorda com o nome ou pronome que caracteriza. «' + t.slice(fr[P0].i, fr[a.f].f) + '» está no ' + (a.g === 'f' ? 'feminino' : 'masculino') + ' e no ' + (a.n === 'p' ? 'plural' : 'singular') + '.', num ? 'Singular ou plural?' : 'Masculino ou feminino?', r(k, sol));
            } } } } }

      for (let j = 0; j < N; j++) {
        if (fr[j].k !== 'w') continue; const l = w[j], o = fr[j].s, a = W(j - 1), d = W(j + 1), A = an[j];

        // --- determinante plural + nome no singular («os trabalho»), quando o nome também pode ser verbo
        if (/^(os|as|uns|umas|estes|estas|esses|essas|aqueles|aquelas)$/.test(a) && o === l && l.length > 3 && !/(s|r)$/.test(l) && A.length && A.every(z => /^(nc|v)$/.test(z.c)) && A.some(z => z.c === 'v') && A.some(z => z.c === 'nc' && z.n === 's' && (!z.g || z.g === DET[a].g)) && (!/^[oa]s$/.test(a) || j - 1 === P0 || (an[j - 2] || []).some(z => z.c === 'v' || z.c === 'prep') && !/^(eu|tu|que|não|se|já|também|nunca)$/.test(W(j - 2)))) {
          const s = [l + 's', l + 'es'].find(z => exata(z).some(y => y.c === 'nc' && y.n === 'p')); if (s) { er(j - 1, j, 'gram', true, 'Concordância em número', 'O determinante e o nome têm de estar no mesmo número. «' + a + '» está no plural.', 'Falta o plural numa das palavras.', fr[j - 1].s + ' ' + s); continue; } }

        // --- plural dos nomes em -ão e dos graves em -s
        if (/ãos$/.test(l) && !Motor.conhecida(o)) { const s = [l.replace(/ãos$/, 'ões'), l.replace(/ãos$/, 'ães')].find(z => exata(z).length); if (s) { er(j, j, 'orto', true, 'Plural em -ão', 'Os nomes em -ão fazem o plural em -ões (leões), -ães (pães) ou -ãos (mãos). Esta palavra não segue o modelo de «mãos».', 'Experimenta as outras terminações: -ões ou -ães.', r(j, s)); continue; } }
        if (/ões$/.test(l) && !Motor.conhecida(o)) { const s = [l.replace(/ões$/, 'ãos'), l.replace(/ões$/, 'ães')].find(z => exata(z).length); if (s) { er(j, j, 'orto', true, 'Plural em -ão', 'Os nomes em -ão fazem o plural em -ões (leões), -ães (pães) ou -ãos (mãos). Esta palavra não segue o modelo de «leões».', 'Experimenta as outras terminações: -ãos ou -ães.', r(j, s)); continue; } }
        if (/^(lápis|pires|atlas|oásis|ténis|vírus)es$/.test(l)) { er(j, j, 'orto', true, 'Plural invariável', 'As palavras graves terminadas em «s» não mudam no plural: o lápis, os lápis.', 'O plural é igual ao singular.', r(j, l.slice(0, -2))); continue; }

        // --- grau
        if (l === 'mais' && /^(grandes?|bom|boa|bons|boas|maus?|más?)$/.test(d) && /^(do|que|de)$/.test(W(j + 2)) && W(j + 2) + W(j + 3) !== 'que' + 'mau' && (W(j + 2) !== 'do' || W(j + 3) === 'que')) { const s = (/^gr/.test(d) ? 'maior' : /^bo/.test(d) ? 'melhor' : 'pior') + (/s$/.test(d) ? 'es' : ''); er(j, j + 1, 'gram', true, 'Comparativo irregular', 'Os adjetivos «grande», «bom» e «mau» têm um comparativo próprio, numa só palavra.', 'Grande → maior. E este?', r(j, s)); continue; }

        // --- «fui eu que fez»
        if (l === 'que' && PES[a] && /^(1|2)$/.test(PES[a][0]) && (an[j - 2] || []).some(z => z.lem === 'ser') && soV(j + 1) && an[j + 1].filter(fin).every(z => z.t === 'i' || !conc(z, PES[a][0], PES[a][1]))) { er(j + 1, j + 1, 'gram', true, 'Concordância do verbo com o sujeito', 'Nas construções «fui eu que…», o verbo concorda com o pronome «' + a + '».', 'Conjuga o verbo com «' + a + '».', flexiona(an[j + 1].filter(z => fin(z) && z.t !== 'i'), PES[a][0], PES[a][1])); continue; }

        // --- verbo + pronome: «viram-o», «comer-o»
        { const m = l.match(/^(.+(?:am|em|ão|õem|õe))-([oa]s?)$/); if (m && analisa(m[1]).some(fin)) { er(j, j, 'gram', true, 'Forma do pronome', 'Depois de uma forma verbal terminada em som nasal (-am, -em, -ão, -õe), os pronomes «o, a, os, as» passam a «no, na, nos, nas».', 'Lê em voz alta: falta um som entre o verbo e o pronome.', r(j, m[1] + '-n' + m[2])); continue; }
          const q = l.match(/^(.+)([aei])r-([oa]s?)$/); if (q && analisa(q[1] + q[2] + 'r').some(z => z.t === 'inf')) { er(j, j, 'gram', true, 'Forma do pronome', 'Depois de um infinitivo, o verbo perde o «r» e os pronomes passam a «lo, la, los, las».', 'Exemplo: ver + o = vê-lo.', r(j, q[1] + { a: 'á', e: 'ê', i: 'i' }[q[2]] + '-l' + q[3])); continue; }
          const s = l.match(/^(.+)-se$/); if (s && !/mos$/.test(s[1])) { const f = analisa(s[1]).filter(z => fin(z) && z.t !== 'i'); if (f.length && f.length === analisa(s[1]).filter(z => z.c === 'v' && z.t !== 'i').length && f.every(z => z.n === 's' && /^[12]$/.test(z.p))) { const p = f[0].p === '1' ? 'me' : 'te'; if (f.every(z => z.p === f[0].p) && !/ste$/.test(s[1])) { er(j, j, 'gram', true, 'Pronome que não concorda', 'O pronome tem de corresponder à pessoa do verbo: eu lembro-me, tu lembras-te, ele lembra-se.', 'Quem pratica a ação: eu ou tu?', r(j, s[1] + '-' + p)); continue; } } } }
        if (l === 'se' && /^(não|nunca|eu|tu)$/.test(a) && soV(j + 1)) { const f = an[j + 1].filter(z => fin(z) && z.t !== 'i'); const p = f.length && f.every(z => !/^(pic|fc)$/.test(z.t) && z.n === 's' && z.p === '2') ? 'te' : f.length && a === 'eu' && f.every(z => !/^(pic|fc)$/.test(z.t) && z.p === '1' && z.n === 's') ? 'me' : ''; if (p) { er(j, j, 'gram', true, 'Pronome que não concorda', 'O pronome tem de corresponder à pessoa do verbo: eu lembro-me, tu lembras-te, ele lembra-se.', 'A forma «' + w[j + 1] + '» é de «eu», «tu» ou «ele»?', p); continue; } }
        if (/^(me|te|se|lhe)$/.test(l) && /^(quero|queres|quer|queremos|querem|queria|queriam|vou|vais|vai|vamos|vão|posso|podes|pode|podem|consigo|consegue|devo|deves|deve)$/.test(a) && an[j + 1] && an[j + 1].some(z => z.t === 'inf') && !an[j + 1].some(ehNome)) { er(j - 1, j + 1, 'gram', false, 'Lugar do pronome', 'Em português europeu, o pronome liga-se com hífen ao infinitivo ou ao verbo auxiliar.', 'Falta um hífen e a ordem pode mudar.', [fr[j - 1].s + ' ' + w[j + 1] + '-' + l, fr[j - 1].s + '-' + l + ' ' + w[j + 1]]); continue; }

        // --- preposição + eu/tu
        if (/^(eu|tu)$/.test(l) && /^(para|de|por|sem|contra|sobre)$/.test(a) && (!d || /^[.,;!?]$/.test(d))) { er(j, j, 'gram', true, 'Forma do pronome', 'Depois de uma preposição, usam-se as formas «mim» e «ti»: para mim, para ti.', 'Compara: «isto é para…».', l === 'eu' ? 'mim' : 'ti'); continue; }

        // --- conjuntivo
        { const abre = l === 'talvez' || l === 'oxalá' || (l === 'embora' || l === 'caso') && (j === P0 || /^(,|e|mas|que)$/.test(a)) || l === 'que' && (/^(espero|esperamos|quero|queremos|desejo|duvido|oxalá|para|antes|receio|sugiro|peço)$/.test(a) && !(a === 'para' && W(j - 2) === 'olha') || /^(preciso|importante|necessário|possível|provável|fundamental|essencial|bom|natural|melhor|pena|urgente)$/.test(a) && /^(é|será|seja|foi|era)$/.test(W(j - 2)));
          if (abre) { let k = j + 1; const g = grupo(k); if (g) k = g.f + 1; while (/^(não|já|também|nunca|ainda|se|me|te|lhe|nos)$/.test(W(k))) k++;
            if (soV(k) && !/^(,|porque|por|é|que)$/.test(W(j + 1)) && !(perg && a === 'para')) { const f = an[k].filter(z => fin(z) && z.t !== 'i'); if (f.length && f.every(z => /^(p|pi|f)$/.test(z.t)) && !(l === 'talvez' && f.every(z => z.t !== 'p'))) { const z = f.find(y => /3/.test(y.p)) || f[0], tt = f.every(y => y.t === 'pi') ? 'pic' : 'pc', p = g ? g.p : z.p.split('_').pop(), n = g ? g.n : z.n, s = flexiona([{ lem: z.lem, t: tt }], p, n);
              const ex = (l === 'que' ? a + ' que' : l); if (s && s !== w[k]) { er(k, k, 'gram', !(tt === 'pic' || f.some(y => y.t === 'f')) || l !== 'que', 'Falta o conjuntivo', 'Depois de «' + ex + '», o verbo vai para o conjuntivo, porque a ação é um desejo, uma dúvida ou uma possibilidade.', 'Começa por «que eu…», «que ele…».', s); continue; } } } } }

        // --- «se eu teria», «quando eu ver»
        if (l === 'se' && inic(j) || l === 'quando' && PES[d]) { let k = j + 1; const g = grupo(k); if (g) k = g.f + 1; while (/^(não|já|também|nunca)$/.test(W(k))) k++;
          const f = an[k] || [], p = g ? g.p : '3', n = g ? g.n : 's';
          if (l === 'se' && !perg && f.length && f.every(z => z.t === 'c')) { er(k, k, 'gram', !!g, 'Condição com «se»', 'Depois de «se», a condição vai para o imperfeito do conjuntivo (se eu tivesse). O condicional (teria) fica na outra oração.', 'Termina em -sse: «se eu fosse…».', forma(f[0].lem, 'pic', g ? g.p : f[0].p.split('_')[0], g ? g.n : f[0].n)); continue; }
          if (g && f.length && f.every(z => /^(inf|ip)$/.test(z.t)) && /^(ver|ter|ser|ir|fazer|vir|dizer|estar|poder|querer|pôr|trazer|saber|haver|manter|obter)$/.test(f[0].lem)) { const s = forma(f[0].lem, 'fc', p, n); if (s && s !== w[k]) { er(k, k, 'gram', true, 'Futuro do conjuntivo', 'Depois de «' + l + '», para falar do futuro, usa-se o futuro do conjuntivo. Nos verbos irregulares, é diferente do infinitivo: quando eu fizer, quando eu for.', 'Não uses o infinitivo «' + f[0].lem + '».', s); continue; } } }

        // --- sujeito depois do verbo: «existe muitas pessoas», «chegou os meus tios»
        if (/^(existe|existia|existiu|falta|faltava|chegou|aconteceu|apareceu|basta|sobrou|surgiu|ocorreu|nasceu)$/.test(l) && (j === P0 || /^(,|não|também|ainda|onde|só|já|hoje|ontem|porque|depois|que|e|aqui|ali)$/.test(a)) && (/^(os|as|uns|umas|estes|estas|esses|essas|aqueles|aquelas|outros|outras|diversos|diversas|diferentes)$/.test(d) || NUMP.has(d))) {
          let k = j + 2; if (/^(meus|minhas|teus|tuas|seus|suas|nossos|nossas|outros|outras|novos|novas|dois|duas|três)$/.test(W(k))) k++;
          if ((an[k] || []).some(z => ehNome(z) && z.n !== 's') && /s$/.test(W(k)) && !(TEMPO.has(W(k)) && !/^(falta|faltava|basta)$/.test(l)) && !/^(vezes|quilómetros|metros)$/.test(W(k))) { const s = flexiona(A.filter(z => fin(z) && z.t !== 'i'), '3', 'p'); er(j, j, 'gram', a !== 'que' && a !== 'e', 'Concordância do verbo com o sujeito', 'O sujeito está depois do verbo: «' + t.slice(fr[j + 1].i, fr[k].f) + '». Como é plural, o verbo também vai para o plural.', 'Põe o sujeito antes do verbo e lê a frase.', r(j, s)); continue; } }

        // --- «devem haver»
        if (d === 'haver' && /^(devem|podem|vão|deviam|podiam|iam|poderão|deverão|costumam)$/.test(l) && W(j + 2) !== 'de' && !PES[a]) { er(j, j, 'gram', true, 'Verbo «haver»', 'Com o sentido de «existir», o verbo «haver» só se usa no singular, e o verbo auxiliar também: deve haver muitas razões.', 'Usa o singular.', r(j, flexiona(A.filter(z => fin(z) && z.t !== 'i'), '3', 's'))); continue; }

        // --- redundâncias
        { const m = { subir: 'cima', descer: 'baixo', entrar: 'dentro', sair: 'fora' }, z = A.find(y => m[y.lem]); if (z && W(j + 2) === m[z.lem] && /^(para|p)$/.test(d) && (z.lem === 'entrar' || !/^d[aeo]s?$/.test(W(j + 3)))) { er(j, j + 2, 'gram', false, 'Redundância', 'O verbo «' + z.lem + '» já inclui a ideia de «para ' + m[z.lem] + '».', 'Lê a frase sem essas duas palavras.', o); continue; } }

        // --- meio / meia
        if (l === 'meia' && /^(estou|está|estava|ficou|fiquei|fico|fica|sinto-me|ando|anda|parece|sou|é|era)$/.test(a) && an[j + 1] && an[j + 1].length && an[j + 1].every(z => z.c === 'adj' || z.t === 'ppa')) { er(j, j, 'gram', true, '«Meio» ou «meia»?', 'Quando significa «um pouco», «meio» é um advérbio e não varia: ela está meio cansada.', 'Troca por «um pouco».', 'meio'); continue; }

        // --- regência
        if (l === 'de' && d === 'que' && (an[j - 1] || []).some(z => /^(pensar|achar|dizer|afirmar|considerar|crer|julgar|supor|acreditar|responder|concluir)$/.test(z.lem) && fin(z)) && !/^antes|depois$/.test(a)) { er(j, j + 1, 'gram', true, '«De» a mais', 'Este verbo liga-se diretamente a «que», sem a preposição «de»: penso que, disse que.', 'Pergunta ao verbo: «penso o quê?» ou «penso de quê?»', 'que'); continue; }
        if (l === 'que' && /^(certeza|impressão|consciência|noção)$/.test(a) && /^(a|uma)$/.test(W(j - 2)) && (an[j - 3] || []).some(z => /^(ter|dar|ficar)$/.test(z.lem))) { er(j, j, 'gram', false, 'Falta a preposição «de»?', 'Num registo cuidado, escreve-se «ter a ' + a + ' de que». Na oralidade, a preposição cai muitas vezes.', 'Pergunta: «a ' + a + ' de quê?»', 'de que'); continue; }
        if (A.some(z => z.lem === 'assistir') && A.every(z => z.c === 'v') && /^(um|uma|o|os|as|este|esta|aquele|aquela)$/.test(d) && (an[j + 2] || []).some(z => ehNome(z) && !/^(doente|paciente|idoso|ferido)/.test(z.lem))) { const c = { o: 'ao', os: 'aos', as: 'às', aquele: 'àquele', aquela: 'àquela' }[d] || 'a ' + d; er(j, j + 1, 'gram', false, 'Falta a preposição «a»?', 'Com o sentido de «ver», «estar presente», o verbo «assistir» pede a preposição «a»: assistir a um filme.', 'Assististe a quê?', o + ' ' + c); continue; }
        if (A.some(z => z.lem === 'preferir')) { const k = w.indexOf('mais', j); if (k === j + 1 && w.slice(k).join(' ').includes('do que')) { er(k, k, 'gram', true, 'Verbo «preferir»', '«Preferir» já significa «gostar mais». Não precisa de «mais» e constrói-se com «a»: prefiro ler a escrever.', 'Prefiro uma coisa a outra.', ''); continue; } }
        if (/^cuj[oa]s?$/.test(l) && /^(o|a|os|as)$/.test(d)) { er(j, j + 1, 'gram', true, 'Artigo a mais', 'Depois de «cujo» nunca se usa artigo: o rapaz cujo pai é médico.', 'Retira uma palavra.', o); continue; }
        if (l === 'aonde' && (an[j + 1] || []).some(z => /^(estar|ser|ficar|morar|viver|trabalhar|encontrar)$/.test(z.lem) && fin(z))) { er(j, j, 'gram', true, '«Onde» ou «aonde»?', '«Aonde» usa-se com verbos de movimento (aonde vais?). Para indicar o lugar em que se está, usa-se «onde».', 'Há movimento para algum lado?', r(j, 'onde')); continue; }
      }
    }
    return out;
  }
  return { rever, CONFUSAS };
})();
if (typeof module !== 'undefined') module.exports = Sintaxe;
