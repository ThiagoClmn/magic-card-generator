# MTG Card Generator

Interface para criar cartas personalizadas no estilo Magic: The Gathering, feita com React + Vite.

## O que dá para fazer

- **Moldura**: quatro estilos por carta (Clássico, Moderno, Pergaminho e Arte total, em que a arte ocupa a carta inteira).
- **Cores**: branco, azul, preto, vermelho e verde, em qualquer combinação. Uma cor usa a moldura daquela cor, duas cores usam uma moldura dividida, três ou mais usam dourado, e sem cor fica incolor (ou marrom, se o tipo for Terreno).
- **Nome**, que diminui sozinho para caber.
- **Custo de mana**: `{2}{R}{R}` ou só `2RR`. Também aceita híbridos (`{W/U}`, `{2/G}`), `{X}` e mana phyrexiana (`{G/P}`).
- **Linha de tipo**, com sugestões; ` - ` vira travessão (—).
- **Raridade**: comum, incomum, rara ou mítica.
- **Texto de regras**:
  - `{T}`, `{W}`, `{3}` etc. viram símbolos.
  - `~` vira o nome da carta.
  - `(texto entre parênteses)` fica em itálico.
  - A fonte diminui sozinha se o texto for longo.
- **Texto de ambientação** (flavor text).
- **Poder/Resistência**, que só aparece se for preenchido.
- **Arte**:
  - Para enviar: clique, arraste um arquivo ou cole com Ctrl+V.
  - Para enquadrar: arraste a imagem na carta e use o controle de zoom.
- **Crédito da imagem**: "Ilus." para ilustração ou "Foto:" para fotografia.
- **Fontes** (botão *Fontes e símbolos*): seis opções gratuitas para o nome/tipo e seis para o texto. Você também pode enviar seu próprio arquivo de fonte (.ttf, .otf, .woff ou .woff2), que fica salvo no navegador e sai no PNG.
- **Símbolos de mana personalizados**: envie uma imagem (PNG ou SVG) para cada símbolo (W, U, B, R, G, C, T, Q, X e de 0 a 10). Você continua digitando as letras e a imagem aparece no custo e no texto.
- **Coleção salva no navegador** (IndexedDB), com rascunho salvo automaticamente.
- **Baixar PNG** em 1125 × 1569 px, que é aproximadamente 300 dpi no tamanho real de 63 × 88 mm.
- **Exportar/importar JSON** da coleção inteira, com as imagens, as fontes e os símbolos incluídos.

## Rodando localmente

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes da lógica (vitest)
npm run build    # gera a versão final em dist/
```

## Publicar no GitHub Pages

O workflow `.github/workflows/deploy.yml` publica o site a cada push na `main`.
Para ativar, vá em **Settings → Pages → Build and deployment → Source** e escolha **GitHub Actions**.
O site fica em `https://<seu-usuario>.github.io/magic-card-generator/`.

## Estrutura

```
src/
  App.jsx                 estado, salvar, PNG, importar/exportar
  components/
    CardPreview.jsx       a carta em si (375×523 px)
    CardEditor.jsx        formulário
    CardStage.jsx         escala a carta para a tela
    Gallery.jsx           coleção salva
    ManaSymbol.jsx        símbolos de mana
    SettingsDialog.jsx    fontes e símbolos personalizados
  lib/
    mana.js               parser de custo e símbolos
    frames.js             cores das molduras
    cards.js              modelo da carta e validação
    storage.js            IndexedDB
    files.js              imagem, fonte, PNG e JSON
    settings.js           fontes e símbolos (preferências globais)
  styles/card.css         visual da carta e dos 4 estilos de moldura
  styles/fonts.js         fontes gratuitas empacotadas
```

---

Projeto de fã, sem vínculo oficial. Magic: The Gathering é marca registrada da Wizards of the Coast. A moldura e os símbolos deste projeto são desenhos próprios.
