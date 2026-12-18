# Como publicar e atualizar o Valor Idle Hub

Você faz isto **uma vez** (partes 1 a 3). Depois, cada atualização é só a parte 4.

## Parte 1 — Conta e repositório (uma vez)
1. Crie uma conta grátis em https://github.com
2. Clique no **+** no canto de cima → **New repository**.
3. Nome: `valor-idle-hub`. Marque **Public** (precisa ser público para o app dos seus
   amigos conseguir baixar as atualizações sem senha). Clique em **Create repository**.

## Parte 2 — Subir os arquivos (uma vez)
1. Extraia o `valor-idle-hub-projeto.zip` numa pasta.
2. No repositório recém-criado, clique em **uploading an existing file**.
3. Arraste **todo o conteúdo da pasta** (`src`, `.github`, `package.json`,
   `package-lock.json`, `.gitignore`, `README.md`, `PUBLICAR.md`).
   Arraste as pastas e os arquivos, não a pasta de fora.
   Se a pasta `.github` não aparecer, ative "Itens ocultos" no Explorador (aba Exibir).
4. Clique em **Commit changes**.

## Parte 3 — Primeira versão (uma vez)
1. No repositório: **Releases** (coluna da direita) → **Create a new release**.
2. Em **Choose a tag**, digite `v0.2.0` e clique em **Create new tag**.
3. Título: `v0.2.0`. Clique em **Publish release**.
4. Abra a aba **Actions**. Vai aparecer "Publicar versao" rodando (3 a 6 minutos).
5. Quando ficar verde, volte em **Releases**: o arquivo
   `Valor-Idle-Hub-Setup-0.2.0.exe` estará lá. É esse que você instala e passa para os amigos.

## Parte 4 — Cada atualização nova
1. Eu te mando os arquivos alterados. No GitHub, abra o arquivo (ex.: `src/main.js`),
   clique no lápis, cole o novo conteúdo e faça **Commit changes**.
   (Ou use **Add file → Upload files** para vários.)
2. **Releases → Create a new release**, tag com número maior (ex.: `v0.3.0`) → **Publish release**.
3. Aguarde a aba Actions ficar verde.
4. Pronto: quem tem o app instalado recebe a atualização sozinho ao abrir
   (ou em até 4 horas, se já estiver aberto). Aparece o botão verde
   **"Reiniciar e atualizar"** na barra.

## Avisos
- O instalador não é assinado digitalmente, então o Windows mostra
  "O Windows protegeu o computador" na instalação. Clique em
  **Mais informações → Executar assim mesmo**. Avise seus amigos disso.
- O repositório público mostra o código do app (não tem senha nem dado seu nele).
- Seus logins e nomes de conta continuam salvos ao passar da versão em pasta
  para a versão instalada.
- O número de cada versão precisa ser **maior** que o da anterior.
