# Dependências locais do mundo imersivo

A experiência mantém as versões exatas de Three.js 0.180.0 e Astronomy Engine 2.1.19. O pacote é distribuído em modo CDN, tal como antes. O instalador é opcional e não altera as dependências npm do repositório principal.

## Instalar e validar

Na raiz do repositório integral, com Node.js/npm e rede disponíveis:

```powershell
node immersive/tools/prepare-vendor.mjs
node immersive/tools/prepare-vendor.mjs --verify
node immersive/tools/verify-release.mjs --strict --vendor
```

O instalador cria um projeto npm temporário com versões exatas, sem scripts de instalação, e utiliza o registo oficial. Verifica nome, versão, URL do pacote e a existência de integridade SHA-512 no lockfile. O npm verifica os tarballs durante a instalação. Copia `three.module.js`, `three.core.js`, `LICENSE` e `esm/astronomy.js` para `immersive/vendor/pinned-180-2119/`; o último preserva o aviso MIT original. Se esse aviso não estiver presente, o processo interrompe-se. Regista o lockfile, um package.json local para ESM e os hashes SHA-256 dos ficheiros copiados. Verifica os hashes e executa uma pequena verificação das APIs reais antes de selecionar o modo local. Os hashes são uma linha de base de integridade local, não uma assinatura independente do fornecedor.

Se a instalação falhar, mantém o modo anterior. Uma pasta de dependências já existente é verificada e não sobrescrita; se estiver alterada, investigar antes de a remover. Após copiar um novo pacote cumulativo, executar novamente o instalador para verificar os ficheiros locais e reativar o modo local. O verificador `--vendor` exige modo local e dependências válidas.

Para regressar deliberadamente ao CDN:

```powershell
node immersive/tools/prepare-vendor.mjs --cdn
```

A opção não elimina as cópias locais. Em modo local, erros de importação não originam uma nova consulta ao CDN. A alternativa de leitura e a simulação astronómica existente continuam a lidar com falhas de carregamento.

## Teste de integração antes de publicar

1. Servir o repositório completo através de Live Server ou outro servidor HTTP local, não por `file://`.
2. Com rede disponível, instalar e confirmar a verificação de dependências; confirmar os ficheiros e licenças antes de os adicionar ao Git.
3. Desligar o acesso à Internet (manter o servidor local disponível), abrir a página local numa nova janela e entrar no 3D. Confirmar que os dois módulos são servidos pelo servidor local, os capítulos funcionam e as opções astronómicas calculam posições. Testar a meteorologia simulada, as imagens e o som.
4. Inspecionar o separador Network do navegador para identificar pedidos externos que ainda existam; não ativar geolocalização/meteorologia real nesse teste. Repetir com rede e permissões, separadamente.
5. Antes de publicar em modo local, incluir todos os ficheiros de `immersive/vendor/pinned-180-2119/` e `dependency-mode.mjs` no artefacto publicado. Confirmar que o processo de publicação não os exclui. Não publicar os ficheiros temporários de instalação.

Isto reduz a dependência do CDN no cenário imersivo, não instala um service worker e não garante que o site publicado possa ser aberto offline pela primeira vez. A versão de leitura externa, a galeria WebGL alternativa e restantes páginas não foram convertidas nesta iteração. A consulta de meteorologia e fuso horário geográfico continua a requerer rede, quando solicitada.

## Validação desta versão

- 43 verificações novas passaram com imports simulados e ficheiros temporários: URLs locais e CDN, ausência de fallback, versões incorretas, ficheiros ausentes ou alterados e manifesto inválido.
- `verify-release.mjs --vendor` rejeitou corretamente a ausência das bibliotecas. O instalador falhou de forma segura quando executado com npm em modo offline e sem os pacotes na cache; o ficheiro de seleção permaneceu inalterado.
- O ambiente de preparação não conseguiu resolver `registry.npmjs.org`. Não foram incluídas bibliotecas reais, e os smoke tests das APIs reais não foram executados. O teste integrado no servidor local, as dependências transitivas efetivas, a compatibilidade das bibliotecas reais e a publicação estão pendentes.

Fontes: https://threejs.org/manual/pages/installation.html ; https://www.npmjs.com/package/three/v/0.180.0 ; https://www.npmjs.com/package/astronomy-engine/v/2.1.19 .
