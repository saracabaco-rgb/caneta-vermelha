// Banco de palavras da Caneta Vermelha. As listas de cima podem ser editadas pela professora.
var Banco = (function () {
  // CONECTORES: [formas, a partir de quantas vezes avisa, pergunta, alternativas com o uso]
  const CONECTORES = [
    ['depois', 2, 'O que acontece a seguir, e quando?', 'em seguida; mais tarde; pouco depois; assim que…; por fim (só na última ação)'],
    ['mas', 3, 'Que ideia se opõe à anterior?', 'porém; contudo; no entanto (escrevem-se entre pontuação); embora + conjuntivo («embora chovesse»)'],
    ['então', 2, 'É uma consequência ou um momento?', 'consequência: por isso, assim, por conseguinte; momento: nesse instante, nessa altura'],
    ['porque', 3, 'Qual é a causa?', 'pois; já que; uma vez que; como… (no início da frase)'],
    ['por isso', 3, 'Qual é a consequência?', 'assim; por essa razão; de modo que; por conseguinte'],
    ['também', 3, 'Que informação estás a acrescentar?', 'além disso; igualmente; do mesmo modo; não só… mas também'],
    ['quando', 3, 'As ações são ao mesmo tempo ou uma a seguir à outra?', 'enquanto (ao mesmo tempo); assim que, mal, logo que (imediatamente a seguir)']
  ];
  // VAGAS: [nome, formas, a partir de quantas vezes avisa, pergunta, alternativas]
  const VAGAS = [
    ['coisa', 'coisa coisas', 1, 'Que coisa é, ao certo?', 'objeto; assunto; situação; acontecimento; ideia; problema'],
    ['cena', 'cena cenas', 1, 'De que estás a falar? Se é a cena de uma peça ou de um filme, mantém a palavra.', 'situação; episódio; momento; problema; objeto'],
    ['bom', 'bom boa bons boas', 1, 'Bom em que sentido?', 'pessoa: generosa, simpática; comida: saborosa; tempo: ameno, agradável; mar: calmo; trabalho: cuidado, completo'],
    ['mau', 'mau má maus más', 1, 'Mau em que sentido?', 'pessoa: cruel, injusta; tempo: chuvoso, tempestuoso; cheiro: desagradável; resultado: fraco, insuficiente'],
    ['bonito', 'bonito bonita bonitos bonitas', 1, 'O que o torna bonito?', 'belo; encantador; elegante; colorido; harmonioso; deslumbrante'],
    ['feio', 'feio feia feios feias', 1, 'O que o torna feio?', 'desagradável; degradado; assustador; descuidado; sombrio'],
    ['giro', 'giro gira giros giras', 1, 'É uma palavra da conversa. Como dirias num texto?', 'engraçado; interessante; atraente; divertido; original'],
    ['fixe', 'fixe fixes', 1, 'É uma palavra da conversa. Como dirias num texto?', 'divertido; simpático; interessante; entusiasmante'],
    ['grande', 'grande grandes', 2, 'Grande em tamanho, em importância ou em intensidade?', 'tamanho: enorme, vasto, alto; importância: notável, célebre; intensidade: profundo, intenso'],
    ['pequeno', 'pequeno pequena pequenos pequenas', 2, 'Pequeno em tamanho, em duração ou em importância?', 'minúsculo; reduzido; estreito; breve; ligeiro'],
    ['feliz', 'feliz felizes contente contentes', 2, 'Que tipo de alegria sente?', 'alegre; satisfeito; entusiasmado; radiante; aliviado; orgulhoso'],
    ['triste', 'triste tristes', 2, 'Que tipo de tristeza sente?', 'desanimado; abatido; desiludido; melancólico; angustiado'],
    ['muito', 'muito muita muitos muitas', 3, 'Consegues dizer o mesmo com uma palavra mais forte?', 'bastante; extremamente; imenso; ou troca «muito grande» por «enorme», «muito cansado» por «exausto»'],
    ['dizer', 'disse disseste dissemos disseram diz dizes dizemos dizem dizia diziam dizer dizendo', 2, 'De que modo falou?', 'afirmar; responder; perguntar; explicar; gritar; murmurar; confessar; exclamar'],
    ['fazer', 'fazer faço fazes faz fazemos fazem fiz fizeste fez fizemos fizeram fazia fazias faziam fazendo', 2, 'Que ação é, ao certo?', 'realizar; construir; preparar; criar; praticar; provocar; desenhar'],
    ['ver', 'ver vejo vês vê vemos veem vi viste viu vimos viram', 3, 'Viu de relance ou com atenção?', 'observar; avistar; reparar em; contemplar; descobrir; espreitar'],
    ['gostar', 'gostar gosto gostas gosta gostamos gostam gostei gostaste gostou gostaram gostava gostavam', 2, 'Gosta muito, prefere ou admira?', 'apreciar; adorar; preferir; admirar; interessar-se por'],
    ['pôr', 'pôr ponho pões põe pomos põem pus puseste pôs pusemos puseram punha meter meto metes mete metem meti meteu meteram', 2, 'De que modo o fez?', 'colocar; pousar; guardar; introduzir; pendurar; vestir; espalhar'],
    ['ir', 'fui foste fomos vou vais vamos ia ias iam', 4, 'Como se deslocou?', 'caminhar; dirigir-se a; seguir; partir; correr; viajar; avançar'],
    ['pessoa', 'pessoa pessoas', 2, 'Quem são?', 'habitante; morador; visitante; passageiro; vizinho; cidadão; jovem']
  ];
  // SECUNDARIO: palavras a variar em textos de exposição, apreciação crítica e opinião (só no nível secundário)
  const SECUNDARIO = [
    ['mostrar', 'mostra mostram mostrar mostrou mostrava mostrando', 2, 'O texto sugere, prova ou destaca?', 'evidenciar; revelar; sugerir; ilustrar; comprovar; salientar'],
    ['falar', 'fala falam falar falou falava', 2, 'De que modo é tratado o tema?', 'abordar; tratar; referir; refletir sobre; aludir a; debater'],
    ['achar', 'acho achamos', 1, 'Num texto formal, que verbo mostra melhor a tua posição?', 'considerar; defender; sustentar; entender'],
    ['importante', 'importante importantes', 2, 'Importante porquê e para quem?', 'determinante; decisivo; fundamental; significativo; relevante'],
    ['coisas do texto', 'aspeto aspetos', 3, 'Que aspeto é, ao certo?', 'traço; característica; dimensão; recurso; questão'],
    ['ter', 'tem têm', 5, 'Possui, apresenta ou contém?', 'apresentar; possuir; conter; revelar; incluir']
  ];
  // VARIEDADES: forma do Brasil > forma usada em Portugal
  const VARIEDADES = `ônibus>autocarro|autocarros
onibus>autocarro
geladeira>frigorífico
geladeiras>frigoríficos
trem>comboio
trens>comboios
bonde>elétrico
metrô>metro
caminhão>camião
caminhões>camiões
carona>boleia
pedestre>peão
pedestres>peões
banheiro>casa de banho
banheiros>casas de banho
xícara>chávena
xícaras>chávenas
suco>sumo
sucos>sumos
abacaxi>ananás
cardápio>ementa
garçom>empregado de mesa
açougue>talho
lanchonete>café|snack-bar
café da manhã>pequeno-almoço
esporte>desporto
esportes>desportos
esportivo>desportivo
esportiva>desportiva
gol>golo
gols>golos
goleiro>guarda-redes
torcedor>adepto
torcedores>adeptos
equipe>equipa
equipes>equipas
usuário>utilizador
usuários>utilizadores
aplicativo>aplicação
aplicativos>aplicações
deletar>apagar
deletei>apaguei
deletou>apagou
mídia>meios de comunicação|media
mídias>meios de comunicação|media
videogame>videojogo|consola
videogames>videojogos|consolas
fone de ouvido>auscultadores
fones de ouvido>auscultadores
quadrinhos>banda desenhada
gibi>livro de banda desenhada
planejar>planear
planejamento>planeamento
planejou>planeou
registro>registo
registros>registos
registrar>registar
registrou>registou
contato>contacto
contatos>contactos
seção>secção
seções>secções
úmido>húmido
úmida>húmida
umidade>humidade
conosco>connosco
dezesseis>dezasseis
dezessete>dezassete
dezenove>dezanove
quatorze>catorze
marrom>castanho
grampeador>agrafador
camiseta>t-shirt|camisola
moletom>camisola
papai>pai|papá
mamãe>mãe|mamã
galera>malta|pessoal
bacana>fixe|interessante
bagunça>desarrumação|confusão
cadê>onde está
vitrine>montra
xampu>champô
de fato>de facto
o fato de>o facto de
pelo fato de>pelo facto de
que legal>que fixe|que divertido
muito legal>muito fixe|muito divertido
super legal>muito fixe|muito divertido`;
  // Palavras que só são da outra variedade em certos contextos: [expressão regular, forma em Portugal]
  const CONTEXTO = [
    [/^(?:o|um|meu|teu|seu|no|do|ao|pelo|num|dum|este|esse|aquele|novo|outro)$/, 'celular', 'telemóvel'], [/^(?:os|uns|meus|teus|seus|nos|dos|aos|pelos|estes|esses|aqueles)$/, 'celulares', 'telemóveis'],
    [/^(?:a|na|da|pela|à|numa)$/, 'grama', 'relva'], [/^(?:o|um|meu|teu|seu|no|do|ao|pelo|este|esse|nosso)$/, 'time', 'equipa']
  ];
  const TEXTO = {
    lex: 'Esta forma pertence ao português do Brasil. Não é um erro: é outra variedade da nossa língua. Num texto escolar em Portugal, usa a forma do português europeu.',
    gra: 'Esta grafia é a do português do Brasil. Não é um erro: é outra variedade da nossa língua. Em Portugal, a palavra escreve-se de outra maneira.',
    pro: 'No português do Brasil, o pronome pode vir antes do verbo. Não é um erro: é outra variedade. Num texto escolar em Portugal, vem depois do verbo, ligado por hífen.',
    ger: 'Esta construção usa-se no português do Brasil e também no Alentejo e noutras regiões do sul de Portugal. Não é um erro. No português padrão escrito em Portugal, usa-se «estar a» e o infinitivo.'
  };

  const bx = s => s.toLowerCase(), ESC = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), L = 'A-Za-zÀ-ÖØ-öø-ÿ';
  const maius = (o, s) => /^[A-ZÀ-Ý]/.test(o) ? s[0].toUpperCase() + s.slice(1) : s;
  const VAR = VARIEDADES.split('\n').map(x => { const [a, b] = x.split('>'); return [a, b.split('|')]; }).sort((a, b) => b[0].length - a[0].length);
  const mapaVar = new Map(VAR), reVar = new RegExp('(?<![' + L + '-])(' + VAR.map(x => ESC(x[0]).replace(/ /g, '\\s+')).join('|') + ')(?![' + L + '-])', 'gi');
  const ESTAR = /^(estou|estás|está|estamos|estão|estava|estavas|estávamos|estavam|estive|esteve|estiveram|estarei|estará|estar|esteja|estejam)$/;
  const FUNC = new Set(('ser estar ter haver ir vir poder dever querer ficar fazer dizer dar um uma dois três primeiro segundo ano dia vez parte outro mesmo todo cada tudo nada nunca sempre ainda aqui ali assim agora hoje ontem amanhã antes depois então quando porque também para como mais menos muito pouco bem mal até desde sobre entre contra durante sem com por não sim que quem onde qual meu teu seu nosso este esse aquele isto isso aquilo ele ela eles elas alguém ninguém algum nenhum tão tanto quase apenas logo já só enquanto embora porém contudo').split(' '));

  function variedades(t, base) {
    const out = [], livre = (i, f) => !out.some(o => i < o.f && f > o.i);
    const V = (i, f, ex, sol, pista) => { if (livre(i, f)) out.push({ i, f, tipo: 'var', certo: false, titulo: 'Outra variedade', explica: ex, pista: pista || 'Como se diz em Portugal? Pensa em como a palavra aparece nos teus livros.', sol, txt: t.slice(i, f) }); };
    let m; reVar.lastIndex = 0;
    while ((m = reVar.exec(t))) { const k = bx(m[0]).replace(/\s+/g, ' '), s = mapaVar.get(k); if (!s) continue; const g = /^(registr|contato|seç|úmid|umid|planej|dezes|dezen|quatorze|conosco|equipe|de fato|o fato|pelo fato)/.test(k); V(m.index, m.index + m[0].length, g ? TEXTO.gra : TEXTO.lex, s.map(x => maius(m[0], x)), g ? 'Só mudam algumas letras.' : ''); }
    for (const fr of Motor._.frases(Motor._.tokens(t))) fr.forEach((x, j) => {
      if (x.k !== 'w') return; const l = bx(x.s), a = fr[j - 1], al = a ? bx(a.s) : '';
      for (const [re, p, s] of CONTEXTO) if (l === p && re.test(al)) V(x.i, x.f, TEXTO.lex, [s]);
      let g = j + 1; if (ESTAR.test(l)) { while (fr[g] && /^(sempre|já|ainda|agora|só|mesmo|quase|todos|todas|não)$/.test(bx(fr[g].s))) g++; const y = fr[g], v = y && y.k === 'w' && /[aeio]ndo$/.test(bx(y.s)) && Motor.analisa(y.s).find(z => z.t === 'g'); if (v) { const inf = v.lem || bx(y.s).replace(/ndo$/, 'r'), meio = t.slice(x.f, y.i); V(x.i, y.f, TEXTO.ger, [x.s + meio + 'a ' + inf], 'Usa «' + l + ' a…» e o verbo no infinitivo.'); } }
    });
    base.forEach(o => { // o que o motor já assinalava como grafia ou ordem do Brasil passa a esta categoria
      if (/grafia com circunflexo é a brasileira/.test(o.explica)) V(o.i, o.f, TEXTO.gra, o.sol.slice(0, 1), o.pista);
      else if (o.titulo === 'Lugar do pronome' && /^Em português europeu/.test(o.explica)) V(o.i, o.f, TEXTO.pro, o.sol, o.pista);
    });
    return out;
  }

  function riqueza(t, tapadas, nivel) {
    const out = [], n = Motor.conta(t), folga = Math.floor(n / 200), fr = Motor._.frases(Motor._.tokens(t)), pos = new Map();
    const fora = x => tapadas.some(o => x.i < o.f && x.f > o.i);
    fr.forEach(f => f.forEach((x, j) => { if (x.k !== 'w' || fora(x)) return; const l = bx(x.s); if (!pos.has(l)) pos.set(l, []); pos.get(l).push({ i: x.i, f: x.f, a: f[j - 1] ? bx(f[j - 1].s) : '', d: f[j + 1] ? bx(f[j + 1].s) : '', s: x.s, ini: !f.slice(0, j).some(z => z.k === 'w') }); }));
    const S = (id, tipo, titulo, explica, pista, oc, nome) => out.push({ id, i: oc[0].i, f: oc[0].f, mais: oc.slice(1).map(o => ({ i: o.i, f: o.f })), tipo, certo: false, titulo, explica, pista, sol: [], txt: nome, vezes: oc.length });
    const usadas = new Set();
    for (const [c, min, perg, alt] of CONECTORES) {
      let oc;
      if (c.includes(' ')) { const [p, q] = c.split(' '); oc = (pos.get(p) || []).filter(o => o.d === q); }
      else oc = (pos.get(c) || []).filter(o => !(c === 'mas' && o.d === 'também') && !(c === 'então' && /^(até|desde)$/.test(o.a)));
      c.split(' ').forEach(x => usadas.add(x));
      if (oc.length >= min + folga) S('rep|' + c, 'rep', 'Conector repetido', 'Usaste «' + c + '» ' + oc.length + ' vezes. ' + perg + ' Podes manter uma e mudar as outras.', alt + '. Confirma se a ligação entre as ideias continua certa.', oc, c);
    }
    for (const [nome, formas, min, perg, alt] of nivel === 'sec' ? VAGAS.concat(SECUNDARIO) : VAGAS) {
      let oc = []; formas.split(' ').forEach(x => { usadas.add(x); (pos.get(x) || []).forEach(o => oc.push(o)); });
      oc = oc.filter(o => {
        const l = bx(o.s);
        if (nome === 'bom' && /^(dia|tarde|noite|senso|sorte|gosto|vontade|parte)$/.test(o.d)) return false;
        if (nome === 'muito' && o.a === 'há') return false;
        if (nome === 'giro' && /^(que|se|não)$/.test(o.a)) return false;
        if (l === 'gosto' && /^(o|um|bom|do|ao|com|mau)$/.test(o.a)) return false;
        if (l === 'foste' || l === 'fui' || l === 'fomos') return /^(a|à|ao|às|aos|para|até|com|ter|embora)$/.test(o.d);
        if (nome === 'ir' && !/^(a|à|ao|às|aos|para|até|embora)$/.test(o.d)) return false;
        if (l === 'vimos' && /^(da|do|de|das|dos)$/.test(o.d)) return false;
        return true;
      }).sort((a, b) => a.i - b.i);
      if (oc.length >= (min > 1 ? min + folga : 1)) S('voc|' + nome, 'voc', oc.length > 1 ? 'Palavra vaga e repetida' : 'Palavra vaga', (oc.length > 1 ? 'Esta palavra aparece ' + oc.length + ' vezes e pode querer dizer muitas coisas. ' : 'Esta palavra pode querer dizer muitas coisas. ') + perg, alt + '. Escolhe só se servir ao que queres dizer.', oc, bx(oc[0].s));
    }
    // outras palavras de conteúdo repetidas (nomes e adjetivos)
    const lem = new Map();
    pos.forEach((oc, l) => {
      if (l.length < 3 || usadas.has(l) || FUNC.has(l) || l.includes('-')) return;
      const an = Motor.analisa(l).filter(a => a.c); if (!an.length || !an.some(a => /^(nc|adj|a_nc)$/.test(a.c)) || an.some(a => !/^(nc|adj|a_nc|v|np)$/.test(a.c))) return;
      const b = an.find(a => /^(nc|adj|a_nc)$/.test(a.c)).lem || l; if (FUNC.has(b)) return;
      const c = oc.filter(o => !/^[A-ZÀ-Ý]/.test(o.s) || o.ini); if (!lem.has(b)) lem.set(b, []); lem.get(b).push(...c);
    });
    [...lem].filter(([, o]) => o.length >= 3 + folga).sort((a, b) => b[1].length - a[1].length).slice(0, 4).forEach(([b, oc]) => { oc.sort((x, y) => x.i - y.i); S('rep|' + b, 'rep', 'Palavra repetida no texto', 'Usaste «' + bx(oc[0].s) + '» ' + oc.length + ' vezes. O leitor já sabe de que falas. Precisas de a repetir sempre?', 'Troca por um pronome (ele, ela, o, lhe), usa um sinónimo ou junta duas frases para não a repetir.', oc, bx(oc[0].s)); });
    return out;
  }

  function rever(t, nivel) {
    const s = Sintaxe.rever(t), base = s.concat(Motor.rever(t).filter(o => !(s.juntos.includes(o.i) && /^e$/i.test(o.txt)) && !s.some(x => o.i < x.f && o.f > x.i))), v = variedades(t, base), b2 = base.filter(o => !v.some(x => o.i < x.f && o.f > x.i));
    return b2.concat(v, riqueza(t, v, nivel)).sort((a, b) => a.i - b.i);
  }
  return { _s: t => Sintaxe.rever(t), rever, CONECTORES, VAGAS, SECUNDARIO, VAR, CONTEXTO };
})();
if (typeof module !== 'undefined') module.exports = Banco;
