# Histórico de versões do Versa

O Versa segue o [versionamento semântico](https://semver.org/lang/pt-BR/): **MAIOR.MENOR.CORREÇÃO**.

- **MAIOR** (2.0.0): mudança grande que muda o jeito de usar ou pode exigir refazer algo (ex.: formato do backup).
- **MENOR** (1.1.0): recurso novo que não quebra nada do que já existia.
- **CORREÇÃO** (1.0.1): conserto de bug ou ajuste pequeno.

Para publicar uma versão nova, veja [Versões e atualização](README.md#versões-e-atualização) no README.

## 1.4.2 · 2026-12-12

- **Anel da meta:** o número de palavras do dia fica dentro do anel, com a meta embaixo, mesmo com 3 dígitos ou mais. Antes o anel cobria o número.

## 1.4.1 · 2026-12-12

- **"Entender a música" revisado:** os textos das 462 músicas estão em terceira pessoa, como num encarte, sem frases como "não me lembro" ou "pelo que sei". As traduções não mudaram.
- **Músicas já abertas se atualizam:** quando o texto de uma música muda no catálogo, o app baixa de novo ao abrir a música. Antes ficava a versão guardada no aparelho.

## 1.4.0 · 2026-12-12

- **Catálogo de músicas:** 462 músicas escolhidas, cada uma com vídeo, letra sincronizada, tradução para o português feita com o contexto da música toda, explicação ("Entender a música") e os blocos da língua de cada verso (expressões, phrasal verbs, combinações comuns). Tudo pronto, sem precisar de chave. A busca procura no catálogo.
- **Sem IA no app e sem chave:** a tradução, as expressões (✨ ao lado da tradução) e o "Entender a música" vêm prontos do catálogo. A configuração da chave da Claude saiu, e uma chave salva por versões anteriores é apagada do aparelho. Os prompts ficam em `tools/prompts.mjs`, usados só pelo script do catálogo.
- **Letras pelo LRCLIB:** o catálogo guarda só o número da letra; o texto vem do LRCLIB quando a música abre, e o app confere se os versos batem com a tradução.
- **Três claves por música, como estrelas:** 1ª por terminar a música, 2ª por terminar com até 3 erros, 3ª por terminar sem erro. Cada nível tem as suas. No jogo, as claves ao alcance aparecem no topo e uma se apaga quando você a perde. Substitui ouro, prata e bronze (as medalhas antigas viram claves).
- **Fim da música numa tela só:** as claves acendem uma a uma, uma frase diz o que falta para a próxima, e três botões: Próxima, Jogar de novo e Sair.
- **Sem rodada de revisão:** os versos que você errou vão sozinhos para Frases, com a palavra marcada e o trecho da música para treinar.
- **Tela antes de jogar mais simples:** os três níveis com as claves de cada um e o botão Jogar. Ritmo e forma de responder ficam nas Configurações; o idioma da tradução, no menu da música.
- **Controle:** dá para jogar tudo com um controle (Xbox, PlayStation, Switch Pro…). No jogo, o direcional escolhe a palavra, X repete o verso, Y é a dica, LB/RB voltam ou pulam e Start pausa. Nos menus, o direcional move, A confirma e B volta. Com controle em uso, os botões mostram a letra do comando, as 4 palavras ganham uma setinha da direção, e o controle vibra no erro. Uma tela de ajuda com o desenho do controle abre sozinha na primeira conexão, com Select a qualquer momento e em Configurações → Controle.

## 1.3.0 · 2026-11-28

- **Rodada de revisão é só treino:** não enche a clave nem dá medalha; isso é mérito do jogo. Agora ela traz todas as palavras que você errou, não só as perdidas.
- **Revisão com os botões do jogo:** o mesmo pad de 4 cores (ou a barra de digitar) e o botão de ouvir o trecho no centro.
- **Busca sem vídeos sem letra:** vídeos que não têm nenhuma letra somem dos resultados. Todos os resultados são verificados (antes só os 10 primeiros), e a verificação espera quando o site de letras pede pausa, em vez de parar.

## 1.2.0 · 2026-11-28

- **Sincronia rápida com 4 versos:** início, um terço, dois terços e perto do fim. Mais versos marcados, mais precisa fica a letra (inclusive com pausas no meio do clipe). Só o primeiro é obrigatório.
- O vídeo começa 5 s antes do 1º verso (antes podia pular até 1 minuto à frente) e há um botão **Início**.
- Ao tocar em AGORA, o botão fica verde com o tempo marcado antes de passar ao próximo verso; o verso anterior aparece para você se preparar.

## 1.1.0 · 2026-11-28

- **Clave de sol que enche:** cada palavra certa enche um pouco a clave no topo do jogo; palavra perdida deixa o pedaço vazio. O total de lacunas depende do nível.
- **Cor da clave como medalha:** começa em **ouro**, vira **prata** no 1º erro e **bronze** a partir do 10º. Erro = resposta errada, palavra perdida ou dica.
- **Fim da música com a clave:** mostra quanto você encheu, a cor e os erros. Clave cheia no fim da música entra na sua coleção como ouro, prata ou bronze, separada por nível.
- **Rodada de revisão:** no fim, as palavras que faltaram voltam uma a uma, com o verso, a tradução e o trecho da música. Acertando, o pedaço enche.
- **Ranking pessoal:** suas músicas pela melhor pontuação ou por claves coletadas, ouro primeiro (no fim da música e em Progresso).
- **Menu de pausa** no lugar do botão Encerrar: o botão **Sair** fica na barra de baixo, junto de Pausa e Pular, e abre Continuar, Recomeçar, Configurações ou Encerrar e ver resultado. Abre sozinho se você sai do app no meio da música.
- **Traduzir para…** em cada música: escolha o idioma da tradução (português, inglês, espanhol, francês, italiano, alemão, japonês ou coreano). O padrão continua português.
- **Novo logo:** clave de sol no amarelo e "Versa" com o V maiúsculo em amarelo.
- **Correção: vídeos indisponíveis.** Os áudios de álbum do YouTube Music não tocam fora do YouTube (erro 150), e 14 das 16 músicas de exemplo eram desse tipo. Os exemplos foram trocados por versões testadas tocando no player, a busca deixou de preferir esses áudios e, quando um vídeo não pode tocar, o app mostra outras versões da mesma música (a letra vai junto).
- **Correção: primeiro verso já preenchido.** Ao tocar em Jogar com o vídeo já tocando mais à frente (ou ao recomeçar), o jogo às vezes lia a posição antiga e dava o primeiro verso como perdido, sem mostrar as opções. Agora ele espera o vídeo voltar ao início.

## 1.0.0 · 2026-11-26

Primeira versão numerada. Reúne tudo o que o app já tinha até aqui:

- Jogo de completar a letra (modos Pausa e Fluxo, múltipla escolha ou digitando) e karaokê com tradução ao lado.
- Pontuação simples: +1 por palavra certa e +10 por música completa; progresso, meta diária e heatmap.
- Busca de músicas com selo de letra disponível, sincronia rápida e ajuste de tempo por verso.
- Tradução automática, do Google ou escrita por você, e tradução inteligente com IA (verso ou música inteira) com explicação de cada expressão em *Entenda*.
- Biblioteca com favoritos, playlists, frases salvas e backup.
- Versão do app em Configurações → Sobre, com aviso de nova versão e botão **Atualizar**.
