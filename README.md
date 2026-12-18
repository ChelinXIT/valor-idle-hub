# Valor Idle Hub

App desktop (Electron 33+) com **4 contas do Valor Idle, cada uma na própria sessão**.
O isolamento de sessão é o ponto central: cookies, `localStorage` e cache ficam em
pastas separadas no disco, uma por conta, o que permite manter os 4 logins ativos
ao mesmo tempo — coisa que 4 abas do mesmo navegador não permitem, porque dividem
um único cookie de sessão.

O app **não** faz login por você, **não** lê nem guarda senhas, **não** automatiza
jogo, **não** envia dado nenhum para fora. Ele é um container: você faz login em
cada painel, na página oficial do jogo, como faria no navegador.

## Como rodar (desenvolvimento)

Precisa de Node.js 18 ou mais novo.

```bash
npm install
npm start
```

## Como gerar o executável

```bash
npm run dist
```

Sai em `dist/`. No Windows gera instalador NSIS; no Linux, AppImage e `.deb`.

## Atalhos

| Atalho | O que faz |
| --- | --- |
| `Ctrl` + `1` … `4` | Põe a conta correspondente em foco (tela cheia) |
| `Ctrl` + `0` | Grade 2×2 com as quatro contas |
| `Ctrl` + `Shift` + `Backspace` (2×) | Limpa a sessão da conta em foco e recarrega |

## Onde ficam os dados

- **Sessões (login de cada conta):** pasta do app, em
  `partitions/conta-1` … `partitions/conta-4`, dentro de `userData`.
  Para apagar o login de uma conta, use o atalho de limpar sessão.
- **Nomes das contas:** `contas.json` dentro de `userData`.

`userData` no Windows é `%APPDATA%/Valor Idle Hub`; no Linux,
`~/.config/Valor Idle Hub`.

## O que ainda não tem

- Nenhum painel de estatística. Ler os números do jogo depende de o Valor Idle
  expor alguma API ou WebSocket — não dá para saber antes de o jogo abrir.
- Sem versão Android.
- Sem detecção de "conta logada": as bolinhas na barra só mostram qual conta
  está em foco, não se a sessão dela está ativa.

## Antes de usar

Os termos do Valor Idle proíbem usar contas para ganhar vantagem e a política de
privacidade fala em limite de contas por rede. Este app não burla nada disso —
mas se você usa as 4 contas de um jeito que o jogo não permite, o risco para as
contas é seu, não do app.
