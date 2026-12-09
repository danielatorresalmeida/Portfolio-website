# Privacidade e arquitetura da experiência imersiva

## Dados e serviços

| Componente | Dados tratados | Quando | Retenção na aplicação |
| --- | --- | --- | --- |
| Geolocalização do navegador | Posição fornecida pelo navegador; a aplicação reduz a latitude e longitude a 0,1° | Pedido explícito do visitante | Coordenadas arredondadas em memória até desativar a localização ou sair do 3D |
| Coordenadas manuais | Latitude e longitude introduzidas | Apenas ao selecionar observador manual | Campos e cálculos em memória até sair do 3D; `autocomplete=off` é uma indicação ao navegador, não uma garantia |
| Open-Meteo: meteorologia | Coordenadas arredondadas do dispositivo, código meteorológico, vento e fuso | Tempo local selecionado e localização ativa; atualização em intervalos de pelo menos 15 minutos enquanto o mundo é visível | Última leitura em memória; cancelamento de pedidos ao desativar ou ocultar o mundo |
| Open-Meteo: fuso horário | Coordenadas selecionadas arredondadas a 0,1° | Clique explícito em resolver fuso | Cache em memória limitada a 16 entradas; limpa ao alterar observador, desativar localização ou sair |
| jsDelivr | Pedido dos módulos Three.js 0.180.0 e Astronomy Engine 2.1.19 | Entrada no 3D e carregamento do motor astronómico, apenas no modo CDN | O navegador pode conservar módulos na cache HTTP; não se enviam coordenadas como parâmetros ao CDN |
| Armazenamento local | Idioma, navegação, preferências do ambiente, data/hora de simulação, fuso manual, opções astronómicas, som e estado da demonstração de tarefas | Conforme utilização | Persiste no navegador; o código imersivo não grava coordenadas no armazenamento local |

As consultas HTTPS externas usam `credentials: omit` e `referrerPolicy: no-referrer` no `fetch` à Open-Meteo. O documento imersivo declara também uma política de referência `no-referrer`. Os servidores externos continuam a poder receber endereço IP e metadados normais de rede. Não é uma garantia de anonimato nem uma auditoria aos serviços externos ou ao site completo. A permissão de geolocalização é gerida pelo navegador: sair do 3D não revoga essa permissão, mas invalida resultados pendentes e elimina as coordenadas da sessão na aplicação. O navegador pode continuar um pedido de geolocalização já iniciado; o resultado é ignorado. O cancelamento de um pedido HTTP não apaga dados já recebidos pelo servidor.

A resolução geográfica do fuso é aproximada, particularmente junto de fronteiras; a seleção manual de um fuso IANA permanece disponível sem consulta à Open-Meteo. A astronomia usa as coordenadas manuais exatas apenas nos cálculos locais. A meteorologia real usa a localização do dispositivo, não o observador manual.

## Módulos e limites

- `world.mjs`: composição da cena, interface, estado, áudio, meteorologia e coordenação dos módulos.
- `world-lifetime.mjs`: ciclo de vida da sessão WebGL e libertação de recursos.
- `location-privacy.mjs`: arredondamento, identificação geográfica aproximada, cancelamento e cache limitada.
- `astronomy.mjs`, `civil-time.mjs`, `seasonal-events.mjs`, `stellar-catalogue.mjs`, `sky-bodies.mjs`, `night-sky.mjs`: cálculos do céu, relógio e visibilidade.
- `calendar.mjs`, `calendar-scene.mjs`, `architectural-profile.mjs`, `cloud-art.mjs`, `celestial-art.mjs`, `compass.mjs`: calendário e elementos procedurais.
- `camera-navigation.mjs`, `accessibility.mjs`, `project-gallery.mjs`: interação, foco e galeria.
- `../resume/data/base.mjs` e os quatro módulos complementares da pasta imersiva: dados profissionais e demonstrações; são necessários no repositório integral.

## Funcionamento sem rede

O modo de leitura estático não necessita de WebGL. O novo instalador `prepare-vendor.mjs` prepara cópias locais das versões fixas das duas bibliotecas, preservando a licença do Three.js e o aviso de licença do código da Astronomy Engine. A seleção é feita em `dependency-mode.mjs`, inicialmente CDN. O modo local não faz fallback silencioso ao CDN. Consultar `DEPENDENCIAS.md`. As cópias reais não foram incluídas: falta executar o instalador com acesso ao npm. Mesmo com as bibliotecas locais, a disponibilidade offline da página publicada não está garantida; a meteorologia real continua a depender de rede, com alternativa simulada.

## Validação integrada pendente

Testar no navegador real: permissão recusada, cancelamento durante pedido, nova entrada após saída, resposta tardia, troca de coordenadas durante resolução do fuso, mudança de separador e leitura durante consulta meteorológica. Usar ferramentas de rede para confirmar ausência de pedidos de localização sem consentimento e ausência de coordenadas em armazenamento persistente. Confirmar também o comportamento do site completo e a política de privacidade global antes de publicar.
