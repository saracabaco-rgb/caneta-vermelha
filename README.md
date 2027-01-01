# Caneta Vermelha

Aplicação de autocorreção da escrita em português europeu, para alunos do ensino básico e secundário.

A aplicação não corrige pelo aluno. Primeiro, ele procura os erros sozinho. Depois, recebe ajuda gradual: o número de erros, o sublinhado, uma pista e, só no fim, a solução.

## O que faz

- Assinala erros de ortografia, acentuação, gramática e pontuação, com a explicação da regra. Não deteta todos os erros.
- Sugere alternativas para palavras vagas e repetidas.
- Compara a primeira e a última versão do texto.
- Pede ao aluno que explique o que aprendeu.
- Junta as duas versões, o relatório e a sequência das correções num só botão: «Copiar tudo para a professora».
- Mostra o relatório antes do envio, permite guardá-lo num ficheiro e avisa se o aluno fechar a página sem o copiar ou guardar.

## Como usar

Abre `index.html` num navegador. Funciona sem internet e sem contas, desde que os ficheiros fiquem todos na mesma pasta.

Podes acrescentar ao endereço:

| Final do endereço | Efeito |
|---|---|
| `#2ciclo`, `#3ciclo`, `#secundario` | Escolhe o nível |
| `#sem-solucoes` | Dá pistas, mas não mostra a solução |
| `#so-procura` | Mostra só o número de erros |

Também se combinam: `#3ciclo-sem-solucoes`.

## Privacidade

Os textos ficam no navegador do aluno e não são enviados para lado nenhum. Se o aluno guardar o relatório num ficheiro, este fica no computador: em computadores partilhados, deve ser apagado no fim. A aplicação não usa inteligência artificial generativa com os alunos.

**Este repositório não deve conter textos, códigos, relatórios nem outros dados de alunos.**

## Ficheiros

| Ficheiro | Conteúdo |
|---|---|
| `index.html` | Página e aspeto |
| `app.js` | Fases de trabalho, registo e relatório |
| `motor.js`, `sintaxe.js` | Regras de revisão |
| `banco.js` | Banco de palavras, que pode ser editado |
| `dicionario.js`, `modelo.js` | Dicionário e modelo para os acentos |
| `fontes/` | Tipo de letra |

## Créditos

- Dicionário: Projeto Natura, Universidade do Minho (GPL/LGPL/MPL)
- Frequência das palavras: FrequencyWords (CC BY-SA 4.0)
- Acentuação pelo contexto: modelo treinado nos corpora UD Portuguese Bosque, GSD e PUD (CC BY-SA) e Porttinari (CC BY)
- Tipo de letra: Atkinson Hyperlegible, Braille Institute (SIL Open Font License)

A aplicação foi programada com o apoio do Claude (Anthropic).
