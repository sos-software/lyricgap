# Versa

*Aprenda idiomas verso a verso.* Por **Sóstenes Rondena**.

Jogo para aprender idiomas completando a letra de músicas do YouTube. A música toca, a frase aparece com uma lacuna e você completa a palavra que falta.

**Jogar:** https://sos-software.github.io/lyricgap/

---

## Sumário

- [Como jogar](#como-jogar)
- [Modos de jogo](#modos-de-jogo)
- [Controles](#controles)
- [Catálogo de músicas](#catálogo-de-músicas)
- [Biblioteca: favoritos, playlists e frases salvas](#biblioteca-favoritos-playlists-e-frases-salvas)
- [Progresso: contadores, meta diária e heatmap](#progresso-contadores-meta-diária-e-heatmap)
- [De onde vêm a letra, a tradução e a busca](#de-onde-vêm-a-letra-a-tradução-e-a-busca)
- [Usar no iPhone (tela cheia)](#usar-no-iphone-tela-cheia)
- [Versões e atualização](#versões-e-atualização)
- [Anúncios e YouTube Premium](#anúncios-e-youtube-premium)
- [Backup e troca de aparelho](#backup-e-troca-de-aparelho)
- [Configurações](#configurações)
- [Rodar localmente](#rodar-localmente)
- [Estrutura do código](#estrutura-do-código)
- [Limitações conhecidas](#limitações-conhecidas)
- [Ideias futuras](#ideias-futuras)

---

## Como jogar

1. **Busque a música** na caixa de busca da tela inicial, ou cole um link do YouTube nela.
2. **Letra:** o app procura a letra sincronizada automaticamente.
   - **Achou:** toque no resultado marcado como *SINCRONIZADA*.
   - **Não achou:** vá em **Colar**, cole a letra (uma frase por linha) e faça a **sincronização**. Dê play e toque **MARCAR** no instante em que cada frase começa. É feito uma vez só e fica salvo.
3. Toque em **▶ Jogar** (lacunas) ou em **🎤 Karaokê** (só cantar junto, com tradução).
4. Se o clipe tiver uma introdução longa, toque em **⏭ Pular para a letra** (aparece sobre o vídeo).
5. No fim aparecem pontos, palavras certas, erros, precisão, recorde e a lista de **palavras para revisar**.

### Pontuação

Contadores simples, sem números inflados:

| Ação | Pontos |
|---|---|
| Palavra certa | **+1** |
| Música completa (jogada até o fim) | **+10** |

Na tela de jogo ficam três contadores: **✓ certas**, **✗ erros** e **🔥 acertos seguidos**. O recorde de cada música é o maior total de pontos. Dica, velocidade e tempo de resposta não mudam os pontos. O XP do nível usa a mesma regra.

### As três claves

Cada música vale até **3 claves** por nível, como as estrelas de um jogo:

- **1ª clave:** jogar a música até o fim.
- **2ª clave:** até o fim, com no máximo 3 erros.
- **3ª clave:** até o fim, sem nenhum erro.

Conta como erro cada resposta errada (no modo Pausa, cada tentativa errada), cada palavra perdida e cada dica usada. No topo do jogo aparecem as claves que ainda estão ao seu alcance; quando você perde uma, ela balança e se apaga.

Cada nível guarda as suas claves (a mesma música no Fácil, no Médio e no Difícil vale até 9). A tela antes de jogar mostra as claves que você já tem em cada nível. Saves antigos com ouro, prata e bronze viram 3, 2 e 1 claves.

**Fim da música:** uma tela só, com as claves acendendo uma a uma, uma frase ("Muito bem!"), as palavras certas e o XP, e uma linha dizendo o que falta para a próxima clave. Três botões: *Próxima música* (em playlists), *Jogar de novo* e *Sair*.

**Versos errados vão para Frases:** cada verso com uma palavra errada ou perdida entra sozinho em Frases, com a palavra marcada e o trecho da música para ouvir e treinar. Não há mais rodada de revisão no fim.

**Ranking:** em ⚙ Progresso → *Ranking*. Mostra suas músicas pela melhor pontuação ou pelas claves, e o total de claves coletadas. É pessoal, fica no aparelho.

### Pausa e encerrar

O botão **Sair** (✕), na barra de baixo junto de Pausa e Pular (no jogo e no karaokê), abre o menu **Pausado**: *Continuar*, *Recomeçar a música*, *Configurações* e *Encerrar e ver resultado*. O menu também abre sozinho se você sai do app no meio da música. Encerrando, aparece o resultado parcial: as palavras certas já contam no progresso, mas o bônus de +10 fica só para quem termina a música.

### Traduzir para…

No menu ⋯ de cada música, **Traduzir para** escolhe o idioma da tradução: português (padrão), inglês, espanhol, francês, italiano, alemão, japonês ou coreano. A escolha fica salva na música. A tradução automática usa esse idioma; as expressões do catálogo continuam em português. Fica no menu ⋯ da música. As traduções ficam guardadas por par de idiomas, e as que já existiam (para português) continuam valendo.

### Modo karaokê

A música toca e a **letra inteira rola sozinha**, com o verso cantado em destaque. O botão no topo alterna a tradução: **ao lado**, **abaixo** ou **sem tradução**. Tocar num verso pula para ele; ⏮/⏭ vão para o verso anterior/próximo; 🔖 salva a frase. No PC: espaço pausa, ← → trocam de verso. Não tem lacunas nem pontos.

## Modos de jogo

### Ritmo

| Modo | Como funciona |
|---|---|
| **🌊 Fluxo** | A música **nunca para**. As opções aparecem enquanto o verso toca. Acertou: +1 e sequência 🔥. Errou: a opção treme em vermelho, a certa acende em verde e a música segue **sem voltar**. Se o verso passar sem resposta, a palavra é revelada em silêncio. O anel do botão central mostra o tempo restante do verso. |
| **⏸ Pausa** (padrão) | O vídeo **pausa no fim de cada frase** com lacuna. Acertou: continua. Errou: **volta a frase** e toca de novo. Na 3ª vez que errar, a resposta aparece. Se você demorar, o trecho repete sozinho (padrão: 8s, configurável). |

### Forma de responder

- **Múltipla escolha** (padrão): 4 opções em formato de **cruz**. No PC, as setas ↑ ← → ↓ ou as teclas 1 a 4 escolhem a opção.
- **Digitando**: pequenos erros de digitação são aceitos em palavras de 5 letras ou mais, e maiúsculas/acentos não importam.

### Idiomas

Funciona com músicas em **inglês, espanhol, francês, italiano, alemão, japonês e coreano** (e português, sem tradução).

- **Detecção automática:** quando a letra carrega, o app descobre o idioma pela própria letra (alfabeto japonês ou coreano, ou as palavras mais comuns de cada idioma) e guarda **por música**. Ao abrir a música, a tradução já usa o idioma certo. Se errar, corrija em ⚙ → *Idioma desta música*, e a correção fica salva para aquela música.
- **Japonês:** como não há espaço entre as palavras, o app separa as palavras com o segmentador do próprio navegador (`Intl.Segmenter`). As lacunas podem ser palavras de 1 caractere (君, 声, 夜), e as partículas gramaticais (の, が, は, を…) nunca viram lacuna. Para responder, o modo *Múltipla escolha* é o mais prático; digitando, use o teclado japonês.
- **Coreano:** usa espaços entre as palavras, então funciona como os idiomas ocidentais.
- **Sugestões na busca:** a aba Buscar mostra *Sucessos para praticar*, separados por idioma (🇺🇸 🇪🇸 🇫🇷 🇩🇪 🇯🇵 🇰🇷 🇮🇹). Todas as sugestões têm letra sincronizada disponível (conferido em 25/11/2026).

### Dificuldade

- **Fácil:** lacunas em cerca de 60% das frases.
- **Médio:** 1 lacuna por frase.
- **Difícil:** 2 lacunas por frase (em frases com 5 palavras ou mais).

As palavras escolhidas evitam artigos e palavras muito curtas. As opções erradas vêm da própria música e nunca repetem palavras que já aparecem na frase.

## Controles

| Botão | O que faz |
|---|---|
| ⏮ **Voltar** | Volta para o verso anterior e a música continua dali. Toques rápidos seguidos voltam mais versos. Um verso revisitado aparece completo, com a tradução e o 🔖 para salvar. No PC: Backspace. |
| 🔁 **Centro / ouvir de novo** | Repete o verso atual. No PC: Esc (ou espaço, na múltipla escolha). |
| 💡 **Dica** | Na múltipla escolha, elimina uma opção errada. Digitando, revela uma letra. Usar dica não tira pontos. |
| ⏸ **Pausa** | Pausa ou continua a música. |
| ⏭ **Pular** | Pula a lacuna (só no modo Pausa). |
| **Velocidade** | Alterna entre 1x, 0.75x e 0.5x. |
| 🔖 | Salva a frase (fica no cartão da frase anterior, nos versos revisitados). Versos que você erra vão para Frases sozinhos. |
| ✕ **Sair** | Primeiro botão da barra de baixo. Abre o menu *Pausado*: continuar, recomeçar, configurações ou encerrar e ver o resultado parcial. |
| ⚙ | Configurações (no topo, ao lado da clave). |
| ⏱ **Verso cortado? Ajustar tempo** | Fica embaixo do verso (e acende quando o jogo pausa para responder). Abre o ajuste do tempo **só daquele verso**: *Ouvir o verso* toca exatamente o trecho; − / + movem o início ou o fim em 0,25s; *Marcar início* / *Marcar fim* tocam o trecho e você toca de novo no instante em que a voz começa ou termina. *Salvar este verso* grava na letra da música (LRC) e o verso toca de novo já com o tempo certo. Se o fim passar do começo do próximo verso, o próximo começa mais tarde; se ficar antes, o app grava uma marca de fim. No karaokê, o mesmo ajuste fica no ícone ⏱ de cada verso. Se **a música toda** estiver adiantada ou atrasada, use a *Sincronia geral* no mesmo painel. |
| ⏭ **Pular para a letra** | Aparece sobre o vídeo quando falta mais de 5 s para o próximo verso (introdução do clipe ou solo). Pula para logo antes dele. |

**Tela de jogo:** a **frase atual** (com a lacuna) aparece com a **tradução logo embaixo, em letra maior**, enquanto o verso toca. Acima dela, um cartão discreto mostra a frase anterior completa, também com a tradução.

### Controle (gamepad)

Dá para jogar tudo com um controle (Xbox, PlayStation, Switch Pro, 8BitDo e outros com o layout padrão), no navegador, no celular com controle Bluetooth e no Windows. Com o controle em uso, os botões na tela mostram a letra do comando e cada uma das 4 palavras ganha uma setinha da direção; um toque na tela esconde as letras de novo. **Ajuda:** uma tela com o desenho do controle e todos os comandos abre sozinha na primeira vez que um controle conecta, com **Select** a qualquer momento e em ⚙ → *Controle*.

| Onde | Botão | O que faz |
|---|---|---|
| Jogo | Direcional / analógico | Escolhe uma das 4 palavras (elas ficam em cruz). No modo digitando, troca para múltipla escolha. |
| Jogo | X | Ouvir o verso de novo |
| Jogo | Y | Dica |
| Jogo | LB / RB | Verso anterior / pular a lacuna |
| Jogo | A | Pausa ou continua |
| Jogo | Start ou B | Menu *Pausado* |
| Karaokê | A · ← / LB · → / RB · Start | Pausa · verso anterior · próximo verso · menu |
| Sincronia | A · X · B | Marcar · desfazer · cancelar |
| Menus e listas | Direcional / analógico | Move o foco entre os botões (segure para rolar) |
| Menus e listas | A · B | Confirma · volta ou fecha o painel |
| Qualquer tela | Select | Abre ou fecha a ajuda do controle |

O controle vibra quando você erra (nos controles que vibram). O código fica na seção *game controller* do `app.js` (`padButton`, `padMove`).

## Catálogo de músicas

As músicas do app vêm de `musicas_ingles_ampliada.csv` (exportação do Spotify, mais linhas só com título e artista). O script `tools/build-catalog.mjs` monta o catálogo uma vez, no computador de quem desenvolve:

1. **Letra:** LRCLIB, com o mesmo título, artista e duração (mesma duração = mesma gravação, então o tempo já bate).
2. **Vídeo:** busca no YouTube (yt-dlp) por um vídeo com a mesma duração que toca fora do YouTube. Vídeos com legenda em português na imagem perdem pontos (entregariam as respostas).
3. **IA (Claude):** a explicação da música e a tradução de cada verso com o contexto da música toda, e os blocos da língua de cada verso (abordagem lexical: expressões, phrasal verbs, combinações comuns, na forma base).

Saída: `catalog/index.json` (lista), `catalog/songs/<id>.json` (tradução, blocos e explicação por número de verso, **sem o texto da letra**), `catalog/chunks.json` (blocos repetidos entre músicas, de `tools/build-chunks.mjs`) e `catalog/pendentes.csv` (músicas que ficaram de fora e por quê). A cópia de trabalho com as letras fica em `tools/cache/`, ignorada pelo git e nunca servida.

No app, ao abrir uma música do catálogo, a letra vem do LRCLIB pelo número; o app confere a contagem e um código dos versos antes de usar as traduções.

```
cd tools && npm install          # uma vez
node tools/build-catalog.mjs                 # letras e vídeos
node tools/build-catalog.mjs --ai --batch    # IA pela API de lotes (metade do preço)
node tools/build-chunks.mjs                  # índice de blocos
```

A chave da API vai em `.env` (`ANTHROPIC_API_KEY=...`), ignorado pelo git e nunca servido pelo `server.js`.

## Biblioteca: favoritos, playlists e frases salvas

- **☆ Favoritos:** a estrela ao lado de qualquer música ou na barra da música.
- **＋ Playlists:** adicione músicas a playlists. Uma playlist toca em sequência, e no fim de cada música aparece **"Próxima música ▶"**.
- **Recentes:** últimas 50 músicas abertas.
- **Catálogo:** a tela inicial e a busca mostram as músicas do catálogo (veja [Catálogo de músicas](#catálogo-de-músicas)).

**Vídeo que não toca:** quando o YouTube recusa tocar um vídeo no app (removido, privado ou bloqueado pelo dono), aparece o aviso *Este vídeo não pode tocar no app* com outras versões da mesma música. Escolhendo uma, a letra vai junto e o app sugere a *Sincronia rápida*, caso a nova versão tenha introdução diferente. A busca também deixou de preferir os áudios de álbum.
  - Exemplos antigos que o usuário nunca abriu saem de *Recentes* quando a lista muda. A lista fica em `SAMPLES`, no `app.js`.
- **🔖 Frases:** cada frase salva guarda:
  - o texto completo e a tradução;
  - a música (título e artista);
  - o **tempo exato de início e fim** do trecho.

  Na aba **Frases**, tocar numa frase abre um player que **toca só aquele trecho**, com os botões *Ouvir de novo*, *Jogar música*, *YouTube* (abre o vídeo já no segundo certo, bom para compartilhar) e *Remover*.

Tudo fica salvo **no próprio aparelho** (localStorage do navegador). Não existe servidor nem conta.

## Progresso: contadores, meta diária e heatmap

O card **Meta de hoje**, no topo da tela inicial, aparece depois do primeiro jogo e mostra:

- **Anel da meta diária:** palavras certas hoje sobre a meta (padrão 20; dá para mudar para 10, 30, 50 ou 100).
- **🔥 Dias seguidos:** dias consecutivos com atividade. Conta até ontem, então ainda dá tempo de manter a sequência hoje.
- **Nível:** sobe com XP. Cada palavra certa vale 1 e cada música completa vale 10 (níveis em 10, 40, 90, 160… XP). A barra mostra quanto falta para o próximo nível.
- **Contadores totais:** músicas ouvidas (completas), versos tocados e palavras certas.
- **Heatmap das últimas 20 semanas:** um quadrado por dia, mais claro quanto mais palavras certas naquele dia (cheio = meta batida). O dia de hoje tem contorno.

Tocar no card abre **Seu progresso**:

- nível com barra de XP;
- **heatmap de 6 meses**, em que tocar num dia mostra as palavras e os versos daquele dia;
- **gráfico dos últimos 7 dias** (palavras certas por dia), com a linha da meta;
- totais desde o começo: músicas ouvidas, músicas diferentes, versos tocados, palavras certas, precisão, tempo de jogo, dias seguidos, recorde de dias e frases salvas;
- a escolha da meta diária.

Avisos aparecem quando você **bate a meta do dia** 🎯 e quando **sobe de nível** ⬆️. A tela de fim de música mostra o resumo do dia (palavras/meta, dias seguidos, nível).

**O que conta:**

| Contador | Quando soma |
|---|---|
| Versos tocados | Cada verso novo alcançado durante o jogo (voltar e ouvir de novo não conta duas vezes) |
| Palavras certas | Cada lacuna acertada |
| Erros (para a precisão) | Lacuna errada, pulada ou que passou sem resposta |
| Músicas ouvidas | Cada vez que você chega ao fim de uma música jogando |
| Tempo de jogo | Tempo com a música tocando durante o jogo |

Os números ficam no aparelho (junto com a biblioteca) e entram no backup.

## De onde vêm a letra, a tradução e a busca

O Google só entra quando você pede uma tradução melhor (veja abaixo).

### Letra: [LRCLIB](https://lrclib.net)

- É um banco **gratuito e comunitário** de letras **sincronizadas** (cada frase com seu tempo). Voluntários enviam letras e tempos.
- Músicas menos conhecidas podem não estar lá. Nesse caso, cole a letra de qualquer site e sincronize no app.
- Antes de buscar, o app limpa o título do vídeo em vários idiomas: tira *(Official Video)*, *(Clip officiel)*, *[Paroles]*, *(Video oficial)*, *(Testo)*, *ft. …* etc. Se não achar pelo nome e artista, tenta só pelo nome.
- Se o LRCLIB estiver ocupado (muitas buscas seguidas), o app espera e tenta de novo sozinho; se continuar ocupado, mostra o botão *Tentar de novo*.
- Uma letra comunitária pode ter pequenos erros. Dá para corrigir em **Editar LRC** na tela antes de jogar.
- O app não guarda nem distribui letras: elas são buscadas na hora, ou coladas por você, e ficam só no seu aparelho.

### Letra fora de tempo: ⚡ Sincronia rápida

Quando a letra encontrada não bate com o vídeo (clipe com introdução, versão ao vivo, editada, mais lenta…):

- **Escolha automática da versão certa:** na lista de letras, as versões com a **mesma duração do vídeo** vêm primeiro e ganham o selo **MESMA DURAÇÃO** (mesma gravação = mesmo tempo). As outras mostram quantos segundos de diferença têm.
- **Aviso:** se você escolher uma versão com mais de 4 s de diferença, a tela de jogar mostra *"A letra pode estar fora de tempo"*, com os botões **⚡ Sincronia rápida** e **Está certa**.
- **⚡ Sincronia rápida** (também no menu ⋯):
  1. o vídeo toca 5 s antes de onde o 1º verso deve começar; toque em **AGORA** quando a voz começar aquele verso. O botão fica verde com o tempo marcado (✓ 0:11) antes de passar para o próximo;
  2. depois vêm mais 3 versos, opcionais, espalhados pela música (um terço, dois terços e perto do fim). O app já toca cada um perto de onde ele deve estar. Com 1 toque a letra inteira é deslocada; com mais toques ela é ajustada trecho a trecho, o que corrige também a **velocidade** e pausas no meio do clipe. **Salvar assim** grava com os versos marcados até ali. Um toque muito fora do esperado é ignorado.

  Acima do verso aparece o verso anterior, para você se preparar, e embaixo do botão o tempo do vídeo. Os botões **Início**, −5s e +5s ajudam se você perder o momento. O resultado é gravado na letra (LRC) da música.
- **Por que não é 100% automática:** o app não consegue ouvir o áudio do vídeo (o player do YouTube é de outro site, e o navegador bloqueia o acesso ao som), e as legendas automáticas do YouTube não podem ser lidas por outro site. Por isso a sincronia usa a duração do vídeo e os seus toques.

### Tradução: [MyMemory](https://mymemory.translated.net) (empresa Translated)

- Primeiro o serviço procura a frase numa **memória de traduções feitas por pessoas**. Se não encontra, usa **tradução automática**.
- Para letra de música, quase sempre cai na **tradução automática**. **Não é uma tradução feita por alguém para aquela música.**
- **Qualidade:** boa para entender o sentido geral, mas literal. Gírias, expressões idiomáticas e metáforas podem sair erradas ou estranhas.
- **Limite gratuito:** cerca de 5.000 caracteres por dia (umas 3 músicas novas por dia). As traduções ficam guardadas no aparelho, então repetir uma música não gasta o limite.
- **Quando o limite acaba (ou o serviço falha):** o app passa a usar automaticamente o tradutor alternativo (o mesmo do painel ✎), para nenhum verso ficar sem tradução, e só volta a tentar o MyMemory depois de 6 horas.
- **A música inteira em um ou dois pedidos:** ao começar o jogo ou o karaokê, o app pede a tradução de todos os versos de uma vez (blocos de ~1.500 caracteres) ao tradutor alternativo. Os tradutores gratuitos bloqueiam muitos pedidos seguidos, e antes era um pedido por verso. Só o que faltar é pedido verso a verso, com intervalo entre os pedidos.
- **Sem desistir de um verso:** se a tradução de um verso falha, o app tenta de novo depois de ~45 segundos (no karaokê, faz mais uma rodada após 1 minuto). Se um serviço bloquear, ele fica 2 minutos de pausa.
- **As traduções entram no backup**, então trocar de aparelho ou reinstalar o app da Tela de Início não as perde.
- O idioma de origem é detectado pela letra de cada música (veja [Idiomas](#idiomas)). O destino é sempre português (PT-BR).

### Melhorar uma tradução (✎)

Ao lado de cada tradução (verso atual, cartão do verso anterior, karaokê e frases salvas) há um **✎**. Ele abre o painel *Tradução do verso* com:

- **Automática (MyMemory):** a que o app usa por padrão;
- **Google Tradutor:** buscada na hora, muitas vezes mais natural;
- **Minha tradução:** escreva com suas palavras (ou cole uma tradução feita por alguém).

Toque na que faz mais sentido. Ela fica salva **para aquele verso** (e para todas as vezes que ele se repete, inclusive nas frases salvas) e entra no backup. Escolher *Automática* de novo desfaz a troca.

- O Google é chamado pelo endereço público do widget do Google Tradutor, **sem chave**. Não é uma API oficial: funciona hoje, mas pode parar sem aviso. Nesse caso o painel mostra "não disponível agora" e as outras opções continuam funcionando.
- **Por que não DeepL:** o DeepL bloqueia chamadas feitas direto do navegador, e o app roda no GitHub Pages, sem servidor para intermediar.

### Tradução, expressões e explicação (catálogo) ✨

O app **não usa IA nem pede chave**. As músicas do catálogo já vêm com tudo pronto, gerado uma vez com a Claude pelo script do catálogo (veja [Catálogo de músicas](#catálogo-de-músicas)):

- **Tradução de cada verso**, feita com o contexto da música toda. Aparece embaixo do verso no jogo e no karaokê.
- **✨ ao lado da tradução** (só nos versos que têm): abre *Expressões do verso*, com os blocos da língua daquele verso pela abordagem lexical (expressões, phrasal verbs, combinações comuns, gírias), na forma base e com o sentido. Ex.: *“put (someone) on the back burner” = deixar em segundo plano (literalmente: na boca de trás do fogão)*.
- **Tradução** (na tela de jogar, no menu ⋯ e no ✨ do karaokê): a lista de todos os versos, com a tradução e as expressões.
- **Entender** (na tela de jogar e no menu ⋯): resumo, a história por trás, o sentido e os blocos mais úteis da música para aprender.

Vídeos que não são do catálogo (link colado) usam só a tradução automática.

### Busca de vídeos

- **Filtro Músicas / Todos os vídeos:** por padrão a busca traz só **músicas** (YouTube Music: áudios do álbum e clipes oficiais). Os resultados são **ordenados pelo que você digitou**: título e artista que batem com as suas palavras vêm primeiro, versões *slowed / 8D / remix / cover / tutorial* descem (a menos que você peça por elas) e o número de visualizações desempata, para a versão famosa aparecer antes. Cada resultado ganha um selo do LRCLIB: **COM LETRA** (sincronizada) ou **LETRA SIMPLES** (você sincroniza). Vídeos **sem nenhuma letra** somem da lista assim que a verificação termina, já que não servem para o jogo (link colado na busca abre direto, sem esse filtro). Para palestras e outros vídeos, escolha **Todos os vídeos**.
- **Sem configurar nada:** a busca usa servidores públicos do [Piped](https://github.com/TeamPiped/Piped), um front-end alternativo e aberto do YouTube. Eles são gratuitos, mas **às vezes ficam fora do ar**. O app tenta vários e lembra qual funcionou.
- **Com uma chave da API do YouTube** (⚙ → *Busca de vídeos*): a busca usa a API oficial e fica estável. A chave é grátis no Google Cloud (YouTube Data API v3), com cerca de 100 buscas por dia, e fica salva só no seu aparelho.
- **Sempre funciona:** colar o link do vídeo na caixa de busca.

### Vídeo

- O vídeo toca no **player oficial do YouTube** (IFrame API). O app só controla play, pause, posição e velocidade.

## Usar no iPhone (tela cheia)

1. Abra **https://sos-software.github.io/lyricgap/** no **Safari**.
2. Toque em **Compartilhar** (⬆) e depois **Adicionar à Tela de Início**.
3. Abra pelo ícone **Versa**. O app abre em tela cheia, sem a barra do Safari.

Durante o jogo a tela não apaga (iOS 16.4 ou mais novo).

> ⚠️ O app da Tela de Início **guarda os dados separado do Safari**. Para levar músicas e frases de um para o outro, use o [backup](#backup-e-troca-de-aparelho).

## Versões e atualização

O app usa **versionamento semântico** (MAIOR.MENOR.CORREÇÃO, ex.: 1.0.0). O histórico fica no [CHANGELOG.md](CHANGELOG.md).

**No celular:**

- A versão instalada aparece em ⚙ → **Sobre** (ex.: *Versão 1.0.0 · Você está na versão mais recente*).
- O app confere sozinho se saiu versão nova: ao abrir e sempre que volta para a tela. Quando sai, aparece a barra **Nova versão 1.1.0 disponível · Atualizar**. Um toque carrega a versão nova e o app mostra *Versa atualizado para a versão 1.1.0*.
- **Não precisa apagar nem adicionar o ícone de novo.** Apagar o ícone da Tela de Início apaga também os dados guardados nele (músicas, frases, progresso) se não houver backup.

**Para publicar uma versão nova (desenvolvedor):**

1. Escolha o número: correção → 1.0.**1**, recurso novo → 1.**1**.0, mudança grande → **2**.0.0.
2. No `index.html`, troque o `?v=` nas duas linhas marcadas com `VERSION` (`style.css?v=…` e `app.js?v=…`). É o único lugar onde o número fica escrito: o app lê a própria versão dali, e o número novo no endereço faz o navegador baixar os arquivos novos em vez de usar a cópia guardada.
3. Acrescente a versão no topo do `CHANGELOG.md`.
4. Faça o commit e o `git push`. Opcional: marque a versão com `git tag v1.1.0` e `git push --tags`.

Mudanças que não trocam o `?v=` continuam chegando ao app, mas sem aviso, e só depois que o cache de até 10 minutos do GitHub Pages expira.

## Anúncios e YouTube Premium

- O app **não remove anúncios**: o vídeo toca no player oficial, e cortar os anúncios dele vai contra as regras do YouTube.
- O Premium só funciona no player dentro de outro site quando o YouTube reconhece a sua conta. O Safari do iPhone bloqueia essa identificação por padrão (*Impedir Rastreamento entre Sites*), por isso os anúncios podem aparecer.
- O que costuma resolver no **Safari**: entrar na sua conta em youtube.com e desligar **Ajustes → Apps → Safari → Impedir Rastreamento entre Sites**. Isso é uma configuração de privacidade, então a decisão é sua.
- No app da Tela de Início isso não deve funcionar, porque ele não tem o login do Safari.

## Backup e troca de aparelho

Em ⚙ → *Biblioteca*:

- **Copiar backup:** copia tudo (músicas, letras sincronizadas, favoritos, playlists, frases salvas e recordes) como texto.
- **Restaurar backup:** cole o texto no outro aparelho (ou no app da Tela de Início). O conteúdo é **mesclado** com o que já existe, nada é apagado.

## Configurações

| Opção | Padrão |
|---|---|
| Ritmo (Fluxo / Pausa) | Pausa em cada frase |
| Dificuldade | Médio |
| Responder (escolha / digitando) | Múltipla escolha |
| Modo pausa: repetir o trecho se demorar | 8s |
| Velocidade | 1x |
| Idioma das músicas | Inglês |
| Tradução PT-BR | Ligada |
| Sons de acerto/erro | Ligados |
| Sincronia desta música (−/+) | 0.0s. Use − se a letra aparece antes da voz |
| Chave da API do YouTube | Vazia (usa os servidores Piped) |

## Rodar localmente

Requer só o [Node.js](https://nodejs.org), sem dependências.

```powershell
node server.js
```

- PC: http://localhost:8000
- Celular na mesma rede Wi-Fi: o endereço `http://192.168.x.x:8000` que aparece no terminal.

> O player do YouTube não funciona abrindo o `index.html` direto como arquivo (`file://`). Use o servidor.

**Publicação:** o site é servido pelo GitHub Pages a partir da branch `main`. Basta fazer `git push`, e ele atualiza em cerca de 1 minuto. Para o celular avisar e atualizar, troque a versão antes (veja [Versões e atualização](#versões-e-atualização)).

## Estrutura do código

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Estrutura das telas (início, música, jogo), ícones SVG e o painel inferior. |
| `style.css` | Visual (tema escuro, controle em cruz, botões redondos, painéis). |
| `app.js` | Toda a lógica: biblioteca, busca, player, letras, sincronização, jogo, frases, configurações. |
| `manifest.json`, `icons/` | Instalação como app (PWA) na Tela de Início. Ícone: clave de sol escura sobre o amarelo da marca (`icons/icon.svg`). O desenho da clave é o ícone *music-clef-treble* do [Material Design Icons](https://pictogrammers.com/library/mdi/) (licença Apache 2.0), usado também na clave que enche durante o jogo. |
| `branding/` | As 4 propostas de logo (a escolhida foi a opção C). |
| `server.js` | Servidor local simples para testes. |

**Dados no localStorage:**

- `lg:lib`: músicas (letra LRC, sincronia, recorde, favorito, explicação da IA em `explain`), playlists, recentes, frases, traduções escolhidas por você (`trOverride`), notas da IA por verso (`aiNotes`) e estatísticas de progresso (`stats`: totais e atividade por dia).
- `lg:settings`: configurações, incluindo a chave da API do YouTube (opcional). **Não entra no backup.**
- `lg:tr`: cache de traduções.

**Como o jogo decide os tempos:** cada frase vai do seu tempo no LRC até o início da próxima (no máximo 10s). No modo Pausa, o vídeo pausa 0,15s antes do fim da frase. No Fluxo, a frase que termina sem resposta é revelada em silêncio.

**Feedback de resposta:** acertou, a opção fica verde e o verso pulsa. Errou, a opção treme em vermelho (o celular vibra, no Android), o verso balança e toca o som de erro. Quando a resposta é revelada, a opção certa acende em verde. Os botões ficam parados por ~1 s para dar tempo de ver. Digitando, a caixa de texto treme em vermelho.

## Limitações conhecidas

- Busca sem chave depende de servidores públicos instáveis.
- Tradução automática é literal (veja [Tradução](#tradução-mymemory-empresa-translated)).
- Letras que não estão no LRCLIB precisam ser coladas e sincronizadas uma vez.
- Alguns vídeos não permitem ser tocados fora do YouTube (erro 101/150). Nesse caso, tente outra versão (lyric video, áudio).
- Dados ficam por aparelho e por navegador. Para levar a outro, use o backup.

## Ideias futuras

- Perguntar à IA sobre um verso ("por que esse tempo verbal?"), num chat curto dentro da música.
- DeepL através de um pequeno servidor intermediário.
- Treinar só as frases salvas, como flashcards com áudio.
