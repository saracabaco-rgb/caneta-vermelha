// Motor de revisão: recebe um texto e devolve a lista de ocorrências.
// Cada ocorrência: {i, f, tipo, certo, titulo, explica, pista, sol}
//   tipo: 'orto' | 'acento' | 'gram' | 'pont'; certo: true = erro, false = a confirmar
var Motor = (function () {
  const D = DICIONARIO, dic = new Map(), suf = new Map(), pre = [], rank = new Map();
  const TAGS = D.t.map(t => { const [lem, c, g, n, p, tt] = t.split('|'); return { lem: lem || '', c: c || '', g: g || '', n: n || '', p: p || '', t: tt || '' }; });
  for (const l of D.w.split('\n')) { const [w, ...e] = l.split(' '); dic.set(w, e.map(x => { const k = x.lastIndexOf('/'); return [x.slice(0, k), TAGS[+x.slice(k + 1)]]; })); }
  for (const [k, fl, tira, poe, cond, tag] of D.a) {
    const r = { fl, tira, poe, cond: cond ? new RegExp(k === 'S' ? cond + '$' : '^' + cond) : null, tag };
    if (k === 'S') { if (!suf.has(poe)) suf.set(poe, []); suf.get(poe).push(r); } else pre.push(r);
  }
  D.f.split(' ').forEach((w, i) => rank.set(w, i));

  const mk = (b, t, stem) => ({ lem: b.lem || stem, c: t.CAT || b.c, g: t.G !== undefined ? (/^[mf]$/.test(t.G) ? t.G : '') : b.g, n: t.N !== undefined ? (/^[sp]$/.test(t.N) ? t.N : '') : b.n, p: t.P || b.p, t: t.T || (t.CAT ? '' : b.t) });
  const memo = new Map();
  function exata(w) {
    if (memo.has(w)) return memo.get(w);
    const out = [];
    const base = (x, pf) => {
      for (const [fl, b] of dic.get(x) || []) if (!pf || fl.includes(pf.fl)) out.push({ ...b, lem: b.lem || x });
      for (let k = Math.max(0, x.length - 14); k <= x.length; k++) {
        const rs = suf.get(x.slice(k)); if (!rs) continue;
        for (const r of rs) {
          const st = x.slice(0, k) + r.tira; if (!st || (r.cond && !r.cond.test(st))) continue;
          for (const [fl, b] of dic.get(st) || []) if (fl.includes(r.fl) && (!pf || fl.includes(pf.fl))) out.push(mk(b, r.tag, st));
        }
      }
    };
    base(w);
    for (const p of pre) if (p.poe && w.startsWith(p.poe) && w.length > p.poe.length + 2) {
      const st = p.tira + w.slice(p.poe.length); if (!p.cond || p.cond.test(st)) base(st, p);
    }
    if (/(ç|s)(ão|ões)$/.test(w) && !/^(são|coraç(ão|ões))$/.test(w)) for (const z of out) if (z.c === 'nc') z.g = 'f'; // género em falta no dicionário
    memo.set(w, out); return out;
  }
  const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
  const baixa = w => w.toLowerCase();
  // análises possíveis de uma palavra (em minúsculas; nomes próprios incluídos se vier com maiúscula)
  const analisa = w => { const m = baixa(w); let a = exata(m); if (w !== m) a = a.concat(exata(cap(m))); return a; };
  const EXTRA = new Set('blimunda baltasar bartolomeu adamastor caeiro alberto soares bernardo lianor gouvarinho raquel ega damasceno joaneira ok internet online offline email emails e-mail e-mails site sites blog blogs smartphone smartphones tablet tablets videojogo videojogos selfie selfies youtuber youtubers influencer influencers whatsapp instagram tiktok facebook google youtube app apps wi-fi bullying ciberbullying cyberbullying stress hobby hobbies online sms euro euros telemóvel telemóveis podcast podcasts streaming gamer skate skates pizza pizzas hambúrguer hambúrgueres t-shirt t-shirts netflix playstation robô robôs stand skincare smartwatch powerpoint word sustentabilidade desflorestação reciclar ecoponto ecopontos influenciador influenciadora influenciadores ciberespaço autoestima antissocial empatia resiliência multicultural interculturalidade coronavírus azelha azelhas azelhice espectador espectadora espectadores espectadoras aspecto aspectos sector sectores infecção infecções caracteres carácter pandemia pandemias covid covid-19 troia mãezinha paizinho né lgbt oh ah eh uau ui ei eia upa shiu hã fã fãs há-de sr sra dr dra d prof profª km kg cm mm ml etc pág págs séc n.º'.split(' '));
  ['há-de'].forEach(x => EXTRA.delete(x));
  const CLIT = '(?:me|te|se|nos|vos|lhes?|[oa]s?|mos?|mas?|tos?|tas?|lhos?|lhas?|n[oa]s?)';
  const reCl = new RegExp('^(.+?)-(' + CLIT + ')$'), reLo = /^(.+?)-l[oa]s?$/, reMeso = new RegExp('^(.+?)-(?:' + CLIT + '|l[oa]s?)-(ei|ás|á|emos|eis|ão|ia|ias|íamos|íeis|iam)$');
  const verbo = x => analisa(x).filter(a => a.c === 'v');
  const semAc = w => w.normalize('NFD').replace(/[\u0300\u0301\u0302\u0303]/g, '').normalize('NFC');
  function conhecida(w) {
    if (/^\d/.test(w)) return true;
    const m = baixa(w); if (EXTRA.has(m)) return true; if (m.length === 1) return /^[aeoéàó]$/.test(m) || w !== m;
    if (/[au]i(d[oa]s?|ram|mos|stes?|ss.*)$/.test(m) && !/[qg]ui[^u]*$/.test(m) && exata(m.replace(/^(.*[au])i(d[oa]s?|ram|mos|stes?|ss.*)$/, '$1í$2')).length) return false;
    if (analisa(w).length) return true;
    if (/['’][A-ZÀ-Ý]/.test(w)) return true;
    if (/['’]/.test(m)) return m.split(/['’]/).every(p => !p || p === 'd' || p === 'n' || conhecida(p) || conhecida(cap(p)));
    if (m.includes('-')) {
      let r;
      if ((r = m.match(reMeso))) { if (['', 'r', 'er', 'zer'].some(x => verbo(r[1] + x).length || verbo(semAc(r[1]) + (x || 'r')).length)) return true; }
      if ((r = m.match(reLo)) && !(/[aeo]$/.test(r[1]) && !verbo(r[1] + 's').length)) { const b = r[1], s = semAc(b); if ((/[áêôí]$/.test(b) ? [s + 'r', s + 's', s + 'z', b + 's', b + 'z'] : /[éóúâàãõ]$/.test(b) ? [] : [b + 's', b + 'z', b + 'r', b]).some(x => verbo(x).length)) return true; }
      if ((r = m.match(reCl))) { const b = r[1]; if (verbo(b).length && !(/mos$/.test(b) && r[2] === 'nos')) return true; if (/mo$/.test(b) && r[2] === 'nos' && verbo(b + 's').length) return true; if (new RegExp('-' + CLIT + '$').test(b) && conhecida(b)) return true; }
      const ps = m.split('-');
      if (ps.length > 1 && !exata(ps[0]).every(z => z.c === 'v') && !/^(de|se|elo|ela|eles?|elas)$/.test(ps[ps.length - 1]) && ps.every(p => p.length > 1 && (exata(p).length || exata(cap(p)).length)) && !new RegExp('-' + CLIT + '$').test(m) && !/-mos$/.test(m)) return true;
    }
    if (varAcento(m).some(z => rank.has(z) && exata(z).length)) return false;
    { const nom = x => exata(x).some(a => /^(nc|adj|a_nc)$/.test(a.c) && a.n !== 'p'); let q; // plurais e femininos regulares que faltam no dicionário
      if ((q = m.match(/^(.{2,})zinh[oa]s?$/)) && [q[1], q[1].replace(/õe$/, 'ão').replace(/ãe$/, 'ão')].some(nom)) return true;
      if ((q = m.match(/^([^áéíóúâêôãõ]{3,})inh[oa]s?$/)) && [q[1], q[1] + 'o', q[1] + 'a', q[1] + 'e', q[1].replace(/qu$/, 'c') + 'a', q[1].replace(/qu$/, 'c') + 'o', q[1].replace(/gu$/, 'g') + 'o'].some(nom)) return true;
      if (/[aeiou]s$/.test(m) && !/ãos$/.test(m) && nom(m.slice(0, -1))) return true;
      if (/(r|z|s)es$/.test(m) && !/^(lápis|pires|atlas|oásis|ténis|cais|vírus)es$/.test(m) && nom(m.slice(0, -2))) return true;
      if ((q = m.match(/^(.*[^aeiou])as?$/)) && exata(q[1] + 'o').some(a => /adj/.test(a.c) || a.t === 'ppa')) return true; }
    if (/^super|^mini|^mega|^ultra|^auto|^micro|^multi|^inter|^anti|^hiper|^ciber|^bio|^eco/.test(m)) { const r = m.replace(/^(super|mini|mega|ultra|auto|micro|multi|inter|anti|hiper|ciber|bio|eco)-?/, '').replace(/^(rr|ss)/, x => x[0]); if (r.length > 3 && exata(r).length) return true; }
    return false;
  }

  // ---------- erros frequentes com explicação própria: [errado, solução, explicação, pista]
  const FIXOS = {};
  const F = (ws, sol, ex, pi) => ws.split(' ').forEach(w => FIXOS[w] = { sol: [].concat(sol), ex, pi });
  F('concerteza conserteza', 'com certeza', 'Esta expressão escreve-se em duas palavras: a preposição «com» e o nome «certeza».', 'Separa em duas palavras.');
  F('derrepente derepente', 'de repente', 'É uma locução adverbial formada por duas palavras.', 'Separa em duas palavras.');
  F('apartir', 'a partir', 'A locução «a partir de» escreve-se com a preposição «a» separada do verbo.', 'Separa em duas palavras.');
  F('porfavor', 'por favor', 'São duas palavras: a preposição «por» e o nome «favor».', 'Separa em duas palavras.');
  F('porisso', 'por isso', 'O conector «por isso» escreve-se em duas palavras.', 'Separa em duas palavras.');
  F('àcerca àcerca-de', 'acerca', 'A locução «acerca de» (= sobre) não leva acento.', 'Retira o acento.');
  F('atravez atravéz atráves', 'através', '«Através» é uma palavra aguda terminada em -es: leva acento e termina em «s».', 'Atenção à última letra e ao acento.');
  F('talvês talves', 'talvez', 'Escreve-se com «z» final e sem acento: as palavras agudas terminadas em «z» não são acentuadas.', 'Atenção à última letra.');
  F('enquanto-que', 'enquanto que', 'Não se usa hífen nesta locução.', 'Retira o hífen.');
  F('há-de', 'há de', 'Desde o Acordo Ortográfico de 1990, as formas do verbo «haver» seguidas de «de» escrevem-se sem hífen.', 'Retira o hífen.');
  F('hás-de', 'hás de', 'Desde o Acordo Ortográfico de 1990, as formas do verbo «haver» seguidas de «de» escrevem-se sem hífen.', 'Retira o hífen.');
  F('hão-de', 'hão de', 'Desde o Acordo Ortográfico de 1990, as formas do verbo «haver» seguidas de «de» escrevem-se sem hífen.', 'Retira o hífen.');
  F('hei-de', 'hei de', 'Desde o Acordo Ortográfico de 1990, as formas do verbo «haver» seguidas de «de» escrevem-se sem hífen.', 'Retira o hífen.');
  F('hades há-des hádes ades', 'hás de', 'A forma verbal é «hás» (tu hás), seguida da preposição «de». O «s» pertence ao verbo e não à preposição.', 'Conjuga o verbo «haver»: eu hei, tu…');
  F('hadem hádem há-dem hão-dem', 'hão de', 'A forma verbal é «hão» (eles hão), seguida da preposição «de», que nunca varia.', 'Conjuga o verbo «haver»: ele há, eles…');
  F('fim-de-semana', 'fim de semana', 'Desde o Acordo Ortográfico de 1990, esta locução escreve-se sem hífenes.', 'Retira os hífenes.');
  F('fins-de-semana', 'fins de semana', 'Desde o Acordo Ortográfico de 1990, esta locução escreve-se sem hífenes.', 'Retira os hífenes.');
  F('dia-a-dia', 'dia a dia', 'Desde o Acordo Ortográfico de 1990, esta locução escreve-se sem hífenes.', 'Retira os hífenes.');
  F('têem', 'têm', 'O verbo «ter» na 3.ª pessoa do plural escreve-se com um só «e», com acento circunflexo: ele tem, eles têm.', 'Compara: ele tem, eles t…');
  const AC = (w, sol, pi) => { FIXOS[w] = { sol: [sol], ex: null, pi: pi || '', ac: 1 }; };
  AC('ola', 'olá'); AC('papa', 'papá'); delete FIXOS.papa; AC('mama', 'mamã'); delete FIXOS.mama; AC('fossemos', 'fôssemos'); AC('seriamos', 'seríamos'); AC('valido', 'válido'); AC('valida', 'válida'); AC('capita', 'capitã'); AC('alo', 'alô');
  AC('porem', 'porém'); AC('alem', 'além'); AC('manha', 'manhã'); AC('manhas', 'manhãs'); AC('amanha', 'amanhã'); AC('alias', 'aliás'); AC('dai', 'daí'); AC('la', 'lá'); AC('ferias', 'férias'); AC('ja', 'já'); AC('so', 'só'); AC('orgao', 'órgão');
  F('fazido', 'feito', 'O particípio passado do verbo «fazer» é irregular.', 'Pensa: «O trabalho está f…»');
  F('dizido', 'dito', 'O particípio passado do verbo «dizer» é irregular.', 'Pensa: «Já está d…»');
  F('escrevido', 'escrito', 'O particípio passado do verbo «escrever» é irregular.', 'Pensa: «O texto está esc…»');
  F('abrido', 'aberto', 'O particípio passado do verbo «abrir» é irregular.', 'Pensa: «A porta está ab…»');
  F('cobrido', 'coberto', 'O particípio passado do verbo «cobrir» é irregular.', 'Pensa: «O bolo está cob…»');
  F('trazeu', 'trouxe', 'O verbo «trazer» é irregular no pretérito perfeito.', 'Conjuga: eu trouxe, tu trouxeste, ele…');
  F('fazeu fazi', ['fez', 'fiz'], 'O verbo «fazer» é irregular no pretérito perfeito.', 'Conjuga: eu fiz, ele…');
  F('poude', 'pôde', 'O verbo «poder» é irregular no pretérito perfeito: eu pude, ele pôde. O acento distingue «pôde» (passado) de «pode» (presente).', 'Conjuga: eu pude, ele p…');
  F('quaisqueres quaisquers qualqueres', 'quaisquer', 'O plural de «qualquer» faz-se no meio da palavra: qualquer, quaisquer.', 'O plural está em «quais».');
  F('interviu', 'interveio', '«Intervir» conjuga-se como «vir»: ele veio, ele interveio.', 'Conjuga pelo verbo «vir».');
  F('interviram', 'intervieram', '«Intervir» conjuga-se como «vir»: eles vieram, eles intervieram.', 'Conjuga pelo verbo «vir».');
  F('manteu', 'manteve', '«Manter» conjuga-se como «ter»: ele teve, ele manteve.', 'Conjuga pelo verbo «ter».');
  F('deteu', 'deteve', '«Deter» conjuga-se como «ter»: ele teve, ele deteve.', 'Conjuga pelo verbo «ter».');
  F('troceram', 'trouxeram', 'O verbo «trazer» é irregular no pretérito perfeito.', 'Conjuga: eu trouxe, eles…');
  F('truxe trouce truce trousse', 'trouxe', 'O verbo «trazer» tem «ou» e «x» no pretérito perfeito.', 'O som /s/ escreve-se aqui com «x».');
  F('poblema pobrema probelma', 'problema', 'A palavra tem um «r» na primeira sílaba e um «l» na segunda.', 'Divide em sílabas: pro-…');
  F('comprimentar-te', 'cumprimentar-te', 'Cumprimentar (saudar) escreve-se com «u»; «comprimento» é a medida.', 'Pensa em saudar alguém.');
  F('previlégio previlegio privilegio', 'privilégio', 'Escreve-se com «i» nas duas primeiras sílabas e, por ser esdrúxula aparente, leva acento.', 'Divide em sílabas: pri-vi-…');
  F('despender-se', 'despedir-se', '«Despender» significa gastar; dizer adeus é «despedir-se».', '');
  F('tinhamos', 'tínhamos', 'Todas as palavras esdrúxulas são acentuadas. A sílaba tónica é a antepenúltima.', 'Onde está a sílaba tónica?');
  F('pára', 'para', 'Desde o Acordo Ortográfico de 1990, a forma do verbo «parar» perdeu o acento.', 'Retira o acento.');
  F('pêlo', 'pelo', 'Desde o Acordo Ortográfico de 1990, o nome «pelo» não leva acento.', 'Retira o acento.');
  F('pêlos', 'pelos', 'Desde o Acordo Ortográfico de 1990, o nome «pelos» não leva acento.', 'Retira o acento.');
  F('pólo', 'polo', 'Desde o Acordo Ortográfico de 1990, «polo» não leva acento.', 'Retira o acento.');
  F('hà', 'há', 'O acento grave só se usa nas contrações (à, às, àquele…). A forma do verbo «haver» leva acento agudo.', 'Troca o tipo de acento.');
  F('ha', 'há', 'A forma do verbo «haver» é um monossílabo tónico terminado em «a»: leva acento agudo.', 'Falta um acento.');
  F('á', ['à', 'há'], 'A letra «a» sozinha nunca leva acento agudo. Ou é a contração «à» (a + a) ou é o verbo «haver».', 'Se puderes trocar por «existe» ou indicar tempo passado, é o verbo «haver».');
  F('ás', ['às', 'hás'], 'A contração da preposição «a» com o artigo «as» leva acento grave.', 'Troca o tipo de acento.');
  F('só-mente sómente sòmente', 'somente', 'Os advérbios terminados em -mente não levam acento.', 'Retira o acento.');
  F('quizer', 'quiser', 'As formas do verbo «querer» nunca se escrevem com «z» no meio.', 'O som /z/ escreve-se aqui com «s».');
  F('jantar-mos', 'jantarmos', 'A terminação -mos faz parte do verbo e nunca se separa com hífen.', 'Junta tudo.');
  F('mal-estár', 'mal-estar', '«Estar» não leva acento.', '');
  F('comigo-mesmo', 'comigo mesmo', 'Escreve-se sem hífen.', '');
  F('bébé bebe-', 'bebé', 'Cada palavra só tem um acento gráfico: o da sílaba tónica.', 'Qual é a sílaba tónica?');
  F('ánimo', 'ânimo', 'Antes de «n» ou «m», a vogal «a» tónica leva acento circunflexo.', 'Troca o tipo de acento.');
  const SMS = { pq: 'porque', q: 'que', k: 'que', tb: 'também', tbm: 'também', mt: 'muito', mts: 'muitos', mto: 'muito', mta: 'muita', n: 'não', vc: 'você', bjs: 'beijos', bj: 'beijo', cm: 'com', td: 'tudo', tds: 'todos', kd: 'quando', qd: 'quando', qdo: 'quando', obg: 'obrigado', p: 'para', pa: 'para', prof: '', d: 'de', c: 'com', msm: 'mesmo', qq: 'qualquer', oq: 'o que', ctg: 'contigo', smp: 'sempre', dps: 'depois', hj: 'hoje', axo: 'acho', xau: 'adeus', fds: 'fim de semana', lol: '', fixe: '', bue: 'muito', bué: 'muito', tipo: '' };
  ['prof', 'fixe', 'tipo', 'd', 'c'].forEach(k => delete SMS[k]);

  // ---------- explicação da acentuação
  const V = 'aeiouáéíóúâêôãõàü';
  function regraAcento(s) {
    if (s === 'fôssemos' || s === 'seríamos') return 'É uma palavra esdrúxula: a sílaba tónica é a antepenúltima. Todas as esdrúxulas são acentuadas.';
    s = baixa(s).split('-')[0];
    if (/[ãõ]/.test(s) && !/[áéíóúâêô]/.test(s)) return 'O til marca o som nasal da vogal. Lê a palavra em voz alta: o som sai também pelo nariz.';
    const k = s.search(/[áéíóúâêô]/); if (k < 0) return '';
    const d = s.slice(k + 1), pv = k && V.includes(s[k - 1]);
    if (/[íú]/.test(s[k]) && pv && !/^[aeou]$/.test(s[k-1] === 'u' && /[qg]/.test(s[k-2] || '') ? 'x' : '')) { if (!(s[k - 1] === 'u' && /[qg]/.test(s[k - 2] || ''))) return 'O «i» e o «u» tónicos levam acento quando formam hiato com a vogal anterior, ou seja, quando se leem em sílabas separadas (pa-ís, sa-ú-de).'; }
    const grupos = d.match(/[aeiouãõ]+/g) || [];
    let n = grupos.length; const ult = grupos[n - 1] || '';
    if (n === 0 || (n === 1 && /^[iu]/.test(d) && /^[iu]s?$/.test(d))) {
      const mono = !/[aeiouãõ]/.test(s.slice(0, k).replace(/[qg]u$/, ''));
      if (mono) return 'É um monossílabo tónico terminado em -a, -e ou -o (seguido ou não de -s) ou em ditongo aberto: leva acento.';
      if (/^m$|^ns$/.test(d)) return 'É uma palavra aguda (a última sílaba é a tónica) terminada em -em ou -ens: leva acento.';
      return 'É uma palavra aguda: a sílaba tónica é a última. As agudas terminadas em -a, -e, -o (seguidas ou não de -s) e em ditongo aberto (-éi, -éu, -ói) levam acento.';
    }
    if (n === 1 && /(?:^|[^aeiou])(ia|ie|io|ua|ue|uo|ea|eo|oa)s?$/.test(d)) return 'É uma palavra esdrúxula aparente: a sílaba tónica vem antes de uma terminação como -ia, -io, -ua ou -eo. Estas palavras são sempre acentuadas.';
    if (n === 1) return 'É uma palavra grave: a sílaba tónica é a penúltima. As graves levam acento quando terminam em -l, -n, -r, -x, -ps, -i(s), -us, -um, -ã(s), -ão(s) ou ditongo.';
    return 'É uma palavra esdrúxula: a sílaba tónica é a antepenúltima. Todas as esdrúxulas são acentuadas.';
  }
  const mascara = (e, s) => { // mostra a solução com as letras que mudam tapadas
    if (/\s/.test(s) !== /\s/.test(e)) return '';
    let a = 0, b = 0; const x = baixa(e), y = baixa(s);
    while (a < x.length && a < y.length && x[a] === y[a]) a++;
    while (b < x.length - a && b < y.length - a && x[x.length - 1 - b] === y[y.length - 1 - b]) b++;
    const meio = y.length - a - b;
    if (y.length <= 3 && meio >= y.length - 1) return '';
    return meio > 0 ? s.slice(0, a) + '▢'.repeat(meio) + s.slice(y.length - b) : '';
  };

  const comp = (e, s) => mascara(e, s) ? 'Completa: ' + mascara(e, s) : 'Lê a palavra em voz alta: a vogal é forte.';

  // ---------- sugestões
  const TROCAS = [['ch', 'x'], ['x', 'ch'], ['ss', 'ç'], ['ç', 'ss'], ['s', 'c'], ['c', 's'], ['c', 'ss'], ['ss', 'c'], ['s', 'ss'], ['ss', 's'], ['s', 'z'], ['z', 's'], ['sc', 'c'], ['c', 'sc'], ['s', 'sc'], ['ss', 'sc'], ['sç', 'ç'], ['s', 'ç'], ['ç', 'c'], ['c', 'ç'], ['x', 'ss'], ['ss', 'x'], ['s', 'x'], ['x', 's'], ['z', 'x'], ['x', 'z'], ['g', 'j'], ['j', 'g'], ['r', 'rr'], ['rr', 'r'], ['n', 'm'], ['m', 'n'], ['o', 'u'], ['u', 'o'], ['ou', 'o'], ['o', 'ou'], ['e', 'i'], ['i', 'e'], ['ei', 'e'], ['e', 'ei'], ['ão', 'am'], ['am', 'ão'], ['lh', 'li'], ['li', 'lh'], ['nh', 'ni'], ['g', 'gu'], ['q', 'c'], ['c', 'qu'], ['k', 'qu'], ['k', 'c'], ['cu', 'qu'], ['w', 'u'], ['y', 'i'], ['ü', 'u'], ['io', 'iu'], ['iu', 'io'], ['s', 'xc'], ['ss', 'xc'], ['x', 'xc'], ['en', 'an'], ['en', 'in'], ['in', 'en'], ['em', 'im'], ['im', 'em'], ['z', 'zz'], ['ao', 'ão'], ['oes', 'ões'], ['cao', 'ção'], ['coes', 'ções'], ['çao', 'ção'], ['s', 'z']];
  const PAR = { a: 'áâãà', e: 'éê', i: 'í', o: 'óôõ', u: 'ú', c: 'ç' };
  const real = w => conhecida(w);
  function varAcento(w) { // mesma palavra com outros acentos
    const b = semAc(baixa(w)), out = new Set(); if (b !== w) out.add(b);
    for (let i = 0; i < b.length; i++) for (const x of PAR[b[i]] || '') {
      const s = b.slice(0, i) + x + b.slice(i + 1); out.add(s);
      if (x === 'ç' || /[ãõ]/.test(x)) for (let j = 0; j < b.length; j++) if (j !== i) for (const y of PAR[b[j]] || '') out.add(s.slice(0, j) + y + s.slice(j + 1));
    }
    if (/ç/.test(w)) for (const s of [...out]) { const i = baixa(w).indexOf('ç'); out.add(s.slice(0, i) + 'ç' + s.slice(i + 1)); }
    out.delete(baixa(w)); return [...out];
  }
  const peso = w => rank.has(w) ? rank.get(w) : 20000 + (analisa(w).some(a => a.lem === w) ? 0 : 3000);
  function dist(a, b) { const m = [...Array(a.length + 1)].map((_, i) => [i]); for (let j = 0; j <= b.length; j++) m[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) m[i][j] = Math.min(m[i][j], m[i - 2][j - 2] + 1); } return m[a.length][b.length]; }
  const memoS = new Map();
  function sugere(w) { // [{s, porque}] por ordem de plausibilidade
    const m = baixa(w); if (memoS.has(m)) return memoS.get(m);
    const res = new Map(), add = (s, p, extra) => { if (s !== m && s.length > 1 && !res.has(s) && real(s)) res.set(s, { s, p, v: peso(s) + extra + (p === 'ed' && s[0] !== m[0] ? 6000 : 0) - (p === 'ed' && s.length > m.length && semAc(s).replace(/[aeiou]/g, '') === semAc(m).replace(/[aeiou]/g, '') ? 5000 : p === 'ed' && s.length > m.length ? 1500 : 0) }); };
    varAcento(m).forEach(s => add(s, 'ac', -30000));
    for (const z of m.matchAll(/[cp](?=[cçt])/g)) add(m.slice(0, z.index) + m.slice(z.index + 1), 'tr', -60000);
    if (/[cp][cçt]/.test(m)) varAcento(m.replace(/[cp](?=[cçt])/, '')).forEach(s => add(s, 'tr', -20000));
    const c1 = new Set();
    if (/^[aeiouáéíóúâêô]/.test(m)) c1.add('h' + m); if (m[0] === 'h') c1.add(m.slice(1));
    for (const [a, b] of TROCAS) for (let i = m.indexOf(a); i >= 0; i = m.indexOf(a, i + 1)) c1.add(m.slice(0, i) + b + m.slice(i + a.length));
    c1.forEach(s => add(s, 'tr', -15000));
    if (m.length > 3) {
      if (!res.size) c1.forEach(x => varAcento(x).forEach(s => add(s, 'tr', -5000)));
      if (![...res.values()].some(r => r.v < 0) && m.length < 22) {
        const L = 'aeisrontcdmulpgvbfhçqzjxáãéíóêúâõô';
        for (let i = 0; i <= m.length; i++) {
          if (i < m.length) { add(m.slice(0, i) + m.slice(i + 1), 'ed', 0); if (i < m.length - 1) add(m.slice(0, i) + m[i + 1] + m[i] + m.slice(i + 2), 'ed', -8000); }
          for (const l of L) { add(m.slice(0, i) + l + m.slice(i), 'ed', 0); if (i < m.length) add(m.slice(0, i) + l + m.slice(i + 1), 'ed', 0); }
        }
        for (let i = 2; i < m.length - 1; i++) { const a = m.slice(0, i), b = m.slice(i); if (rank.get(a) < 1500 && rank.get(b) < 3000 && exata(a).length && exata(b).length) res.set(a + ' ' + b, { s: a + ' ' + b, p: 'sep', v: 3000 + rank.get(a) + rank.get(b) }); }
      }
      if (!res.size && m.length > 5) for (const f of rank.keys()) if (Math.abs(f.length - m.length) < 2 && f[0] === m[0] && dist(semAc(f), semAc(m)) <= 2) add(f, 'ed', 10000);
    }
    let r = [...res.values()].sort((a, b) => a.v - b.v); { const c = m.match(/-(l?[oa]s?|me|te|se|nos|vos|lhes?)$/); if (c) r = r.filter(q => q.s.endsWith(c[0])); }
    if (!r.length) { memoS.set(m, r); return r; } r = r.filter(q => q.v - r[0].v < 9000).slice(0, 4); memoS.set(m, r); return r;
  }
  function difTroca(e, s) { let a = 0, b = 0; while (a < e.length && e[a] === s[a]) a++; while (b < e.length - a && b < s.length - a && e[e.length - 1 - b] === s[s.length - 1 - b]) b++; return [e.slice(a, e.length - b), s.slice(a, s.length - b), a]; }
  const SIB = /^(s|ss|c|ç|sc|sç|x|xc|z)?$/;
  function explicaPalavra(e, sg) { // {tipo,titulo,explica,pista}
    const x = baixa(e), s = sg.s, sc = z => semAc(z).replace(/ç/g, 'c'), sem = sc(x) === sc(s);
    const pista = mascara(e, s) ? 'Completa: ' + mascara(e, s) : '';
    if (/ /.test(s)) return { tipo: 'orto', titulo: 'Palavras juntas', explica: 'Parece que juntaste duas palavras que se escrevem separadas.', pista };
    if (!sem && [...x.matchAll(/[cp](?=[cçt])/g)].some(z => sc(x.slice(0, z.index) + x.slice(z.index + 1)) === sc(s))) return { tipo: 'orto', titulo: 'Consoante muda', explica: 'Desde o Acordo Ortográfico de 1990, as consoantes «c» e «p» que não se pronunciam deixaram de se escrever (ação, ótimo, projeto).', pista: 'Lê em voz alta: há uma letra que não se ouve.' };
    if (sem && /ç[ãõ]/.test(s) && !/ç/.test(x) && !/[ãõ]/.test(x)) return { tipo: 'acento', titulo: 'Faltam a cedilha e o til', explica: 'O «c» só representa o som /s/ antes de «a» e «o» se tiver cedilha, e o til marca o som nasal: -ção, -ções.', pista };
    const [a, b, pos] = difTroca(x, s);
    if (sem && x.replace(/ç/g, 'c') === s.replace(/ç/g, 'c')) return { tipo: 'orto', titulo: /ç/.test(s) ? 'Falta a cedilha' : 'Cedilha a mais', explica: /ç/.test(s) ? 'Antes de «a», «o» e «u», o «c» lê-se /k/. Para representar o som /s/, precisa de cedilha.' : 'Antes de «e» e «i», o «c» já se lê /s/, por isso nunca leva cedilha.', pista };
    if (sem) {
      if (/mente$/.test(x) && semAc(x) === s) return { tipo: 'acento', titulo: 'Acento a mais', explica: 'Os advérbios terminados em -mente não conservam o acento da palavra de origem (rápido → rapidamente).', pista: 'Retira o acento.' };
      if (/[éó]i|êe|ôo/.test(x) && semAc(x) === s) return { tipo: 'acento', titulo: 'Acento a mais', explica: 'Desde o Acordo Ortográfico de 1990, os ditongos «ei» e «oi» das palavras graves (ideia, joia) e as terminações -eem e -oo (leem, voo) não levam acento.', pista: 'Retira o acento.' };
      if (semAc(x) === s) return { tipo: 'acento', titulo: 'Acento a mais', explica: 'Esta palavra não leva acento gráfico: a posição da sílaba tónica já é a esperada para a sua terminação.', pista: 'Retira o acento.' };
      if (/[êô]/.test(x) && /[éó]/.test(s) && x.replace(/ê/g, 'é').replace(/ô/g, 'ó') === s) return { tipo: 'acento', titulo: 'Tipo de acento', explica: 'Em português europeu, a vogal é aberta e leva acento agudo. A grafia com circunflexo é a brasileira.', pista: 'Troca o circunflexo pelo agudo.' };
      const tem = /[áéíóúâêôãõà]/.test(x);
      return { tipo: 'acento', titulo: tem ? 'Acento incorreto' : /[ãõ]/.test(s) && !/[áéíóúâêô]/.test(s) ? 'Falta o til' : 'Falta o acento', explica: regraAcento(s), pista: pista || 'Lê a palavra em voz alta e procura a sílaba tónica.' };
    }
    const T = (titulo, explica) => ({ tipo: 'orto', titulo, explica, pista });
    if (/^[cp]$/.test(a) && !b && /[çct]/.test(x[pos + 1] || '')) return T('Consoante muda', 'Desde o Acordo Ortográfico de 1990, as consoantes «c» e «p» que não se pronunciam deixaram de se escrever (ação, ótimo, projeto).');
    if (a === '' && b === 'h' && pos === 0) return T('Falta o «h» inicial', 'O «h» inicial não se pronuncia, mas escreve-se por razões de etimologia. Procura palavras da mesma família para o memorizar.');
    if (a === 'h' && b === '' && pos === 0) return T('«H» a mais', 'Esta palavra não se escreve com «h» inicial.');
    if (/n/.test(a) && b === 'm' && /^[pb]/.test(s.slice(pos + 1))) return T('«M» antes de «p» e «b»', 'Antes de «p» e de «b» escreve-se sempre «m», nunca «n».');
    if (a === 'm' && b === 'n') return T('«N» antes de consoante', 'Antes de consoante, só se escreve «m» se essa consoante for «p» ou «b». Nos outros casos escreve-se «n».');
    if (/^(ch|x)$/.test(a) && /^(ch|x)$/.test(b) || (a === 'ch' && b === 'x')) return T('Confusão entre «ch» e «x»', b === 'x' ? 'Aqui o som escreve-se com «x». É o mais frequente depois de ditongo (caixa, peixe), de «en-» (enxada) e de «me-» (mexer).' : 'Aqui o som escreve-se com «ch». Pensa em palavras da mesma família.');
    if (/^[gj]$/.test(a) && /^[gj]$/.test(b)) return T('Confusão entre «g» e «j»', 'Antes de «e» e «i», as letras «g» e «j» têm o mesmo som. É preciso recorrer à família da palavra para escolher.');
    if (/^r?$/.test(a) && /^r?$/.test(b) && /rr/.test(s + x) && a !== b) return T(b ? 'Falta um «r»' : '«R» a mais', 'Entre vogais, o som forte escreve-se «rr» (carro) e o som fraco escreve-se «r» (caro).');
    if (SIB.test(a) && SIB.test(b)) {
      const ts = /ss/.test(s) && !/ss/.test(x);
      if (/ss$|sse/.test(s) && ts) return T('Representação do som /s/', 'Entre vogais, um só «s» lê-se /z/. Para o som /s/, precisas de «ss».');
      if (/z/.test(a + b) || (a === 's' && b === '') ) return T('Confusão entre «s» e «z»', /^(quis|fiz|pus|quer)/.test(s) ? 'As formas dos verbos «querer» e «pôr» escrevem-se com «s»; as do verbo «fazer» com «z».' : 'Entre vogais, «s» e «z» têm o mesmo som. Procura uma palavra da mesma família para decidir.');
      return T('Representação do som /s/', 'O som /s/ pode escrever-se «s», «ss», «c», «ç», «x» ou «sc». Aqui a letra escolhida não é a correta. Procura palavras da mesma família.');
    }
    if (/ão$/.test(x) && /am$/.test(s)) return T('Terminação -am', 'A terminação -ão é do futuro (falarão). Quando a última sílaba não é a tónica, escreve-se -am (falaram).');
    if (/am$/.test(x) && /ão$/.test(s)) return T('Terminação -ão', 'Quando a sílaba tónica é a última, escreve-se -ão. A terminação -am é átona.');
    if (/^[oueiéó]$/.test(a) && /^[oueiéó]$/.test(b)) return T('Troca de vogal', 'Em português europeu, as vogais átonas «e»/«i» e «o»/«u» soam quase iguais. Procura uma palavra da família em que essa sílaba seja tónica.');
    if (/^[kwy]$/.test(a)) return T('Letra incorreta', 'As letras «k», «w» e «y» só se usam em nomes estrangeiros, símbolos e estrangeirismos.');
    if (!a && b) return T('Falta uma letra', 'Parece que falta uma letra nesta palavra. Divide-a em sílabas e lê-a devagar.');
    if (a && !b) return T('Letra a mais', 'Parece que há uma letra a mais. Divide a palavra em sílabas e lê-a devagar.');
    if (a.length === 2 && b === a[1] + a[0]) return T('Letras trocadas', 'Duas letras parecem estar trocadas. Lê a palavra sílaba a sílaba.');
    return T('Palavra mal escrita', 'Esta palavra não consta do dicionário. Divide-a em sílabas e compara com o modo como a pronuncias.');
  }

  // ---------- divisão do texto
  const ABR = /^(sr|sra|srs|dr|dra|prof|ex|exmo|exma|pág|p|séc|n|d|st|av|art|cap|vol|etc|eng|arq|sto|sta|ed|cf|ob|cit)$/i;
  function tokens(t) {
    const re = /(\d+(?:[.,:]\d+)*(?:[ºª%€]|\.º|\.ª)?)|([A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’\-‐][A-Za-zÀ-ÖØ-öø-ÿ]+)*)|(\n+)|([^\S\n]+)|(\.{2,}|…|[^\s])/g;
    const out = []; let m;
    while ((m = re.exec(t))) out.push({ i: m.index, f: re.lastIndex, s: m[0], k: m[1] ? 'n' : m[2] ? 'w' : m[3] ? 'q' : m[4] ? 'e' : 'p' });
    return out;
  }
  function frases(tk) {
    const fs = []; let a = [];
    tk.forEach((x, j) => {
      if (x.k === 'q') { if (a.length) fs.push(a); a = []; return; }
      if (x.k === 'e') return;
      a.push(x);
      if (x.k === 'p' && /^([.?!…]|\.{2,})$/.test(x.s)) {
        const p = tk[j - 1], n = tk[j + 1], n2 = tk[j + 2];
        if (x.s === '.' && p && p.k === 'w' && ABR.test(p.s) && !(n && n.k === 'q') && n2 && !(p.s.toLowerCase() === 'etc' && /^[A-ZÀ-Ý]/.test(n2.s))) return;
        if (x.s === '.' && p && /^[A-Z]$/.test(p.s)) return;
        if (n && n.k === 'p' && /^[.?!…»"”)]$/.test(n.s)) return;
        if (/^(…|\.{2,})$/.test(x.s) && n2 && /^[a-zà-ÿ]/.test(n2.s)) return;
        fs.push(a); a = [];
      } else if (x.k === 'p' && /^[»"”)]$/.test(x.s) && a.length > 1 && /^[.?!…]$/.test(a[a.length - 2].s) && tk[j - 1] === a[a.length - 2]) { const n2 = tk[j + 1] && tk[j + 1].k === 'e' ? tk[j + 2] : tk[j + 1]; if (!n2 || /^[A-ZÀ-Ý—–-]/.test(n2.s)) { fs.push(a); a = []; } }
    });
    if (a.length) fs.push(a); return fs;
  }

  const S = s => new Set(s.split(' '));
  const TEMPO = S('ano anos mês meses dia dias semana semanas hora horas minuto minutos século séculos década décadas tempo tempos segundos instantes bocado');
  const NUM = S('um uma dois duas três quatro cinco seis sete oito nove dez onze doze quinze vinte trinta cem muito muitos muitas pouco poucos poucas alguns algumas vários várias tantos tantas bastante imenso');
  const NUMP = S('dois duas três quatro cinco seis sete oito nove dez onze doze treze catorze quinze vinte trinta quarenta cinquenta cem muitos muitas vários várias alguns algumas poucos poucas tantos tantas');
  const DET = {}; const dt = (g, n, s) => s.split(' ').forEach(w => DET[w] = { g, n });
  dt('m', 's', 'o um ao do no pelo num dum este esse aquele neste nesse naquele deste desse daquele meu teu seu nosso vosso outro algum nenhum todo muito'); dt('m', 'p', 'os uns aos dos nos pelos nuns duns estes esses aqueles nestes nesses naqueles destes desses daqueles meus teus seus nossos vossos outros alguns muitos poucos vários todos dois ambos');
  dt('f', 's', 'uma da na pela numa duma esta essa aquela nesta nessa naquela desta dessa daquela minha tua sua nossa vossa outra alguma nenhuma muita à'); dt('f', 'p', 'as umas das nas pelas numas dumas estas essas aquelas nestas nessas naquelas destas dessas daquelas minhas tuas suas nossas vossas outras algumas muitas poucas várias todas duas ambas às');
  ['muito', 'todo', 'todos', 'todas', 'nos', 'ambos', 'ambas'].forEach(x => delete DET[x]);
  const PES = { eu: ['1', 's'], tu: ['2', 's'], ele: ['3', 's'], ela: ['3', 's'], 'você': ['3', 's'], 'nós': ['1', 'p'], eles: ['3', 'p'], elas: ['3', 'p'], 'vocês': ['3', 'p'] };
  const NOMEP = { '1s': 'eu', '2s': 'tu', '3s': 'ele/ela', '1p': 'nós', '2p': 'vós', '3p': 'eles/elas' };
  const ATRA = S('não nunca jamais ninguém nada nenhum que quem porque quando enquanto onde embora se como já também sempre ainda só talvez todos tudo cujo caso conforme');
  const NOM = S('nc adj a_nc np');
  const fin = a => a.c === 'v' && a.p && !/^(inf|ger|ppa)$/.test(a.t);
  const conc = (a, p, n) => a.p.split('_').includes(p) && a.n === n;

  const MOV2 = /^(fui|foste|fomos|ia|iam|vou|vais|vai|vamos|vão|ir|voltei|voltou|voltar|cheguei|chegar|assisti|assistiu|assistir|graças|devido|relação|relativamente|igual|semelhante|acesso|referência|respeito)$/;
  function rever(texto) {
    const out = [], tk = tokens(texto);
    const E = (i, f, tipo, certo, titulo, explica, pista, sol) => { if (!out.some(o => i < o.f && f > o.i)) out.push({ i, f, tipo, certo, titulo, explica, pista: pista || '', sol: [].concat(sol || []).filter(Boolean), txt: texto.slice(i, f) }); };
    const igualaMai = (o, s) => /^[A-ZÀ-Ý]/.test(o) ? cap(s) : s;

    // --- espaços e sinais
    let m, re;
    re = /([^\s])([ \t]+)([,;:.!?…])(?![.\d])/g; while ((m = re.exec(texto))) if (!/[«("]/.test(m[1])) E(m.index + m[1].length, m.index + m[0].length, 'pont', true, 'Espaço a mais antes do sinal', 'O sinal de pontuação escreve-se logo a seguir à palavra. O espaço vem depois dele.', 'Apaga o espaço antes de «' + m[3] + '».', m[3]);
    re = /([A-Za-zÀ-ÿ»")])([,;:!?…]|\.)([A-Za-zÀ-ÿ«"])/g; while ((m = re.exec(texto))) { const pre = texto.slice(0, m.index + 1).match(/[^\s]*$/)[0], pos = texto.slice(m.index + 2).match(/^[^\s]*/)[0]; if (/[@\/]|www|http/.test(pre + pos) || (m[2] === '.' && (/^(pt|com|org|net|eu|html?)\b/i.test(pos) || pre.length === 1 || /^[A-Z]\b/.test(pos))) || /[»")]/.test(m[3])  || (/["«]/.test(m[3]) && /[»"]/.test(m[1])) || (m[3] === '"' )) continue; E(m.index + 1, m.index + 2, 'pont', true, 'Falta um espaço', 'Depois de um sinal de pontuação, deixa-se um espaço antes da palavra seguinte.', 'Acrescenta um espaço depois de «' + m[2] + '».', m[2] + ' '); }
    re = /([,;:])\s*([,;:.])/g; while ((m = re.exec(texto))) E(m.index, m.index + m[0].length, 'pont', true, 'Sinais repetidos', 'Dois destes sinais de pontuação não se usam seguidos. Escolhe só um.', 'Qual dos dois faz sentido aqui?', [m[1], m[2]]);
    re = /\.{2,}/g; while ((m = re.exec(texto))) if (m[0].length !== 3) E(m.index, m.index + m[0].length, 'pont', true, 'Reticências', 'As reticências têm sempre três pontos. Se a frase terminou, basta um ponto final.', 'Conta os pontos.', ['…', '.']);
    re = /([!?])\1+/g; while ((m = re.exec(texto))) E(m.index, m.index + m[0].length, 'pont', false, 'Sinal repetido', 'Num texto de exame, usa-se um só ponto de exclamação ou de interrogação.', 'Deixa apenas um sinal.', m[1]);
    re = /(^|\n)[ \t]*-+[ \t]*(?=[A-Za-zÀ-ÿ])/g; while ((m = re.exec(texto))) { const a = m.index + m[1].length; E(a, m.index + m[0].length, 'pont', false, 'Travessão no diálogo', 'Se é a fala de uma personagem, introduz-se com travessão (—) e não com hífen (-).', 'Hífen e travessão têm tamanhos diferentes.', '— '); }
    for (const [ab, fe] of [['(', ')'], ['«', '»'], ['“', '”']]) { const pil = []; for (let j = 0; j < texto.length; j++) { if (texto[j] === ab) pil.push(j); else if (texto[j] === fe) { if (pil.length) pil.pop(); else if (fe !== ')' || !/(^|\s)[a-z\d]$/.test(texto.slice(Math.max(0, j - 2), j))) E(j, j + 1, 'pont', true, 'Sinal por abrir', 'Fechaste com «' + fe + '», mas falta o sinal que abre.', 'Onde começa a citação ou o comentário?', ''); } } pil.forEach(j => E(j, j + 1, 'pont', true, 'Sinal por fechar', 'Abriste com «' + ab + '», mas falta o sinal que fecha.', 'Onde termina a citação ou o comentário?', '')); }
    { const q = [...texto.matchAll(/"/g)]; if (q.length % 2) { const l = q[q.length - 1].index; E(l, l + 1, 'pont', true, 'Aspas incompletas', 'As aspas usam-se aos pares: umas abrem e outras fecham.', 'Procura onde falta o par.', ''); } }

    for (const fr of frases(tk)) {
      const w = fr.map(x => baixa(x.s)), N = fr.length, pal = fr.filter(x => x.k === 'w'), W = j => j >= 0 && j < N ? w[j] : '', K = j => j >= 0 && j < N ? fr[j].k : '';
      const an = fr.map(x => x.k === 'w' ? analisa(x.s) : []), ult = fr[N - 1];
      const P0 = fr.findIndex(x => x.k === 'w' || x.k === 'n');
      if (P0 < 0) continue;
      const er = (a, b, ...r) => E(fr[a].i, fr[b].f, ...r);
      const interrog = ult.s === '?' || fr.some(x => x.s === '?');
      const soV = j => an[j] && an[j].length > 0 && an[j].every(a => a.c === 'v');
      const temN = j => an[j] && an[j].some(a => NOM.has(a.c));
      const temF = j => an[j] && an[j].some(fin);
      const inic = j => j === P0 || (K(j - 1) === 'p' && !/^[)»"”]$/.test(W(j - 1)));
      const muitoCaps = pal.length > 1 && pal.every(x => x.s === x.s.toUpperCase());

      // --- maiúsculas
      const p0 = fr[P0];
      if (p0.k === 'w' && /^[a-zà-ÿ]/.test(p0.s)) { const antes = texto.slice(0, fr[0].i).trimEnd().slice(-1); if (!antes || /[.?!]/.test(antes) || (/\n/.test(texto.slice(0, fr[0].i).slice(-2)) && !/[,;:]/.test(antes))) if (!/^[…—–]$/.test(fr[0].s) && !(/["”»]/.test(antes))) { const fx = !conhecida(p0.s); if (!fx) er(P0, P0, 'orto', true, 'Falta a maiúscula', 'Todas as frases começam com letra maiúscula.', 'Muda a primeira letra.', cap(p0.s)); } }
      for (let j = 0; j < N; j++) {
        const x = fr[j]; if (x.k !== 'w') continue; const o = x.s, l = w[j], a = W(j - 1), d = W(j + 1);
        const r = (s) => igualaMai(o, s);
        if (muitoCaps) continue;

        // --- meses e dias
        if (o !== l && j !== P0 && !inic(j) && /^(janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)$/.test(l) && /^(de|em|a|do|no|desde|até|este|\d+)$/.test(a) && !/^\d+$/.test(W(j - 2)) + 0 >= 0 && a !== 'do' && !(a === 'de' && /^25$|^5$|^1$/.test(W(j - 2)))) { er(j, j, 'orto', true, 'Maiúscula a mais', 'Desde o Acordo Ortográfico de 1990, os nomes dos meses escrevem-se com minúscula.', 'Muda a primeira letra.', l); continue; }
        if (o !== l && j !== P0 && !inic(j) && /^(segunda|terça|quarta|quinta|sexta)-feira$/.test(l)) { er(j, j, 'orto', true, 'Maiúscula a mais', 'Os nomes dos dias da semana escrevem-se com minúscula.', 'Muda a primeira letra.', l); continue; }

        // --- repetição
        if (l === d && fr[j + 1] && /^\s+$/.test(texto.slice(x.f, fr[j + 1].i)) && !/^(e|se|nos|muito|tão|não|sim|já|quase|logo|devagar|bem|vos|para)$/.test(l) && o === fr[j + 1].s) { er(j, j + 1, 'orto', true, 'Palavra repetida', 'Escreveste a mesma palavra duas vezes seguidas.', 'Apaga uma delas.', o); continue; }

        // --- abreviaturas de mensagens
        if (SMS[l] !== undefined && o === l && W(j + 1) !== '.' && !/[º°ª\d\/)\-]/.test(texto[x.f] || ' ') && (j === P0 || !/[\d\/(\-]/.test(texto[x.i - 1]))) { er(j, j, 'orto', true, 'Linguagem de mensagens', SMS[l] ? 'Este registo é próprio das mensagens. Num texto de exame, escreve a palavra por extenso e em registo corrente ou cuidado.' : 'Este registo é próprio das mensagens e não se usa num texto de exame.', 'Que palavra dirias em voz alta a um professor?', SMS[l]); continue; }
        if (FIXOS[l] && !(l === 'ha' && o === 'HA')) { const z = FIXOS[l]; if (z.ac) { if (/[«“"][^»”"]*$/.test(texto.slice(fr[0].i, x.i)) || (o !== l && j !== P0)) continue; er(j, j, 'acento', true, /[ãõ]/.test(z.sol[0]) ? 'Falta o til' : 'Falta o acento', regraAcento(z.sol[0]), comp(o, z.sol[0]), r(z.sol[0])); } else if (l === 'á' || l === 'ás') { const t = l === 'á' && (TEMPO.has(W(j + 2)) || TEMPO.has(d)); er(j, j, 'acento', true, 'Acento incorreto', z.ex, z.pi, (t ? ['há'] : z.sol).map(r)); } else er(j, j, /acento/i.test(z.pi) ? 'acento' : 'orto', true, /irregular|Conjuga|conjuga/.test(z.ex + z.pi) ? 'Forma verbal incorreta' : 'Erro frequente', z.ex, z.pi, z.sol.map(r)); continue; }

        // --- hífen indevido: fala-mos, fizes-te, comes-te
        if (/-mos$/.test(l)) { const u = l.replace(/-mos$/, 'mos'), v = [u].concat(varAcento(u)).find(z => verbo(z).some(q => q.p === '1' && q.n === 'p')); if (v) { er(j, j, 'gram', true, 'Hífen a mais', 'A terminação -mos faz parte do verbo (1.ª pessoa do plural). O hífen só separa pronomes, e «-mos» não é aqui um pronome.', 'Junta a terminação ao verbo.', r(v)); continue; } }
        if (/-te$/.test(l)) { const b = l.slice(0, -3), u = b + 'te'; if (verbo(u).some(q => q.p === '2' && q.n === 's' && q.t === 'pp')) { const du = verbo(b).length > 0; if (!du || W(j - 1) === 'tu') { er(j, j, 'gram', true, 'Hífen a mais', 'A terminação -ste faz parte do verbo no pretérito perfeito (tu fizeste). O hífen só se usa quando «te» é um pronome.', 'Põe a frase na negativa. Se disseres «não ' + u + '», é uma só palavra.', r(u)); } else er(j, j, 'gram', false, 'Confirma o hífen', 'Com hífen, «te» é um pronome (lavas-te = lavas a ti próprio). Se queres falar de uma ação passada feita por «tu», escreve tudo junto.', 'Põe a frase na negativa: «não te ' + b + '» ou «não ' + u + '»?', r(u)); continue; } }
        if (/-se$/.test(l) && !/^ss/.test(l)) { const b = l.slice(0, -3), u = b + 'sse'; if (verbo(u).some(q => q.t === 'pic')) { let q = j - 1, ok = false; for (; q >= 0 && K(q) !== 'p' && j - q < 6; q--) if (/^(se|embora|caso|oxalá|talvez)$/.test(w[q]) || (w[q] === 'que' && /^(se|para|queria|gostava|gostaria|esperava|pediu)$/.test(W(q - 1)))) { ok = true; break; } if (ok) { er(j, j, 'gram', true, '«-se» ou «-sse»?', 'Aqui o verbo está no pretérito imperfeito do conjuntivo (hipótese ou desejo), cuja terminação é -sse, numa só palavra.', 'Troca o sujeito por «nós». Se disseres «' + u.replace(/a(sse)$/, 'á$1').replace(/e(sse)$/, 'ê$1').replace(/i(sse)$/, 'í$1').replace(/sse$/, 'ssemos') + '», é uma só palavra.', r(u)); continue; } } }

        // --- palavra desconhecida
        if (!conhecida(o)) {
          const nome = /^[A-ZÀ-Ý]/.test(o) && j !== P0;
          if (/^[A-ZÀ-Ý]{2,}s?$/.test(o)) continue;
          const sg = sugere(o).slice();
          if (exata(cap(l)).length && o === l) { er(j, j, 'orto', true, 'Falta a maiúscula', 'É um nome próprio: escreve-se com inicial maiúscula.', 'Muda a primeira letra.', cap(l)); continue; }
          if (o !== l) { const c = varAcento(l).map(cap).find(z => exata(z).length); if (c && !(sg[0] && sg[0].v < -20000)) { er(j, j, 'acento', false, 'Nome próprio sem acento?', 'Os nomes próprios seguem as mesmas regras de acentuação. ' + regraAcento(c), comp(o, c), c); continue; } }
          if (o !== l && l.length > 3 && !/-/.test(l)) { // gralha num nome próprio conhecido
            let c = ''; const L = 'aeisrontcdmulpgvbfhqzjxáãéíóêç', t = z => { if (!c && z[0] === l[0] && z !== l && (LUG.has(z) || rank.get(z) < 5000 && exata(cap(z)).some(y => y.c === 'np') && !exata(z).length)) c = cap(z); };
            for (let i = 1; i <= l.length && !c; i++) { if (i < l.length - 1) t(l.slice(0, i) + l[i + 1] + l[i] + l.slice(i + 2)); for (const y of L) { t(l.slice(0, i) + y + l.slice(i)); } }
            if (c) { er(j, j, 'orto', false, 'Nome próprio mal escrito?', 'Este nome é muito parecido com outro mais conhecido. Confirma se escreveste todas as letras.', comp(o, c), c); continue; }
          }
          if (nome) { const forte = sg[0] && sg[0].p === 'ac' && exata(cap(sg[0].s)).length && !exata(sg[0].s).length; if (forte) { const z = explicaPalavra(o, sg[0]); er(j, j, z.tipo, false, z.titulo, z.explica, z.pista, cap(sg[0].s)); } continue; }
          if (!sg.length || (sg[0].v > 26000 && l.length < 5)) { er(j, j, 'orto', false, 'Palavra desconhecida', 'Esta palavra não está no dicionário da aplicação. Pode estar mal escrita, ser um estrangeirismo ou ser um termo pouco comum.', 'Confirma num dicionário, por exemplo na Infopédia ou no Priberam.', ''); continue; }
          // concordância com o determinante anterior ajuda a escolher
          const D0 = DET[a]; if (D0 && sg.length > 1) { const k = sg.findIndex(q => analisa(q.s).some(z => NOM.has(z.c) && (!z.g || z.g === D0.g) && (!z.n || z.n === D0.n))); if (k > 0 && sg[k].v - sg[0].v < 9000) sg.unshift(sg.splice(k, 1)[0]); }
          if (/^(eu|tu|ele|ela|que|não|se)$/.test(a) && sg.length > 1) { const k = sg.findIndex(q => verbo(q.s).some(fin)); if (k > 0) sg.unshift(sg.splice(k, 1)[0]); }
          const z = explicaPalavra(o, sg[0]);
          const cit = /[«“"][^»”"]*$/.test(texto.slice(fr[0].i, x.i)), certo = !cit && (!/['’\-]/.test(l) || sg[0].p === 'ac' && new RegExp('-' + CLIT + '$|-l[oa]s?$').test(l)) && (peso(sg[0].s) < 20000 || sg[0].p !== 'ed') && !(j === P0 && o !== l && sg[0].p === 'ed') && (z.titulo !== 'Palavra mal escrita' || o === l && peso(sg[0].s) < 3000);
          er(j, j, certo || sg[0].p === 'ac' ? z.tipo : 'orto', certo, z.titulo, z.explica, z.pista, sg.slice(0, 3).map(q => r(q.s))); continue;
        }

        // --- pares que só se distinguem pelo acento: decide a função da palavra na frase
        if (o === l || inic(j)) {
          const ac = (sol, certo, ex, pi) => { er(j, j, 'acento', certo, '«' + cap(l) + '» ou «' + sol + '»?', ex, pi, r(sol)); return true; };
          const VF = /^(é|és|são|sou|somos|era|eram|foi|foram|está|estão|estava|tem|têm|há|vai|vão|fica|vejo|disse|deu)$/, verbo1 = k => k !== j && (soV(k) && temF(k) || VF.test(W(k)));
          const outroV = fr.some((z, k) => verbo1(k)), antesV = fr.slice(0, j).some((z, k) => verbo1(k));
          const dA = DET[a] || (a === 'a' ? { g: 'f', n: 's' } : null), dB = DET[W(j - 2)] || (W(j - 2) === 'a' ? { g: 'f', n: 's' } : null);
          const clit = /^[oa]s?$/.test(a) && /^(que|não|se|eu|tu|ele|ela|nós|já|também|quem|nunca)$/.test(W(j - 2));
          const lugN = (dA && !clit) || (dB && an[j - 1] && an[j - 1].length && an[j - 1].every(z => z.c === 'adj')); // lugar de nome
          const suj = /^(eu|tu|ele|ela|nós|você|quem|não|me|te|se|lhe)$/.test(a) || clit || (dB && an[j - 1] && an[j - 1].some(z => /nc$/.test(z.c)) && !antesV) || (fr[j - 1] && /^[A-ZÀ-Ý]/.test(fr[j - 1].s) && K(j - 1) === 'w' && j - 1 > P0 - 1 && !DET[a] && !antesV && !/^(a|o|em|no|na|de)$/.test(a));
          const obj = K(j + 1) === 'w' && (DET[d] || /^(a|as|o|os|à|às|em|para|com|de|muito|sempre|bem|mal|cedo|tarde|devagar|depressa)$/.test(d) || temN(j + 1));
          let ok = false;
          if ((l === 'avó' || l === 'avô') && dA && !/^(à)$/.test('')) { if (l === 'avó' && dA.g === 'm') ok = ac('avô', true, 'O circunflexo marca a vogal fechada: o avô. O acento agudo marca a vogal aberta: a avó.', 'O determinante é masculino ou feminino?'); else if (l === 'avô' && dA.g === 'f') ok = ac('avó', true, 'O acento agudo marca a vogal aberta: a avó. O circunflexo marca a vogal fechada: o avô.', 'O determinante é masculino ou feminino?'); }
          else if (l === 'país' && dA && dA.n === 'p') ok = ac('pais', true, '«Pais» é o plural de «pai» e não leva acento. «País» é uma nação.', 'O determinante está no singular ou no plural?');
          else if (l === 'saia' || l === 'caia') { if (!lugN && !/^(que|talvez|não|nunca|embora|caso|se|oxalá|de)$/.test(a) && !(j === P0) && !/^(que|embora|caso)$/.test(W(j - 2)) && (W(j - 1) === ',' || suj || /^(e|também|já|sempre)$/.test(a))) ok = ac(l === 'saia' ? 'saía' : 'caía', true, 'No pretérito imperfeito, o «i» é tónico e forma hiato (sa-í-a, ca-í-a), por isso leva acento.' + (l === 'saia' ? ' «Saia» é a peça de roupa ou o presente do conjuntivo.' : ''), 'É uma ação que se repetia ou durava no passado?'); }
          else if (l === 'saía' && lugN) ok = ac('saia', true, '«Saia» (peça de roupa) não leva acento. «Saía» é uma forma do verbo «sair».', 'É um nome ou um verbo?');
          else if (l === 'seria') { if (an[j - 1] && an[j - 1].some(z => /nc$/.test(z.c) && z.g === 'f') && /^([.,;!?]|e)$/.test(d) && antesV || /^(muito|mais|tão|bastante|pouco|é|era|foi|está|ficou|parece|estava)$/.test(a)) ok = ac('séria', true, '«Séria» é o adjetivo (feminino de «sério») e leva acento. «Seria» é uma forma do verbo «ser».', 'Troca por «divertida». Se fizer sentido, é o adjetivo.'); }
          else if (l === 'secretaria' && (/^(cima|debaixo|frente|lado|gaveta|gavetas|atrás)$/.test(W(j - 2)) && /^d/.test(a) || /^(atendeu|disse|respondeu|telefonou|chegou|perguntou|explicou|escreveu|sorriu|trabalha|pediu|marcou|ligou|entregou)$/.test(d) || /^(minha|tua|sua)$/.test(a))) ok = ac('secretária', true, '«Secretária» é a pessoa ou o móvel e leva acento. «Secretaria» é o serviço onde se tratam documentos.', 'É uma pessoa, um móvel ou um serviço?');
          else if (l === 'secretária' && (/^(à|na)$/.test(a) && /^(da|de|do)$/.test(d) && /^(escola|colégio|agrupamento|faculdade|câmara|junta|universidade)$/.test(W(j + 2)))) ok = ac('secretaria', false, '«Secretaria» é o serviço onde se tratam documentos. «Secretária», com acento, é a pessoa ou o móvel.', 'É uma pessoa, um móvel ou um serviço?');
          else if (l === 'pôde' && fr.some(z => /^(hoje|agora|amanhã|sempre|nunca|atualmente)$/i.test(z.s)) && !fr.some(z => /^ontem$/i.test(z.s))) ok = ac('pode', false, '«Pôde», com acento, é do pretérito perfeito (ontem ele pôde). «Pode» é do presente (hoje ele pode).', 'A ação é presente ou passada?');
          else if (l === 'pôr' && /^(passo|passa|passei|passou|passámos|passaram|passar|passava|lutei|lutou|lutar|lutamos|obrigado|obrigada|feito|feita|escrito|escrita|composto|composta|troquei|trocar|esperei|esperou|esperar|apaixonado|apaixonada|votei|interessado|interessada|conhecido|conhecida|responsável|andei|andou|começou|começar|chamou|perguntou|tudo|um|uma|dez)$/.test(a) && K(j + 1) === 'w') ok = ac('por', true, '«Por» é uma preposição e não leva acento. «Pôr», com acento, é o verbo (= colocar).', 'Troca por «colocar». Se não fizer sentido, é a preposição.');
          else if (l === 'por' && /^(a|o|as|os|em|tudo|isto|isso|água|sal|açúcar)$/.test(d) && (/^(vou|vais|vai|vamos|vão|quero|queres|consigo|posso|podes|pode|deves|devo|ia)$/.test(a) || a === 'de' && /^(tenho|tens|tem|temos|têm|tinha|tive|teve|gosto|gosta|hei|acabei|acabou|antes|depois|vez|preciso|precisas)$/.test(W(j - 2)) || a === 'para' && !/^(isso|isto)$/.test(d))) ok = ac('pôr', true, 'O verbo «pôr» leva acento circunflexo para se distinguir da preposição «por».', 'Troca por «colocar». Se fizer sentido, leva acento.');
          else if (l === 'más' && !(an[j - 1] && an[j - 1].some(z => /nc$/.test(z.c) && z.n !== 's')) && !/^(as|umas|muito|são|foram|eram|tão|mais|estas|essas|das|nas|de|ervas|ser|pessoas)$/.test(a) && !(an[j + 1] && an[j + 1].every(z => z.c === 'nc' && z.g === 'f' && z.n === 'p') && an[j + 1].length)) ok = ac('mas', true, '«Mas» é uma conjunção que indica oposição (= porém) e não leva acento. «Más» é o plural de «má».', 'Troca por «porém». Se fizer sentido, não leva acento.');
          else if (l === 'mas' && /^[.!?]$/.test(d) && an[j - 1] && an[j - 1].some(z => /nc$/.test(z.c))) ok = ac('más', true, '«Más» é o feminino plural de «mau» e leva acento. «Mas» indica oposição (= porém).', 'Troca por «boas». Se fizer sentido, leva acento.');
          else if (l === 'sé' && inic(j) && (d === 'não' || PES[d] || temF(j + 1))) ok = ac('se', true, '«Se» introduz uma condição e não leva acento. «Sé» é uma igreja.', 'Troca por «caso».');
          else if (l === 'mas' && dB && dB.g === 'f' && dB.n === 'p' && j - 2 === P0 && an[j - 1] && an[j - 1].some(z => /nc$/.test(z.c) && z.n !== 's') && temF(W(j + 1) === 'não' ? j + 2 : j + 1)) ok = ac('más', true, '«Más» é o feminino plural de «mau» e leva acento. «Mas» indica oposição (= porém).', 'Troca por «boas». Se fizer sentido, leva acento.');
          else if (l === 'porque' && (j === N - 2 || /^[.!;]$/.test(d)) && a !== 'é') ok = ac('porquê', true, 'Sozinho ou no fim da frase, «porquê» é tónico e leva acento circunflexo.', 'Vem alguma coisa a seguir?');
          else if (l === 'quê' && K(j + 1) === 'w' && !/^(o|um|porque|de|com|em|a|quê|nem|sei|sabe)$/.test(a) && !/^(e|ou|mas)$/.test(d)) ok = ac('que', true, '«Que» só leva acento quando está no fim da frase, sozinho ou quando é um nome (um quê).', 'Vem alguma coisa a seguir?');
          else if (l === 'de' && /^(me|te|lhe|lhes|nos)$/.test(a) && /^(o|a|os|as|um|uma|mais|algum|alguma|sorte|força|razão|tempo)$/.test(d) && fr.slice(0, j).some(z => /^(que|talvez|caso|embora|não)$/i.test(z.s))) ok = ac('dê', true, '«Dê» é uma forma do verbo «dar» e leva acento circunflexo para se distinguir da preposição «de».', 'Troca por «ofereça». Se fizer sentido, leva acento.');
          else if (l === 'dê' && K(j - 1) === 'w' && !/^(que|me|te|se|lhe|lhes|nos|vos|o|a|ele|ela|não|nunca|você|talvez|também|quem|caso|embora|já)$/.test(a) && !(fr.slice(Math.max(0, j - 5), j).some(z => /^(que|talvez|embora|caso)$/i.test(z.s)) && !/^(é|foi|gosto|gosta|esqueças|lembro|longe|perto|cheio|antes|depois|preciso|tenho|copo|casa)$/.test(a))) ok = ac('de', true, '«De» é uma preposição e não leva acento. «Dê» é uma forma do verbo «dar».', 'Troca por «ofereça». Se não fizer sentido, não leva acento.');
          else if (l === 'a' && inic(j) && /^(muita|muitas|muitos|pouca|poucas|poucos|vários|várias|alguém|imensa|imensas|imensos|bastantes?|tanta|tantas)$/.test(d) && !outroV && !/^(metros|quilómetros|passos|centímetros)$/.test(W(j + 2)) && !TEMPO.has(W(j + 2))) ok = ac('há', true, 'Falta um verbo nesta frase. «Há», do verbo «haver», significa «existe» ou «existem».', 'Troca por «existe» ou «existem».');
          else if ((l === 'às' || l === 'à') && an[j - 1] && soV(j - 1) && an[j - 1].some(z => z.c === 'v' && /^(comprar|comer|ler|abrir|adorar|apanhar|lavar|conhecer|amar|perder|visitar|arrumar|colher|partir|vestir|guardar)$/.test(z.lem)) && an[j + 1] && an[j + 1].some(z => /nc$/.test(z.c) && z.g === 'f') && !/^(vez|vezes|horas|escondidas|tarde|noite|pressa|vontade|mesa|sombra|mão|máquina|janela|porta|beira|frente|chegada|saída|escuras|primeira|segunda|força|sexta|quarta|terça|quinta|sua|minha|mãe|avó)$/.test(d) && (l === 'às' ? /s$/ : /[^s]$/).test(d)) ok = ac(l.replace('à', 'a'), true, 'Quem compra, compra alguma coisa: aqui não há a preposição «a», só o artigo «' + l.replace('à', 'a') + '», que não leva acento.', 'Troca por um nome masculino. Se disseres «o» ou «os», não leva acento.');
          else if (l === 'está' && (j === P0 || !/^(ele|ela|isto|isso|não|já|também|que|quem|onde|como|quando|se)$/.test(a)) && an[j + 1] && an[j + 1].length && an[j + 1].some(z => z.c === 'nc' && z.g === 'f' && z.n !== 'p') && !an[j + 1].some(z => z.c === 'adj' || z.t === 'ger' || z.t === 'ppa') && verbo1(j + 2)) ok = ac('esta', true, '«Esta» acompanha um nome (esta casa) e não leva acento. «Está» é uma forma do verbo «estar».', 'Troca por «aquela». Se fizer sentido, não leva acento.');
          else if (l === 'da' && !outroV && dB && an[j - 1] && an[j - 1].some(z => /nc$/.test(z.c)) && temN(j + 1) && /^(à|às|ao|aos|a)$/.test(W(j + 2))) ok = ac('dá', true, 'Falta um verbo nesta frase. «Dá» é uma forma do verbo «dar» e leva acento.', 'Troca por «oferece».');
          else if (l === 'é' && W(j - 2) === 'é' && [j - 1, j + 1].every(k => an[k] && an[k].some(z => z.c === 'adj'))) ok = ac('e', true, '«E» é uma conjunção: aqui junta duas características. «É» é uma forma do verbo «ser».', 'Troca por «era». Se não fizer sentido, não leva acento.');
          else if (l === 'é') { let k = j + 1; while (DET[W(k)] || W(k) === 'a') k++; if (k > j && !antesV && K(k) === 'w' && !/^(que)$/.test(d) && (temN(k) || /^[A-ZÀ-Ý]/.test(fr[k].s)) && an[k + 1] && an[k + 1].length && soV(k + 1) && an[k + 1].filter(z => fin(z) && z.t !== 'i').length && an[k + 1].filter(z => fin(z) && z.t !== 'i').every(z => z.n === 'p')) ok = ac('e', true, '«E» é uma conjunção: aqui junta dois sujeitos, por isso o verbo está no plural. «É» é uma forma do verbo «ser».', 'Troca por «era». Se não fizer sentido, não leva acento.'); }
          else if (/amos$/.test(l) && soV(j) && an[j].some(z => z.t === 'p') && !an[j].some(z => z.t === 'pp') && verbo(l.replace(/amos$/, 'ámos')).some(z => z.t === 'pp') && !/^(vamos|estamos)$/.test(l) && fr.some((z, k) => k !== j && soV(k) && an[k].every(y => y.t === 'pp' || y.t === 'pmp') || /^(fomos|foi|fui|estava|estávamos|tínhamos|passado|passada)$/i.test(z.s)) && !fr.some(z => /^(hoje|agora|sempre|amanhã|é|são|está)$/i.test(z.s))) ok = ac(l.replace(/amos$/, 'ámos'), false, 'Nos verbos em -ar, a 1.ª pessoa do plural do pretérito perfeito leva acento (ontem falámos), para se distinguir do presente (hoje falamos). O resto da frase está no passado.', 'A ação já aconteceu ou acontece agora?');
          else if (l.length > 3 && !/-/.test(l) && !/^(esta|estas|seria|continua|para)$/.test(l) && an[j].length) {
            if (!/[áéíóúâêô]/.test(l) && lugN && !an[j].some(z => NOM.has(z.c) || z.t === 'ppa' || z.t === 'inf')) { const v = varAcento(l).filter(z => !/[ãõ]/.test(z) && exata(z).some(y => /nc$/.test(y.c) && (!dA || (!y.g || y.g === dA.g) && (!y.n || y.n === dA.n)))).sort((y, z) => peso(y) - peso(z))[0]; if (v) ok = ac(v, true, regraAcento(v) + ' Sem acento, «' + l + '» é uma forma verbal.', comp(o, v)); }
            else if (/[áéíóúâêô]/.test(l) && !lugN && suj && obj && (DET[d] || /^(a|o|as|os)$/.test(d) || !clit && !/^(para|de|com|em)$/.test(d) && !(an[j + 1] || []).some(z => z.c === 'v' || z.c === 'adj') || /^(eu|tu|ele|ela)$/.test(a)) && !outroV && !an[j].some(z => z.c === 'v')) { const b = semAc(l), vb = exata(b).filter(fin); if (vb.length && !exata(b).some(z => NOM.has(z.c) && z.c !== 'adj' && l !== 'bebé')) ok = ac(b, true, 'Falta um verbo nesta frase. Com acento, «' + l + '» é um nome ou um adjetivo. O verbo tem a penúltima sílaba tónica e não leva acento.', 'É uma ação ou o nome de uma coisa?'); }
          }
          if (ok) continue;
        }

        // --- há / à / a
        if (/^(à|a)$/.test(l) && ((NUM.has(d) || K(j + 1) === 'n') && TEMPO.has(W(j + 2)) || TEMPO.has(d) && /^(séculos|anos|meses|dias|semanas|horas|minutos)$/.test(d) || (d === 'muito' && W(j + 2) === 'tempo') || (d === 'pouco' && W(j + 2) === 'tempo'))) {
          const q = TEMPO.has(d) ? j + 2 : j + 3, passado = /^(atrás|que)$/.test(W(q));
          if ((l === 'à' && !/^(uma|1)$/.test(d) || passado) && !/^(de|daqui|desde|e|até|entre|frente|devido|quanto|relativamente|graças|condenado|condenada)$/.test(a)) { er(j, j, 'gram', true, '«Há» ou «à»?', 'Para indicar tempo que já passou, usa-se o verbo «haver»: «há» = «faz».', 'Troca por «faz». Se a frase continuar a fazer sentido, é o verbo «haver».', r('há')); continue; }
        }
        if (l === 'há' && /^(vou|vais|vai|vamos|vão|fui|foste|foi|fomos|foram|ia|iam|ir|cheguei|chegou|chegámos|chegaram|voltei|voltou|voltámos|regressei|regressou|devido|graças|junto|frente|quanto|igual)$/.test(a) && an[j + 1] && an[j + 1].some(q => q.c === 'nc' && q.g === 'f' && q.n !== 'p') && !TEMPO.has(d)) { er(j, j, 'gram', true, '«Há» ou «à»?', 'Aqui precisas da contração da preposição «a» com o artigo «a»: «à». O verbo «haver» (há) significa «existe» ou «faz».', 'Troca o nome por um masculino. Se disseres «ao», escreve-se «à».', 'à'); continue; }
        if (l === 'há' && (NUM.has(d) || K(j + 1) === 'n') && W(j + 3) === 'atrás') { er(j, j + 3, 'gram', true, 'Repetição desnecessária', 'O verbo «haver» já indica tempo passado, por isso «atrás» é redundante (pleonasmo).', 'Retira uma das palavras.', texto.slice(x.i, fr[j + 2].f)); continue; }
        if (l === 'há' && /^(tarde|noite|volta|beira|espera|procura|frente|medida|vontade|pressa|esquerda|direita)$/.test(d)) { er(j, j, 'gram', true, '«Há» ou «à»?', 'Nesta expressão (à tarde, à noite, à espera…) usa-se a contração «à». O verbo «haver» (há) significa «existe» ou «faz».', 'Troca por «existe». Se não fizer sentido, não é o verbo «haver».', r('à')); continue; }
        if (/^(têm|vêm)$/.test(l) && a === 'que') { let k = j - 2; if (W(k) === ',') k--; let q = k - 1; if (/^(meu|minha|teu|tua|seu|sua|nosso|nossa)$/.test(W(q)) && /^[oa]$/.test(W(q - 1))) q--; const dd = DET[W(q)] || (W(q) === 'a' ? { n: 's' } : null); if (dd && dd.n === 's' && inic(q) && an[k] && an[k].some(z => /nc$/.test(z.c) && z.n !== 'p') && !/s$/.test(w[k])) { er(j, j, 'gram', true, 'Concordância do verbo com o sujeito', 'O verbo refere-se a «' + w[k] + '», que está no singular. O acento circunflexo (' + l + ') marca o plural.', 'Ele tem, eles têm. Ele vem, eles vêm.', l === 'têm' ? 'tem' : 'vem'); continue; } }
        if (l === 'as' && d === 'vezes' && !/^(todas|a|muitas|poucas|são|foram|eram|das|em|com)$/.test(a) && !/^(que|em|de|da|do)$/.test(W(j + 2)) && !/^aqui$/.test(a)) { er(j, j + 1, 'acento', true, 'Falta o acento grave', 'A locução «às vezes» (= de vez em quando) leva acento grave, porque resulta da contração de «a» com «as».', 'Troca por «de vez em quando».', r('às') + ' vezes'); continue; }
        if (l === 'a' && /^cerca$/.test(d) && /^d[aeo]s?$/.test(W(j + 2)) && /^(fala|falar|falou|falaram|falamos|falámos|texto|livro|informação|informações|discutir|discussão|opinião|pesquisa|conversa|conversar|pensar)$/.test(a)) { er(j, j + 1, 'orto', true, '«Acerca de»', 'Quando significa «sobre», a locução «acerca de» escreve-se com «acerca» numa só palavra.', 'Troca por «sobre».', 'acerca'); continue; }

        // --- mas / mais
        if (l === 'mais' && (W(j - 1) === ',' || j === P0) && (PES[d] || /^(não|também|depois|quando|ninguém|infelizmente|ainda|acho|penso)$/.test(d) || (j !== P0 && /^(o|a|os|as)$/.test(d) && temN(j + 2) && !soV(j + 2) && soV(j + 3) && temF(j + 3))) && !fr.slice(j + 1).some(q => /^mais$/i.test(q.s))) { er(j, j, 'gram', true, '«Mas» ou «mais»?', '«Mas» é uma conjunção que indica oposição (= porém). «Mais» indica quantidade ou soma (≠ menos).', 'Troca por «porém». Se fizer sentido, escreve-se «mas».', r('mas')); continue; }
        if (l === 'mas' && (/^(o|a|os|as|muito|cada|ainda|nada|quanto|sou|és|era|vez|sabe|uma|um)$/.test(a) && K(j + 1) === 'w' && !(a === 'nada' || a === 'um' || a === 'uma') && !PES[d] && !/^(não|nem|também|sim|que)$/.test(d) || /^(do|que)$/.test(d) && W(j + 1) + W(j + 2) === 'doque' || (a === 'vez' && W(j - 2) === 'cada'))) { er(j, j, 'gram', true, '«Mas» ou «mais»?', '«Mais» indica quantidade, soma ou grau (≠ menos). «Mas» é uma conjunção que indica oposição.', 'Troca por «menos». Se a frase continuar possível, escreve-se «mais».', r('mais')); continue; }

        // --- porque / porquê
        if (l === 'porque' && /^\?$/.test(d)) { er(j, j, 'acento', true, 'Falta o acento', 'No fim da frase ou sozinho, «porquê» é tónico e leva acento circunflexo.', 'Está sozinho antes do ponto de interrogação.', r('porquê')); continue; }
        if (l === 'porque' && /^(o|um|do|os|sem)$/.test(a) && !/^(é|foi)$/.test(W(j-2))) { er(j, j, 'acento', true, 'Falta o acento', 'Depois de um determinante («o porquê»), a palavra é um nome e leva acento circunflexo.', 'É um nome: tem um artigo antes.', 'porquê'); continue; }
        if (l === 'porquê' && !/^(o|um|os|do|ao|no|sem|saber|seu|perceber|perguntar|perguntou)$/.test(a) && K(j + 1) === 'w' && !/^(e|ou|mas)$/.test(d)) { er(j, j, 'acento', true, 'Acento a mais', 'Seguido de uma oração, escreve-se «porque», sem acento. «Porquê» usa-se sozinho, no fim da frase ou como nome.', 'Vem alguma coisa a seguir?', r('porque')); continue; }
        if (l === 'que' && d === '?' && !/^(é|do)$/.test('')) { er(j, j, 'acento', true, 'Falta o acento', 'No fim da frase, «quê» é tónico e leva acento circunflexo.', 'Está mesmo antes do ponto de interrogação.', r('quê')); continue; }

        if (l === 'por' && d === 'que' && !interrog && K(j - 1) === 'w' && !an[j - 1].some(z => z.c === 'nc') && !/^(razão|razões|motivo|motivos)$/.test(W(j + 2)) && !/^(é|foi|passam|passou|passei|luta|lutou)$/.test(a)) { er(j, j + 1, 'gram', false, '«Por que» ou «porque»?', 'Para introduzir uma causa, a conjunção «porque» escreve-se numa só palavra. «Por que» equivale a «pelo qual».', 'Troca por «visto que». Se fizer sentido, é uma só palavra.', r('porque')); continue; }
        // --- outros pares
        if (/^tod[oa]$/.test(l) && /^[oa]s$/.test(d) && l[3] === d[0]) { er(j, j, 'gram', true, 'Concordância em número', '«' + cap(l) + '» tem de concordar com «' + d + '», que está no plural.', 'Falta uma letra no fim.', r(l + 's')); continue; }
        if (l === 'par' && !/^(um|o|do|ao|no|este|cada|ao|número|a|em)$/.test(a) && (/^(o|a|os|as|mim|ti|que|casa|ele|ela|nós|eles|elas|um|uma)$/.test(d) || an[j + 1] && an[j + 1].some(z => z.t === 'inf'))) { er(j, j, 'orto', true, 'Falta uma letra', 'Aqui precisas da preposição «para». «Par» é um nome (um par de sapatos).', 'Completa: par▢', r('para')); continue; }
        if (l === 'vês' && /^(uma|cada|outra|alguma|de|em|primeira|última|certa|desta|segunda)$/.test(a)) { er(j, j, 'orto', true, '«Vez» ou «vês»?', '«Vez» (ocasião) escreve-se com «z» e sem acento. «Vês» é uma forma do verbo «ver».', 'Podes trocar por «ocasião»?', 'vez'); continue; }
        if (l === 'a' && j !== P0 && /^(espera|procura|beira)$/.test(d) && /^(de|do|da|dos|das|que)$/.test(W(j + 2)) && temF(j - 1) && !/^(é|era|foi|começou|começa)$/.test(a)) { er(j, j, 'acento', false, 'Falta o acento grave?', 'Nas locuções «à espera de», «à procura de» e «à beira de», o «a» leva acento grave, porque resulta da contração da preposição «a» com o artigo «a».', 'Troca o tipo de acento ou relê a frase.', 'à'); continue; }
        if (/ão$/.test(l) && !soV(j) && /^(eles|elas|vocês)$/.test(a) && verbo(l.slice(0, -2) + 'am').some(z => z.p === '3')) { er(j, j, 'gram', true, 'Terminação -am', 'A terminação -ão é do futuro (brincarão). No presente e no passado, a última sílaba não é a tónica e escreve-se -am (brincam, brincaram).', 'Qual é a sílaba tónica?', l.slice(0, -2) + 'am'); continue; }
        if (l === 'traz' && /^(de|para|por|a)$/.test(a)) { er(j, j, 'orto', true, '«Trás» ou «traz»?', '«Trás» indica posição (atrás). «Traz» é do verbo «trazer».', 'Podes trocar por «transporta»?', 'trás'); continue; }
        if (l === 'trás' && /^(ele|ela|que|me|te|lhe|nos|não|isso|isto|você|também)$/.test(a)) { er(j, j, 'orto', true, '«Trás» ou «traz»?', '«Traz» é uma forma do verbo «trazer». «Trás» indica posição (atrás).', 'Conjuga: eu trago, ele…', 'traz'); continue; }
        if (l === 'esta' && (/^(ele|ela|isso|isto|você|não|também|gente|tudo|onde)$/.test(a) && d !== 'se' && (!an[j + 1] || !an[j + 1].some(q => q.c === 'nc' && q.g !== 'm' && q.n !== 'p')  || /^(a|o|em|na|no|muito|bem|mal|cansada|cansado|triste|feliz|sempre)$/.test(d)))) { er(j, j, 'acento', true, '«Esta» ou «está»?', '«Está» é uma forma do verbo «estar» e leva acento. «Esta» é um determinante ou pronome (esta casa).', 'Troca por «estava».', r('está')); continue; }
        if (l === 'estas' && a === 'tu') { er(j, j, 'acento', true, '«Estas» ou «estás»?', '«Estás» é uma forma do verbo «estar» e leva acento.', 'Troca por «estavas».', 'estás'); continue; }
        if (l === 'e' && (/^(isto|isso|aquilo)$/.test(a) && /^(um|uma|muito|o|a|que|bom|mau|mesmo|importante|verdade|mentira)$/.test(d) || /^(ele|ela)$/.test(a) && /^(muito|bastante|tão)$/.test(d) || a === 'não' && /^(um|uma|muito|verdade|justo|fácil|difícil|possível|assim|bom|nada|só)$/.test(d))) { er(j, j, 'acento', true, '«E» ou «é»?', '«É» é uma forma do verbo «ser» e leva acento. «E» é uma conjunção que junta palavras ou frases.', 'Troca por «era». Se fizer sentido, falta o acento.', 'é'); continue; }
        if (l === 'ate') { er(j, j, 'acento', true, 'Falta o acento', regraAcento('até'), 'Completa: at▢', r('até')); continue; }
        if (l === 'ai' && /^(por|até|daí|está|estava|fica|vem|vai)$/.test(a)) { er(j, j, 'acento', true, 'Falta o acento', 'O advérbio de lugar «aí» leva acento porque o «i» é tónico e forma hiato (a-í). «Ai» é uma interjeição.', 'Lê em duas sílabas.', 'aí'); continue; }
        if (l === 'nos' && (j === P0 && soV(j + 1) && an[j + 1].filter(fin).length && an[j + 1].filter(fin).every(q => q.p === '1' && q.n === 'p'))) { er(j, j, 'acento', true, '«Nos» ou «nós»?', 'Quando é o sujeito da frase, o pronome «nós» leva acento.', 'Quem pratica a ação?', r('nós')); continue; }
        if (l === 'nos' && /^(para|de|por|sobre|entre|a)$/.test(a) && (!d || /^[.,;!?]$/.test(d))) { er(j, j, 'acento', true, '«Nos» ou «nós»?', 'Depois de preposição, o pronome é tónico e leva acento: «para nós».', 'Lê em voz alta: a vogal é aberta.', 'nós'); continue; }
        if (l === 'com' && /^(nós|nos|mim|migo|tigo|nosco)$/.test(d)) { const z = { mim: 'comigo', migo: 'comigo', tigo: 'contigo' }[d] || 'connosco'; if (!(d === 'nós' && /^(os|as|próprios|mesmos|dois|todos)$/.test(W(j + 2))) && !(d === 'nos')) { er(j, j + 1, 'gram', true, 'Forma do pronome', 'A preposição «com» junta-se a alguns pronomes e forma uma só palavra: comigo, contigo, connosco.', 'É uma só palavra.', r(z)); continue; } }
        if (l === 'conosco') { er(j, j, 'orto', true, 'Falta uma letra', 'Em português europeu, escreve-se com dois «n».', 'Completa: con▢osco', 'connosco'); continue; }
        if (l === 'por' && /^(vou|vais|vai|vamos|vão|para|quero|queres|consigo|posso|podes|deves|devo)$/.test(a) && /^(a|o|as|os)$/.test(d)) { er(j, j, 'acento', true, '«Por» ou «pôr»?', 'O verbo «pôr» leva acento circunflexo para se distinguir da preposição «por».', 'Troca por «colocar».', 'pôr'); continue; }
        if (l === 'mau' && (/^(correu|corre|correr|sinto-me|sentir-me|sentiu-se|sente-se|portou-se|portei-me|estou|fala|falar|falou|escreve|escrevo|dormi|dormiu|joguei|jogou|cheira)$/.test(a))) { er(j, j, 'orto', true, '«Mau» ou «mal»?', '«Mal» é o contrário de «bem» e modifica o verbo. «Mau» é o contrário de «bom» e caracteriza um nome.', 'Troca por «bem» ou por «bom».', 'mal'); continue; }
        if (l === 'mal' && /^(um|muito|este|esse)$/.test(a) && an[j + 1] && an[j + 1].length && an[j + 1].every(q => q.c === 'nc' && q.g === 'm') && !/^(entendido|estar)$/.test(d)) { er(j, j, 'orto', true, '«Mau» ou «mal»?', '«Mau» é o contrário de «bom» e caracteriza um nome. «Mal» é o contrário de «bem».', 'Troca por «bom» ou por «bem».', 'mau'); continue; }
        if (l === 'haver' && /^(nada|tem|têm|tinha|teve|ter|algo)$/.test(a)) { er(j, j, 'orto', true, '«Haver» ou «a ver»?', 'A expressão é «ter a ver com» (= ter relação com). «Haver» é outro verbo e significa «existir».', 'São duas palavras.', 'a ver'); continue; }
        if (l === 'houveram') { er(j, j, 'gram', a !== 'que' || !/^(eles|elas)$/.test(a), 'Verbo «haver»', 'Com o sentido de «existir» ou «acontecer», o verbo «haver» só se usa na 3.ª pessoa do singular: houve festas, houve problemas.', 'Usa o singular, mesmo que o nome seja plural.', r('houve')); continue; }
        if (/^(haviam|hajam)$/.test(l) && K(j + 1) === 'w' && (NUMP.has(d) || (an[j + 1].length && an[j + 1].every(q => q.c === 'nc')))) { er(j, j, 'gram', true, 'Verbo «haver»', 'Com o sentido de «existir», o verbo «haver» só se usa na 3.ª pessoa do singular: havia muitas pessoas.', 'Usa o singular, mesmo que o nome seja plural.', r(l === 'haviam' ? 'havia' : 'haja')); continue; }
        if (l === 'fazem' && (NUMP.has(d) || K(j + 1) === 'n') && TEMPO.has(W(j + 2)) && W(j + 3) === 'que') { er(j, j, 'gram', true, 'Verbo «fazer» com tempo', 'Quando indica tempo decorrido, o verbo «fazer» fica sempre no singular: faz dois anos que…', 'Usa o singular.', r('faz')); continue; }
        if (l === 'mim' && a === 'para' && an[j + 1] && an[j + 1].some(q => q.t === 'inf' && !q.p) && !temN(j + 1) && !/^(ser|é)$/.test(d) && !inic(j - 1)) { er(j, j, 'gram', false, '«Eu» ou «mim»?', 'Antes de um verbo no infinitivo, o pronome é o sujeito desse verbo: «para eu fazer».', 'Quem pratica a ação do verbo seguinte?', 'eu'); continue; }
        if (l === 'entre' && d === 'eu' && W(j + 2) === 'e') { er(j + 1, j + 1, 'gram', true, '«Eu» ou «mim»?', 'Depois da preposição «entre», usa-se a forma «mim»: «entre mim e ti».', 'Lembra-te de «entre mim e…».', 'mim'); continue; }

        // --- acentos que só o contexto resolve
        if (o === l || inic(j)) {
          const falta = (sol, certo, tit, ex, pi) => { er(j, j, 'acento', certo, tit, ex, pi, r(sol)); return true; };
          const nome = k => an[k] && fr[k].s === w[k] && !(w[k] === 'frente' && a === 'frente') && an[k].some(z => /nc$/.test(z.c) && z.g === 'f') && !an[k].some(z => z.t === 'inf');
          const nS = k => nome(k) && !/s$/.test(w[k]), nP = k => nome(k) && /s$/.test(w[k]);
          const ALVO = '«À» junta a preposição «a» com o artigo «a» e leva acento grave.', DICA = 'Troca por um nome masculino. Se disseres «ao», escreve-se «à»; se disseres «o», escreve-se «a».';
          const EE = '«É» é uma forma do verbo «ser» e leva acento. «E» é uma conjunção: junta palavras ou frases.', EP = 'Troca por «era». Se a frase fizer sentido, escreve-se «é».';
          const ESTA = '«Está» é uma forma do verbo «estar» e leva acento. «Esta» acompanha ou substitui um nome (esta casa).', ESP = 'Troca por «estava». Se a frase fizer sentido, escreve-se «está».';
          let feito = false;
          if (l === 'e' || l === 'é') { const q = prob('é|e', fr, j), v0 = j === P0 && /^(importante|preciso|verdade|necessário|fundamental|essencial|possível|difícil|fácil|bom|óbvio|claro|urgente|triste|pena|mentira|provável)$/.test(d) || a === 'que' && !/^(o|de|do)$/.test(W(j - 2)) && !/^[,«]$/.test(d); const semV = l === 'e' && j > P0 && j < N - 2 && /^[.!]$/.test(ult.s) && !/^(que|para|de|do|da|em|no|na|por|com|sempre)$/.test(d) && !fr.some((z, k) => temF(k) && !(/^[A-ZÀ-Ý]/.test(z.s) && k !== P0)) && w.filter(z => z === 'e').length === 1 && w[0] !== 'e' && (q > .5 || /^(nome|idade|cor|amigo|amiga|sonho|autor|autora|tema|filme|livro)$/.test(a) && inic(P0)); let kk = j + 1; while (DET[W(kk)] || W(kk) === 'a') kk++; const doisS = l === 'e' && !fr.slice(0, j).some((z, k) => soV(k) && temF(k) || /^(é|são|foi|está|tem|era)$/.test(w[k])) && K(kk) === 'w' && [kk + 1, kk + 2].some(k => an[k] && an[k].some(z => fin(z) && z.n === 'p') && !an[k].some(z => fin(z) && z.n === 's'));
            const liga = /^(de|para|com|em|por|sem)$/.test(d) && w.slice(0, j).includes(d);
            if (l === 'e' && !doisS && !liga && (v0 || semV || q > .75)) feito = falta('é', v0 || semV || q > .94 && j !== P0 && !out.some(z => z.i >= fr[0].i && z.f < x.i && /^e$/i.test(z.txt)) && !(/^(ele|ela|eu|tu)$/.test(a) && /^(um|uma|o|a|os|as)$/.test(d)), '«E» ou «é»?', EE, EP); if (l === 'é' && !v0 && q < .035) feito = falta('e', false, '«E» ou «é»?', EE, EP); }
          else if (l === 'esta' || l === 'está') { const q = prob('está|esta', fr, j); if (l === 'esta' && q > .7) feito = falta('está', q > .93, '«Esta» ou «está»?', ESTA, ESP); if (l === 'está' && q < .2 && nS(j + 1)) feito = falta('esta', q < .06, '«Esta» ou «está»?', ESTA, ESP); }
          else if (l === 'estas' && (/^(tu|como|onde|não|já|também)$/.test(a) || an[j + 1] && an[j + 1].length && !temN(j + 1)) && !temF(j + 1) && (K(j + 1) === 'w' || /^(tu|como|onde)$/.test(a)) && !/^(são|que|duas|três|e|de)$/.test(d)) feito = falta('estás', a === 'tu' || a === 'como', '«Estas» ou «estás»?', '«Estás» é uma forma do verbo «estar» (tu estás) e leva acento. «Estas» acompanha um nome plural (estas casas).', 'Troca por «estavas».');
          else if (l === 'a' || l === 'à' || (l === 'há' && 0)) {
            const LOC = /^(escola|praia|piscina|festa|loja|biblioteca|igreja|aldeia|cidade|cozinha|farmácia|quinta|consulta|aula|varanda|janela|rua|vila|feira|sala|padaria|livraria|horta|floresta|montanha|serra|discoteca|cantina|polícia|visita|procura|pesca|caça|missa|papelaria|estação|capital|fonte|porta|conclusão|meta)$/;
            const MOV = /^(fui|foste|fomos|ia|ias|iam|vou|vais|vai|vamos|vão|ir|irei|iremos|voltei|voltou|voltámos|voltaram|voltar|volto|cheguei|chegámos|chegar|chego|regressei|regressou|regressámos|regressaram|regressar|assisti|assistiu|assistimos|assistiram|assistir|obedecer|obedeço|obedeceu|graças|devido|relação|relativamente|junto|igual|semelhante|frente|acesso|referência|respeito|pertence|pertencia)$/;
            if (l === 'a') { const t = NUM.has(d) || K(j + 1) === 'n', qh = prob('há|a', fr, j);
              if (t && TEMPO.has(W(j + 2)) && !/^(de|daqui|da|uma|até|condenado|condenada|dois|três)$/.test(a) && qh > .4) feito = falta('há', qh > .93, '«Há» ou «a»?', 'Para indicar tempo que já passou ou para dizer que algo existe, usa-se o verbo «haver»: «há».', 'Troca por «faz» ou por «existe».');
              else if (qh > .8 && qh > prob('à|a', fr, j) && !(t && TEMPO.has(W(j + 2)))) feito = falta('há', qh > .96, '«Há» ou «a»?', 'Para dizer que algo existe ou para indicar tempo que já passou, usa-se o verbo «haver»: «há».', 'Troca por «existe» ou por «faz».');
              else if ((MOV.test(a) || /^(foi|foram|chegou|chegaram)$/.test(a) && LOC.test(d) && !/^(visita)$/.test(d)) && nS(j + 1) && !/^(casa|terra)$/.test(d)) feito = falta('à', true, 'Falta o acento grave', ALVO, DICA);
              else if (/^(noite|tarde)$/.test(d) && W(j + 2) === ',' && inic(j)) feito = falta('à', true, 'Falta o acento grave', 'Quando indica o momento em que algo acontece, escreve-se «à noite», «à tarde». ' + ALVO, 'Troca por «ao meio-dia»: se dizes «ao», escreve-se «à».');
              else { const q = prob('à|a', fr, j); if (q > .72 && (nS(j + 1) || !an[j + 1] || !soV(j + 1))) feito = falta('à', q > .95, 'Falta o acento grave', ALVO, DICA); } }
            else { const q = prob('à|a', fr, j), qh = prob('há|à', fr, j); if (qh > .85 && !(d === 'uma' && TEMPO.has(W(j + 2)))) feito = falta('há', qh > .96, '«Há» ou «à»?', 'O verbo «haver» (existe, faz) escreve-se «há». «À» junta a preposição «a» com o artigo «a».', 'Troca por «existe» ou por «faz».'); else if (an[j + 1] && an[j + 1].length && an[j + 1].every(z => z.t === 'inf' || z.g === 'm' && z.c === 'nc') && !/^(moda|la)$/.test(d) && K(j + 1) === 'w' && o === l) feito = falta('a', true, 'Acento a mais', 'Antes de um verbo no infinitivo ou de um nome masculino, «a» é só preposição e não leva acento. ' + ALVO, DICA); else if (q < .01 && !MOV.test(a) && !/^(quanto|atenção|apoio|direito|proteção|ajuda|resposta)$/.test(a)) feito = falta('a', false, 'Acento a mais', ALVO, DICA); } }
          else if (l === 'as' || l === 'às') { const q = prob('às|as', fr, j), hora = (K(j + 1) === 'n' && (/h/.test(fr[j + 1].s) || /^(h|horas|hora|e)$/.test(W(j + 2)) || /^h/.test(texto.slice(fr[j + 1].f))) || NUM.has(d) && W(j + 2) === 'horas') && !/^(entre|desde|para|pelas|e|são|eram|durante|todas)$/.test(a); if (l === 'as' && (hora || MOV2.test(a) && nP(j + 1))) feito = falta('às', true, 'Falta o acento grave', hora ? 'Para indicar a hora a que algo acontece, usa-se «às», contração da preposição «a» com o artigo «as».' : '«Às» junta a preposição «a» com o artigo «as» e leva acento grave.', 'Troca por um nome masculino. Se disseres «aos», escreve-se «às».'); else if (l === 'as' && q > .72 && !soV(j + 1)) feito = falta('às', q > .95, 'Falta o acento grave', '«Às» junta a preposição «a» com o artigo «as» e leva acento grave.', 'Troca por um nome masculino. Se disseres «aos», escreve-se «às».'); else if (l === 'às' && q < .01 && !/^jog/.test(a) && nP(j + 1) && (j === P0 ? temF(j + 2) : true)) feito = falta('as', false, 'Acento a mais', '«Às» só leva acento quando junta a preposição «a» com o artigo «as».', 'Troca por um nome masculino. Se disseres «os», não leva acento.'); }
          else if (/^(tem|vem)$/.test(l)) { let k = j - 1; while (/^(não|já|também|se|nunca|só|ainda|sempre|me|nos|lhe)$/.test(W(k))) k--; let pl = false; const N1 = z => an[z] && an[z].some(y => /nc$/.test(y.c) && y.n !== 's') && /s$/.test(w[z]); if (W(k) === 'que') { k--; if (N1(k) && !TEMPO.has(W(k)) && !/^(dos|das|de|vezes)$/.test(W(k - 1))) pl = true; if (/^(os|as|aqueles|aquelas|alguns|muitos)$/.test(W(k))) pl = true; } else if (N1(k) && DET[W(k - 1)] && DET[W(k - 1)].n === 'p' && !/^(d|n|pel|ao|às)/.test(W(k - 1)) && (inic(k - 1) || /^(que|porque|e|mas|quando|se|onde)$/.test(W(k - 2)))) pl = true; else if (/^(todos|muitos|alguns|ambos|outros|pessoas|jovens)$/.test(W(k)) && (inic(k) || /^(que|as|os|porque)$/.test(W(k - 1)))) pl = true;
            if (pl || prob('têm|tem', fr, j) > .93) feito = falta(l === 'tem' ? 'têm' : 'vêm', pl, '«' + cap(l) + '» ou «' + (l === 'tem' ? 'têm' : 'vêm') + '»?', 'Na 3.ª pessoa do plural, os verbos «ter» e «vir» levam acento circunflexo: ele tem, eles têm; ele vem, eles vêm.', 'O sujeito é singular ou plural?'); }
          else if (l === 'da' || l === 'dá') { const q = prob('dá|da', fr, j), v0 = /^(ele|ela|isso|isto|não|me|te|lhe|nos|lhes|também)$/.test(a) && !(a === 'isso' && 0); if (l === 'da' && (v0 || q > .7)) feito = falta('dá', v0 || q > .9, '«Da» ou «dá»?', '«Dá» é uma forma do verbo «dar» e leva acento. «Da» junta a preposição «de» com o artigo «a».', 'Troca por «dava» ou «oferece».'); if (l === 'dá' && q < .02 && !v0 && !w.slice(0, j).some(z => /^(que|quando|porque|se|onde)$/.test(z)) && fr.some((z, k) => k !== j && soV(k) && temF(k))) feito = falta('da', false, '«Da» ou «dá»?', '«Dá» é uma forma do verbo «dar» e leva acento. «Da» junta a preposição «de» com o artigo «a».', 'Troca por «dava» ou «oferece».'); }
          else if (l === 'nos' || l === 'nós') { const q = prob('nós|nos', fr, j), ex = '«Nós» é o pronome pessoal tónico: faz de sujeito ou vem depois de preposição. «Nos» é a contração de «em» com «os» ou um pronome átono.'; if (l === 'nos' && q > .75) feito = falta('nós', q > .93, '«Nos» ou «nós»?', ex, 'Lê em voz alta: a vogal é aberta ou fechada?'); if (l === 'nós' && q < .05 && !/^(para|de|por|sobre|entre|a|contra|em|até|todos|sem|perante)$/.test(a) && !/^(próprios|mesmos|todos)$/.test(d) && !temF(j + 1)) feito = falta('nos', q < .02, '«Nos» ou «nós»?', ex, 'Lê em voz alta: a vogal é aberta ou fechada?'); }
          else if (l === 'pais' && prob('país|pais', fr, j) > .93 && !/^(os|meus|teus|seus|nossos|dos|aos|pelos|vossos)$/.test(a)) feito = falta('país', false, '«Pais» ou «país»?', 'O «i» de «país» é tónico e forma hiato (pa-ís), por isso leva acento. «Pais» é o plural de «pai».', 'Falas de uma nação ou da família?');
          else if (l === 'ai' && !inic(j) && K(j + 1) !== 'p') feito = falta('aí', false, '«Ai» ou «aí»?', '«Aí» indica um lugar e leva acento, porque o «i» é tónico e forma hiato (a-í). «Ai» é uma interjeição.', 'Lê em duas sílabas.');
          else if (l === 'ma' && !/^(ele|ela|não|deu|já)$/.test(a)) feito = falta('má', true, 'Falta o acento', regraAcento('má'), 'É o feminino de «mau».');
          else if (l === 'pode' && fr.some(z => /^(ontem|anteontem)$/i.test(z.s))) feito = falta('pôde', false, '«Pode» ou «pôde»?', '«Pôde» (pretérito perfeito) leva acento circunflexo para se distinguir de «pode» (presente).', 'A ação já aconteceu?');
          else if (l === 'ira' && an[j + 1] && an[j + 1].some(z => z.t === 'inf')) feito = falta('irá', true, 'Falta o acento no futuro', regraAcento('irá'), 'A ação ainda vai acontecer.');
          else if (l === 'contem' && !/^(que|eles|elas|vocês)$/.test(a)) feito = falta('contém', false, '«Contem» ou «contém»?', '«Contém» é do verbo «conter» (ter dentro). «Contem» é do verbo «contar».', 'Troca por «tem dentro».');
          else if (l === 'por' && /^(em|se)$/.test(d) && !(d === 'se' && 1)) feito = falta('pôr', true, '«Por» ou «pôr»?', 'O verbo «pôr» leva acento circunflexo para se distinguir da preposição «por».', 'Troca por «colocar».');
          else if ((/^.+[aeo]-l[oa]s?$/).test(l) && verbo(l.replace(/-l[oa]s?$/, 'r')).length) { const b = l.replace(/([aeo])(-l[oa]s?)$/, (z, v, c) => ({ a: 'á', e: 'ê', o: 'ô' })[v] + c); feito = falta(b, /^(para|de|a|por|sem|em|ao|vou|vais|vai|vamos|vão|quero|queria|quer|posso|pode|consegui|conseguiu|deve|devemos|podemos)$/.test(a), 'Falta o acento', 'Quando o verbo perde o «r» antes de -lo, -la, -los ou -las, a vogal final é tónica e leva acento: comprar + o = comprá-lo; fazer + o = fazê-lo.', comp(l, b)); }
          else if (o === l && l.length > 3 && !/-/.test(l) && !/^(seria|seriam)$/.test(l) && !(l === 'media' && /^(os|dos|nos|aos|pelos|mass)$/.test(a))) {
            const li = v => Math.log(v / (1 - v)), sg2 = z => 1 / (1 + Math.exp(-z));
            if (soV(j) && !/[áéíóúâêôãõ]/.test(l) && !an[j].some(z => /^(inf|ger|ppa)$/.test(z.t))) {
              const vs = varAcento(l);
              if (/(a|e|i)ra[ms]?$/.test(l) && an[j].every(z => z.t === 'pmp') && verbo(l.replace(/a(s?)$/, 'á$1')).some(z => z.t === 'f')) feito = falta(l.replace(/a(s?)$/, 'á$1'), /^(devera|podera|devera[s]|poderas)$/.test(l), 'Falta o acento no futuro?', 'No futuro, a última sílaba é a tónica e leva acento: ele falará, tu falarás. Sem acento, «' + l + '» é o pretérito mais-que-perfeito (= tinha…).', 'A ação ainda vai acontecer?');
              else { const v = vs.filter(z => rank.has(z) && exata(z).some(y => NOM.has(y.c))).sort((y, z) => peso(y) - peso(z))[0];
                if (v) { let z = li(Math.min(.999, Math.max(.001, prob('N|V', fr, j)))); const p3 = an[j].some(y => /3/.test(y.p)), su = fr.slice(Math.max(0, j - 4), j).some(y => /^(eu|tu|que|não|me|te|se|lhe)$/i.test(y.s)); if (!p3 && !su) z += 3; const rl = rank.has(l) ? rank.get(l) : 20000; if (rl > 4 * rank.get(v)) z += .8; if (p3 && /^(ele|ela|você|que|não|se|me|te|lhe|quem|nos)$/.test(a)) z -= 2; const q = sg2(z);
                  if (q > .6) feito = falta(v, q > .9, 'Falta o acento', regraAcento(v) + ' Sem acento, «' + l + '» é uma forma verbal.', comp(o, v)); } }
            } else if (/[áéíóúâê]/.test(l) && an[j].length && an[j].every(z => NOM.has(z.c))) { const b = semAc(l), vb = exata(b); if (vb.length && vb.every(z => z.c === 'v') && vb.some(fin)) { const q = prob('N|V', fr, j), eu = a === 'eu' && vb.some(z => /1/.test(z.p) && z.n === 's') || a === 'tu' && vb.some(z => z.p === '2') || /^(ele|ela|não|se|me|te)$/.test(a) && vb.some(z => /3/.test(z.p)); if (eu || q < .02) feito = falta(b, eu, 'Acento a mais', 'Com acento, «' + l + '» é um nome ou um adjetivo. Aqui precisas do verbo, em que a sílaba tónica é a penúltima e não leva acento: «' + b.slice(0, 2) + '…».', 'É uma ação ou o nome de uma coisa?'); } }
          }
          if (feito) continue;
        }

        if (/^(sai|cai|construi|trai|destrui|distrai|atrai|contribui)$/.test(l) && a === 'eu') { er(j, j, 'acento', true, 'Falta o acento', 'Na 1.ª pessoa do singular do pretérito perfeito (eu saí, eu caí), o «i» é tónico e forma hiato, por isso leva acento. Sem acento, é a 3.ª pessoa do presente (ele sai).', 'Quem pratica a ação? Lê: ca-í.', l.slice(0, -1) + 'í'); continue; }
        if (/^aquel[ea]s?$|^aquilo$/.test(l) && (MOV2.test(a) || /^(perguntei|telefonei|respondi)$/.test(a)) && !/^(fui|fomos)$/.test('')) { er(j, j, 'acento', true, 'Falta o acento grave', 'A preposição «a» junta-se a «' + l + '» e forma «à' + l.slice(1) + '», com acento grave.', 'Troca por «a este» ou «a esta»: se precisas do «a», há contração.', r('à' + l.slice(1))); continue; }

        // --- palavra que existe, mas é provavelmente outra
        if (o === l || j === P0) {
          const dP = DET[d], pos = { minha: 1, minhas: 1, meu: 1, meus: 1, tua: 1, seu: 1, sua: 1, nossa: 1, nosso: 1, esta: 1, uma: 1 };
          const v = PARES[l];
          if (v && !(FIXOS[l]) && !/[«“"][^»”"]*$/.test(texto.slice(fr[0].i, x.i))) {
            const D1 = DET[v], casa = D1 && pos[v] && an[j + 1] && an[j + 1].some(z => z.c === 'nc' && (!z.g || z.g === D1.g) && (!z.n || z.n === D1.n)) && !soV(j + 1);
            const bg = BIG[v] || ['', ''], tem = (t, y) => y && t.split(' ').includes(y), ctx = tem(bg[0], a) + tem(bg[1], d);
            if (casa || ctx === 2 || (RARAS.has(l) && ctx >= 1)) { const z = explicaPalavra(l, { s: v }); er(j, j, z.tipo, casa, 'Querias escrever outra palavra?', 'A palavra «' + l + '» existe, mas é pouco comum e não parece ajustar-se aqui. ' + (z.titulo === 'Palavra mal escrita' ? 'Pode haver uma letra trocada.' : z.titulo + '. ' + z.explica), z.pista || comp(l, v), r(v)); continue; }
          }
        }

        // --- contrações
        if (fr[j + 1] && K(j + 1) === 'w' && texto.slice(x.f, fr[j + 1].i) === ' ') {
          const inf = fr.slice(j + 2, j + 14).some((q, z) => q.k === 'w' && (an[j + 2 + z].some(b => b.t === 'inf') || (/(r|rem|res|rmos)(-|$)/.test(w[j + 2 + z]) && soV(j + 2 + z))));
          const base = { em: 'n', de: 'd' }[l];
          if (base && /^([oa]s?|el[ea]s?|est[ea]s?|ess[ea]s?|aquel[ea]s?|isto|isso|aquilo)$/.test(d) && !(l === 'de' && inf) && !(d === 'a' && inf) && /^[a-z]/.test(fr[j + 1].s) && !/^(o|a)$/.test(d) + (W(j + 2) !== 'que' || d !== 'o') && !(l === 'em' && inf && /^o$/.test(d) && soV(j + 2))) { er(j, j + 1, 'gram', true, 'Falta a contração', 'As preposições «de» e «em» contraem-se com os artigos, com os pronomes pessoais e com os demonstrativos (de + o = do; em + a = na).', 'Junta «' + l + '» com «' + d + '».', r(base + d)); continue; }
          if (l === 'por' && /^(o|a|os|as)$/.test(d) && !inf && temN(j + 2) && !(d === 'a' && soV(j + 2))) { er(j, j + 1, 'gram', true, 'Falta a contração', 'A preposição «por» contrai-se com o artigo definido (por + o = pelo).', 'Junta «por» com «' + d + '».', r('pel' + d)); continue; }
          if (l === 'a' && /^(o|os)$/.test(d) && temN(j + 2) && !inf) { er(j, j + 1, 'gram', true, 'Falta a contração', 'A preposição «a» contrai-se com o artigo «o»: a + o = ao.', 'Junta as duas palavras.', r('a' + d)); continue; }
        }

        // --- nome sem acento que coincide com um verbo: «a historia», «o pais»
        if (soV(j) && !/[áéíóúâêôãõ]/.test(l) && l.length > 3 && !/^(seria|seriam)$/.test(l)) {
          const q = DET[a], forte = q && !/^(o|a|os|as)$/.test(a) || /^(o|a|os|as)$/.test(a) && (j - 1 === P0 || /^(e|é|foi|era|para|com|sobre|como|tem|ter|mas|ou|contra|entre|segundo|durante|sem|gosto|adoro|li|ler)$/.test(W(j - 2))) || /^(de|em|com|sem|muita|por)$/.test(a) && !an[j].some(z => /inf|ger|ppa/.test(z.t));
          if (forte && !an[j].some(z => /inf/.test(z.t) || z.t === 'ppa')) { const v = varAcento(l).filter(z => exata(z).some(y => NOM.has(y.c) && (!q || ((!y.g || y.g === q.g) && (!y.n || y.n === q.n)))) && rank.has(z)).sort((y, z) => peso(y) - peso(z))[0]; if (v) { er(j, j, 'acento', true, 'Falta o acento', regraAcento(v) + ' Sem acento, «' + l + '» é uma forma verbal.', comp(o, v), r(v)); continue; } }
        }
        if (l === 'pais' && q1(DET[a])) { er(j, j, 'acento', true, '«Pais» ou «país»?', 'O «i» de «país» é tónico e forma hiato (pa-ís), por isso leva acento. «Pais» é o plural de «pai».', 'Falas de uma nação ou da família?', r('país')); continue; }
        if (l === 'avo' && DET[a]) { er(j, j, 'acento', true, 'Falta o acento', regraAcento('avó'), 'Acento agudo ou circunflexo? Depende de ser ele ou ela.', DET[a].g === 'm' ? 'avô' : 'avó'); continue; }

        // --- concordância determinante + nome
        const q = DET[a];
        if (q && /^\s+$/.test(texto.slice(fr[j - 1].f, x.i)) && an[j].length && an[j].every(z => z.c === 'nc' || z.c === 'a_nc') && o === l && !(a === 'a') && exata(l).length) {
          const G = an[j].some(z => !z.g || z.g === q.g), Nn = an[j].some(z => !z.n || z.n === q.n);
          if (!Nn && (q.n === 'p' ? !/s$/.test(l) : /s$/.test(l) && !/us$|^(lápis|óculos|pires|oásis|atlas|cais|ténis|campus|parabéns|férias)$/.test(l))) { er(j - 1, j, 'gram', true, 'Concordância em número', 'O determinante e o nome têm de estar no mesmo número. «' + cap(a) + '» está no ' + (q.n === 's' ? 'singular' : 'plural') + ' e «' + l + '» está no ' + (q.n === 's' ? 'plural' : 'singular') + '.', 'Falas de um ou de vários?', ''); continue; }
          if (!G && rank.has(l) && !an[j].some(z => z.c === 'a_nc') && !/^(às|à)$/.test(a) && !/^(fãs?|defesas?|seguranças?|guardas?|polícias?|caixas?|capital|capitais|cabeças?|rádios?|cobras?|guias?|avós)$/.test(l) && (Nn)) { er(j - 1, j, 'gram', false, 'Concordância em género', 'O determinante e o nome têm de estar no mesmo género. Confirma se «' + l + '» é um nome masculino ou feminino.', 'Experimenta com «o» e com «a»: qual soa bem?', ''); continue; }
        }
        if (NUMP.has(a) && !DET[a] && an[j].length && an[j].every(z => z.c === 'nc' && z.n === 's') && !/^(muitos|cem|vinte|trinta)$/.test(a) && o === l) { er(j - 1, j, 'gram', true, 'Concordância em número', 'Depois de um quantificador plural, o nome vai para o plural.', 'São vários…', ''); continue; }
        // determinante + nome + adjetivo
        if (j - 2 >= 0 && DET[W(j - 2)] && o === l && an[j - 1].length && an[j - 1].every(z => z.c === 'nc') && an[j].length && an[j].every(z => z.c === 'adj' || z.t === 'ppa') && inic(j - 2)) {
          const g = DET[W(j - 2)]; if (an[j - 1].some(z => (!z.g || z.g === g.g) && (!z.n || z.n === g.n)) && !an[j].some(z => (!z.g || z.g === g.g) && (!z.n || z.n === g.n)) && rank.has(l)) { er(j, j, 'gram', false, 'Concordância do adjetivo', 'O adjetivo concorda em género e número com o nome que caracteriza. Aqui, o nome é «' + w[j - 1] + '».', 'Compara a terminação do adjetivo com a do nome.', ''); continue; }
        }

        // --- sujeito + verbo
        const PS = PES[l];
        if (PS && !/^(e|ou|nem|com|para|de|a|por|sobre|entre|sem|até|contra|em|perante|segundo|que|do|como|,|exceto|tal|menos|só|mesmo|próprio|é|foi|és|sou|são|somos|era|eram)$/.test(a) || (PS && /^(que|,)$/.test(a) && !/^(do|e)$/.test(W(j - 2)))) {
          let k = j + 1; while (/^(não|já|também|nunca|só|ainda|sempre|me|te|se|lhe|lhes|nos)$/.test(W(k))) k++;
          if (K(k) === 'w' && !(l === 'eu' && /^(sai|cai|construi|trai|destrui|distrai|atrai|contribui)$/.test(W(k))) && an[k].length && an[k].every(z => z.c === 'v') && an[k].some(fin) && !(/^(só|também|já)$/.test(W(k - 1)) && 0)) {
            const antV = temF(j - 1) && a !== 'que' && a !== ',';
            if (!an[k].some(z => !fin(z) && z.t !== 'ppa' || conc(z, PS[0], PS[1])) && !antV) {
              const real1 = an[k].filter(fin).map(z => z.p.split('_').map(y => NOMEP[y + z.n]).join(' ou ')).filter((z, y, t) => z && t.indexOf(z) === y).slice(0, 2).join(' ou ');
              const lem = (an[k].find(fin) || {}).lem;
              er(k, k, 'gram', true, 'Concordância do verbo com o sujeito', 'O sujeito é «' + l + '», mas a forma «' + w[k] + '» corresponde a «' + real1 + '».', 'Conjuga o verbo «' + lem + '» com o sujeito «' + l + '».', flexiona(an[k].filter(fin), PS[0], PS[1], w[k])); 
            }
          }
        }
        if (l === 'gente' && a === 'a' && !/^(com|para|toda|de)$/.test(W(j - 2))) { let k = j + 1; while (/^(não|já|também|nunca|só|se)$/.test(W(k))) k++; if (K(k) === 'w' && an[k].length && soV(k) && an[k].filter(fin).length && an[k].every(z => fin(z) && z.p === '1' && z.n === 'p')) { er(k, k, 'gram', true, 'Concordância do verbo com o sujeito', '«A gente» é um sujeito do singular: o verbo vai para a 3.ª pessoa do singular. Num texto de exame, prefere «nós».', 'A gente vai… / Nós vamos…', flexiona(an[k], '3', 's', w[k])); } }
        const DS = DET[l] || (l === 'a' ? { g: 'f', n: 's' } : null);
        if ((j === P0 || W(j - 1) === ',' && l !== 'a') && DS && !/^(do|da|dos|das|no|na|nos|nas|ao|aos|à|às|num|numa|pel[oa]s?|n?dest[ea]s?|n?dess[ea]s?|n[ae].*|d[aeu].*)$/.test(l)) { // Os alunos foi
          let k = j + 1; if (W(k) && DET[W(k)] && /^(meu|minha|teu|tua|seu|sua|noss[oa]|voss[oa]|outr[oa]|mi|te|se)/.test(W(k))) k++;
          const g = DS; const nuc = k; if (/^(do|da|dos|das|de)$/.test(W(k + 1)) && K(k + 2) === 'w' && temN(k + 2)) k += 2;
          if (an[nuc] && an[nuc].some(z => /nc$/.test(z.c)) && an[nuc].some(z => !z.n || z.n === g.n) && (g.n === 'p') === /s$/.test(w[nuc]) && an[k + 1] && !/^(maioria|minoria|parte|metade|maior|grupo|série|conjunto|dezena|centena|número|resto|bando|equipa|par|tipo)$/.test(w[nuc])) {
            let v = k + 1; if (/^(não|já|também|nunca|se)$/.test(W(v))) v++;
            if (g.n === 's' && W(v) === 'contem') er(v, v, 'acento', true, '«Contem» ou «contém»?', '«Contém» é do verbo «conter» (ter dentro) e leva acento: é uma palavra aguda terminada em -em. «Contem» é do verbo «contar».', 'Troca por «tem dentro».', 'contém');
            else if (K(v) === 'w' && W(v + 1) !== 'que' && (W(v) === 'são' || soV(v) && !an[v].some(z => !fin(z))) && !an[v].some(z => conc(z, '3', g.n)) && an[v].filter(z => fin(z) && z.t !== 'i').every(z => /3/.test(z.p))) er(v, v, 'gram', true, 'Concordância do verbo com o sujeito', 'O sujeito «' + fr.slice(j, k + 1).map(z => z.s).join(' ') + '» está no ' + (g.n === 's' ? 'singular' : 'plural') + ', por isso o verbo também tem de estar.', 'Substitui o sujeito por «' + (g.n === 's' ? 'ele/ela' : 'eles/elas') + '».', flexiona(an[v].filter(fin), '3', g.n, w[v]));
            if (j === P0 && !TEMPO.has(w[nuc]) && !/^(manhãs?|tardes?|noites?|vez|vezes|verão|inverno|outono|primavera|domingos?|sábados?|madrugada|altura|momento|instante|século)$/.test(w[nuc]) && W(k + 1) === ',' && K(k + 2) === 'w' && soV(k + 2) && an[k + 2].some(z => fin(z) && conc(z, '3', g.n)) && an[k + 2].every(z => fin(z)) && !fr.slice(k + 2).some(z => z.s === ',')) er(k + 1, k + 1, 'pont', true, 'Vírgula entre o sujeito e o verbo', 'Nunca se separa o sujeito do verbo com uma vírgula.', 'Retira a vírgula.', ' ');
          }
        }
        if (PS && j === P0 && d === ',' && K(j + 2) === 'w' && soV(j + 2) && an[j + 2].some(z => fin(z) && conc(z, PS[0], PS[1])) && !fr.slice(j + 2).some(z => z.s === ',')) er(j + 1, j + 1, 'pont', true, 'Vírgula entre o sujeito e o verbo', 'Nunca se separa o sujeito do verbo com uma vírgula.', 'Retira a vírgula.', ' ');
        // tu … -stes
        if (/stes$/.test(l) && soV(j) && an[j].every(z => z.p === '2' && z.n === 'p') && a !== 'vós' && !fr.some(z => /^vós$/i.test(z.s))) { er(j, j, 'gram', false, '«S» a mais no verbo', 'No pretérito perfeito, a 2.ª pessoa do singular (tu) termina em -ste, sem «s» final. A forma em -stes é de «vós».', 'O sujeito é «tu»? Então retira uma letra.', r(l.slice(0, -1))); continue; }

        // --- auxiliar + infinitivo
        if (/^(vou|vais|vai|vamos|vão|posso|podes|pode|podem|devo|deves|deve|devem)$/.test(l) && K(j + 1) === 'w' && soV(j + 1) && an[j + 1].every(z => fin(z) && /^(p|pc|i)$/.test(z.t)) && !/^(é|há)$/.test(d) && !(l === 'vai' && 0)) { const li = an[j + 1][0].lem; er(j + 1, j + 1, 'gram', true, 'Falta o infinitivo', 'Depois do verbo auxiliar «' + l + '», o verbo principal fica no infinitivo (terminado em -r).', 'Que letra marca o infinitivo?', li); continue; }

        // --- ontem + futuro
        if (/ão$/.test(l) && soV(j) && an[j].every(z => z.t === 'f') && fr.some(z => /^(ontem|anteontem)$/i.test(z.s))) { const u = l.slice(0, -2) + 'am'; er(j, j, 'gram', true, 'Futuro ou passado?', 'A terminação -ão é do futuro (amanhã falarão). Para uma ação passada, usa-se -am (ontem falaram).', '«Ontem» ou «amanhã»?', verbo(u).length ? r(u) : ''); continue; }
        if (/am$/.test(l) && /r/.test(l) && soV(j) && an[j].every(z => /^(pp|pmp)$/.test(z.t)) && fr.some(z => /^amanhã$/i.test(z.s)) && !fr.some(z => /^(ontem|que|para)$/i.test(z.s))) { er(j, j, 'gram', true, 'Futuro ou passado?', 'Para uma ação futura, a terminação é -ão (amanhã falarão). A terminação -am é do passado.', '«Ontem» ou «amanhã»?', r(l.slice(0, -2) + 'ão')); continue; }
        if (/amos$/.test(l) && fr.some(z => /^(ontem|anteontem)$/i.test(z.s)) && soV(j) && an[j].some(z => z.t === 'p') && !an[j].some(z => z.t === 'pp' || z.t === 'pi') && verbo(l.replace(/amos$/, 'ámos')).some(z => z.t === 'pp')) { er(j, j, 'acento', true, 'Presente ou passado?', 'Nos verbos em -ar, a 1.ª pessoa do plural do pretérito perfeito leva acento (ontem falámos), para se distinguir do presente (hoje falamos).', 'A ação já aconteceu.', r(l.replace(/amos$/, 'ámos'))); continue; }

        // --- colocação do pronome
        if (/-/.test(l)) {
          const z = l.match(/^([^-]+)-(me|te|se|lhes?|nos|vos|[oa]s?)$/);
          if (z && verbo(z[1]).length && !(an[j].length && an[j].every(y => /inf|ger/.test(y.t) || !y.c)) && !verbo(z[1]).some(y => /^(inf|ger|i)$/.test(y.t) && y.t !== 'i')) {
            let k = j - 1; const adj = /^(não|nunca|ninguém|jamais|que|quando|porque|embora|quem|onde|enquanto)$/.test(W(k)) ? k : (/^(eu|tu|ele|ela|nós|eles|elas|você|vocês|já|também|ainda|nunca)$/.test(W(k)) && /^(que|quando|porque|embora|se|enquanto|onde)$/.test(W(k - 1))) ? k - 1 : -1;
            if (adj >= 0 && !(w[adj] === 'que' && /^(é|será|foi)$/.test(W(adj - 1)) && 0)) { er(j, j, 'gram', true, 'Lugar do pronome', 'Depois de palavras como «' + w[adj] + '», o pronome vem antes do verbo (próclise).', 'Põe «' + z[2] + '» antes do verbo.', z[2] + ' ' + z[1]); continue; }
          }
        }
        if (/^(me|te|lhe|lhes)$/.test(l) && j === P0 && temF(j + 1)) { er(j, j + 1, 'gram', true, 'Lugar do pronome', 'Em português europeu, a frase não começa por estes pronomes. O pronome vem depois do verbo, ligado por hífen.', 'Coloca o pronome depois do verbo.', cap(w[j + 1]) + '-' + l); continue; }
        if (/^(me|te|lhe|lhes)$/.test(l) && PES[a] && (j - 1 === P0 || /^(,|e|mas)$/.test(W(j - 2))) && temF(j + 1) && !fr.slice(0, j).some(z => ATRA.has(baixa(z.s)))) { er(j, j + 1, 'gram', true, 'Lugar do pronome', 'Em português europeu, numa frase afirmativa simples, o pronome vem depois do verbo, ligado por hífen.', 'Coloca o pronome depois do verbo.', w[j + 1] + '-' + l); continue; }

        // --- gostar de
        if (l === 'que' && an[j - 1] && an[j - 1].some(z => z.c === 'nc') && a !== 'de' && !(temF(j - 1) && !DET[W(j - 2)])) { let k = j + 1; while (/^(eu|tu|ele|ela|nós|eles|elas|mais|menos|não|também|sempre)$/.test(W(k))) k++; if (/^(gosto|gostas|gosta|gostamos|gostam|gostei|gostava|preciso|precisas|precisa|precisamos|precisam)$/.test(W(k)) && !/^(de|do|da|dos|das|disto|disso|muito|imenso|dele|dela)$/.test(W(k + 1)) && !(an[k + 1] && an[k + 1].some(z => z.t === 'inf'))) { er(j, j, 'gram', true, 'Falta a preposição', 'O verbo «' + (/^gost/.test(w[k]) ? 'gostar' : 'precisar') + '» pede a preposição «de». Na oração relativa, ela vem antes de «que».', 'Quem gosta, gosta de…; quem precisa, precisa de…', 'de que'); continue; } }

        // --- vírgula antes de conjunção adversativa ou conclusiva
        if (j > P0 + 1 && K(j - 1) === 'w' && (l === 'mas' && !/^(e|ou|nem|o|um|sim)$/.test(a) || /^(porém|contudo|todavia)$/.test(l) && !/^(e|mas)$/.test(a)) || (l === 'no' && /^(entanto)$/.test(d) && j > P0 && K(j - 1) === 'w' && !/^(e|mas)$/.test(a))) { const nm = l === 'no' ? 'no entanto' : l; E(fr[j - 1].i, x.f, 'pont', l === 'mas', 'Falta a vírgula', 'Antes de «' + nm + '», que introduz uma oposição, escreve-se normalmente vírgula (ou ponto e vírgula).', 'Faz uma pausa antes de «' + nm + '».', fr[j - 1].s + ', ' + o); continue; }
      }

      // --- vírgula depois de conector inicial
      const ini = w.slice(P0, P0 + 5).join(' ') + ' ';
      const cn = ini.match(/^(no entanto|por exemplo|além disso|para além disso|em primeiro lugar|em segundo lugar|em terceiro lugar|por um lado|por outro lado|em suma|em conclusão|para concluir|concluindo|para terminar|por fim|por último|em resumo|resumindo|na minha opinião|do meu ponto de vista|a meu ver|contudo|todavia|porém|ou seja|deste modo|desta forma|assim sendo|em síntese|de facto|com efeito|em contrapartida|primeiramente|infelizmente|felizmente) /);
      if (cn) { const n = cn[1].split(' ').length, k = P0 + n; if (K(k) === 'w' && !(cn[1] === 'por exemplo' && 0) && !/^(de|do|da|dos|das|que|em)$/.test(W(k))) E(fr[P0].i, fr[k - 1].f, 'pont', !/^(por fim|de facto|assim|deste modo|desta forma|por último|felizmente|infelizmente|com efeito|para terminar)/.test(cn[1]), 'Falta a vírgula depois do conector', 'Quando um conector abre a frase, separa-se do resto com uma vírgula.', 'Lê em voz alta: há uma pausa depois do conector.', texto.slice(fr[P0].i, fr[k - 1].f) + ','); }
      // --- oração subordinada anteposta
      if (/^(quando|se|embora|enquanto|caso|como|apesar|logo|assim|sempre)$/.test(w[P0]) && !interrog && pal.length >= 7 && !fr.slice(0, -1).some(z => /^[,;:—–(]$/.test(z.s))) { const nv = fr.filter((z, k) => soV(k) && temF(k)).length; if (nv >= 2 && (!/^(logo|assim|sempre)$/.test(w[P0]) || W(P0 + 1) === 'que') && !(w[P0] === 'como' && nv < 3)) er(P0, P0, 'pont', false, 'Falta uma vírgula na frase?', 'Quando a oração subordinada (começada por «' + w[P0] + '») vem antes da subordinante, separam-se com uma vírgula.', 'Onde acaba a primeira ideia e começa a segunda? É aí que entra a vírgula.', ''); }
      // --- pergunta sem ponto de interrogação
      if (ult.s === '.' && (/^(será que|porque é que|quando é que|como é que|onde é que|quem é que|o que é que|qual é|quais são) /.test(ini) || /^o que é que/.test(w.slice(P0, P0 + 5).join(' ')))) E(ult.i, ult.f, 'pont', true, 'Falta o ponto de interrogação', 'A frase é uma pergunta direta, por isso termina com ponto de interrogação.', 'Lê em voz alta: a entoação sobe no fim.', '?');
      // --- vocativo
      if (/^(olá|adeus|parabéns|obrigado|obrigada|bom dia|boa tarde|boa noite)/.test(ini)) { const k = P0 + (/^bo/.test(ini) ? 2 : 1); if (K(k) === 'w' && (/^[A-ZÀ-Ý]/.test(fr[k].s) || /^(professora?|mãe|pai|amigos?|amigas?|colegas?|avó|avô|querid[oa]s?)$/.test(W(k)))) E(fr[P0].i, fr[k - 1].f, 'pont', true, 'Vírgula no vocativo', 'O vocativo (a pessoa a quem nos dirigimos) separa-se sempre com vírgula.', 'A quem te diriges?', texto.slice(fr[P0].i, fr[k - 1].f) + ','); }
      // --- fim de frase e extensão
      const depois = texto.slice(ult.f);
      if (/^[\wÀ-ÿ]/.test(ult.s) && pal.length >= 5 && (/^\s*$/.test(depois) || /^\s*\n/.test(depois))) E(ult.i, ult.f, 'pont', true, 'Falta a pontuação final', 'Todas as frases terminam com um sinal de pontuação: ponto final, de interrogação, de exclamação ou reticências.', 'A frase afirma, pergunta ou exclama?', ult.s + '.');
      if (ult.s === ',' ) E(ult.i, ult.f, 'pont', false, 'Vírgula no fim', 'Um parágrafo não costuma terminar com vírgula, exceto na saudação de uma carta.', 'A frase terminou?', '.');
      if (pal.length > 45) er(P0, P0, 'pont', false, 'Frase muito longa', 'Esta frase tem ' + pal.length + ' palavras. As frases muito longas são difíceis de seguir e costumam esconder falhas de pontuação.', 'Onde podes pôr um ponto final e começar uma frase nova?', '');
    }
    return out.sort((a, b) => a.i - b.i);
  }
  function q1(d) { return d && d.n === 's' && d.g === 'm'; }
  // procura a forma do mesmo verbo e tempo para outra pessoa
  function flexiona(as, p, n, orig) {
    const a = as.filter(z => z.lem && /^(p|pp|pi|f|c|pc|pic|fc)$/.test(z.t)).sort((x, y) => 'ppi'.indexOf(y.t) - 'ppi'.indexOf(x.t))[0]; if (!a) return '';
    const cand = [];
    for (const [w, es] of IRREG.get(a.lem) || []) if (es.t === a.t && conc(es, p, n)) cand.push(w);
    if (!cand.length) for (const [fl, b] of dic.get(a.lem) || []) if (b.c === 'v') for (const [po, rs] of suf) for (const r of rs) if (fl.includes(r.fl) && r.tag.T === a.t && r.tag.P && r.tag.P.split('_').includes(p) && r.tag.N === n && !po.includes('-') && a.lem.endsWith(r.tira) && (!r.cond || r.cond.test(a.lem))) cand.push(a.lem.slice(0, a.lem.length - r.tira.length) + po);
    return cand[0] || '';
  }
  const IRREG = new Map();
  for (const [w, es] of dic) for (const [, b] of es) if (b.lem && b.p) { if (!IRREG.has(b.lem)) IRREG.set(b.lem, []); IRREG.get(b.lem).push([w, b]); }

  // ---------- decisão pelo contexto (palavras que existem com e sem acento)
  const MOD = typeof MODELO !== 'undefined' ? MODELO : { m: {}, s: {} };
  const PESOS = MOD.m, memoC = new Map();
  function classe(l, o) { // classe gramatical resumida, tolerante à falta de acentos
    const k = l + (o !== l ? '^' : ''); if (memoC.has(k)) return memoC.get(k);
    let a = analisa(o); if (!a.length) { const z = varAcento(l).filter(x => rank.has(x) && exata(x).length).sort((x, y) => peso(x) - peso(y))[0]; if (z) a = exata(z); }
    const c = new Set(); let g = new Set(), n = new Set();
    for (const x of a) { if (x.c === 'v') c.add(/^(inf|ger|ppa)$/.test(x.t) ? x.t : 'v' + (x.p || '').replace('_', '') + x.n); else c.add({ nc: 'N', a_nc: 'N', adj: 'A', np: 'P' }[x.c] || x.c); if (/^(nc|a_nc|adj|np)$/.test(x.c) || x.t === 'ppa') { g.add(x.g || '_'); n.add(x.n || '_'); } }
    const r = !a.length ? (o !== l ? 'NP' : 'U') : [...c].sort().join('+') + (g.size ? '/' + [...g].sort().join('') + [...n].sort().join('') : '');
    memoC.set(k, r); return r;
  }
  const PARES = MOD.p || {}, BIG = MOD.b || {}, RARAS = new Set((MOD.r || '').split(' '));
  const LUG = new Set('portugal lisboa porto elvas évora borba estremoz portalegre beja coimbra braga faro setúbal aveiro leiria algarve alentejo espanha badajoz europa frança brasil matemática português inglês camões pessoa natal páscoa'.split(' '));
  const LIM = /^[.,;:!?…()«»“”"—–]+$/;
  function sinais(fr, j) { // características do contexto da palavra j
    const lw = k => k < 0 ? '<' : k >= fr.length ? '>' : fr[k].k === 'n' ? '#' : semAc(baixa(fr[k].s));
    const cl = k => k < 0 ? '<' : k >= fr.length ? '>' : fr[k].k === 'n' ? '#' : fr[k].k === 'p' ? fr[k].s : classe(baixa(fr[k].s), fr[k].s);
    const soFin = k => /^(v[^\/+]*)(\+v[^\/+]*)*$/.test(cl(k));
    let ve = 0, vd = 0, se = '', q;
    for (q = j - 1; q >= 0 && !LIM.test(fr[q].s) && !/^(que|e|mas|porque|quando)$/.test(lw(q)); q--) { if (soFin(q)) ve = 1; } const lim = q < 0 ? '<' : lw(q);
    for (q = j + 1; q < fr.length && !LIM.test(fr[q].s) && !/^(que|mas|porque|quando)$/.test(lw(q)); q++) if (soFin(q)) { vd = 1; break; }
    const a = lw(j - 1), b = lw(j - 2), d = lw(j + 1), e = lw(j + 2), A = cl(j - 1), B = cl(j - 2), C = cl(j + 1), G = cl(j + 2);
    const VB = /^(é|são|era|eram|foi|foram|está|estão|tem|têm|há|vai|vão|fica|ser|sou|és|somos)$/, vf = k => soFin(k) || VB.test(baixa(fr[k].s));
    let te = 0, td = 0, vl = '', ob = 0; for (q = j - 1; q >= 0; q--) { if (vf(q)) { te++; } if (!vl && !/[.;:!?]/.test(fr[q].s)) { const z = fr[q].k === 'w' && analisa(fr[q].s).find(x => x.c === 'v' && x.lem); if (z && (soFin(q) || /inf|ger/.test(z.t))) vl = semAc(z.lem); else if (/^[NA]/.test(cl(q))) ob = 1; } }
    for (q = j + 1; q < fr.length; q++) if (vf(q)) td++; te = Math.min(te, 2); td = Math.min(td, 2);
    let v1 = 0; for (q = j - 1; q >= 0 && !/^([,.;:!?()«»]|que|porque|quando|onde|se)$/.test(fr[q].s); q--) if (vf(q)) v1++; v1 = Math.min(v1, 2);
    let v2 = 0; for (q = j + 1; q < fr.length && !/^([,.;:!?()«»]|que|porque|quando|onde|se)$/.test(fr[q].s); q++) if (vf(q)) v2++; v2 = Math.min(v2, 2);
    const co = x => x.replace(/\/.*/, '').replace(/v[123]+[sp]/g, 'v').split('+').filter((z, i, t) => t.indexOf(z) === i).join('+'), cA = co(A), cC = co(C), gC = (C.match(/\/(.*)/) || ['', ''])[1], gA = (A.match(/\/(.*)/) || ['', ''])[1];
    const pz = fr[j - 1] && fr[j - 1].k === 'w' ? analisa(fr[j - 1].s).find(x => x.lem) : null, lp = pz ? semAc(pz.lem) : a;
    // sujeito nominal provável antes: último determinante da oração
    let nu = ''; for (q = j - 1; q >= 0 && q > j - 9 && !/^[.;:!?]$/.test(fr[q].s); q--) { const z = DET[baixa(fr[q].s)]; if (z && !/^(d|n|pel|ao|à|num|dum)/.test(lw(q))) { nu = z.n; if (!/^(do|da|dos|das|de)$/.test(lw(q - 1))) { se = z.n; break; } } if (/^(eles|elas|voces)$/.test(lw(q))) { se = 'p'; break; } if (/^(ele|ela|voce)$/.test(lw(q))) { se = 's'; break; } }
    return ['_', 'a=' + a, 'd=' + d, 'ba=' + b + ' ' + a, 'de=' + d + ' ' + e, 'ad=' + a + ' ' + d, 'b=' + b, 'e=' + e, 'A=' + A, 'C=' + C, 'G=' + G, 'AC=' + A + '|' + C, 'BA=' + B + '|' + A, 'CG=' + C + '|' + G, 'aC=' + a + '|' + C, 'Ad=' + A + '|' + d, 'v=' + ve + vd, 'vA=' + ve + vd + A, 'vC=' + ve + vd + C, 'l=' + lim + ve + vd, 's=' + se + nu, 't=' + te + td, 'w=' + v1 + v2, 'wA=' + v1 + v2 + cA, 'wC=' + v1 + v2 + cC, 'wAC=' + v1 + v2 + cA + '|' + cC, 'c=' + cA + '|' + cC, 'eq=' + (cA === cC) + (gA === gC) + v1 + v2, 'lp=' + lp + '|' + cC, 'lg=' + lp + '|' + gC, 'cg=' + cA + '|' + gC, 'vl=' + vl + ob, 'vg=' + vl + ob + '|' + gC, 'ob=' + ob + cA + '|' + gC];
  }
  function prob(mod, fr, j) { const W = PESOS[mod]; if (!W) return .5; let z = 0; for (const x of sinais(fr, j)) z += W[x] || 0; return 1 / (1 + Math.exp(-z)); }

  const conta = t => (t.match(/\S+/g) || []).filter(x => /[A-Za-zÀ-ÿ0-9]/.test(x)).length;
  return { _: { tokens, frases, sinais, classe, varAcento, exata, rank, semAc, prob, analisa, DET, PES, TEMPO, NUMP, flexiona }, rever, conta, conhecida, analisa, sugere };
})();
if (typeof module !== 'undefined') module.exports = Motor;
