# Evolução das telas do morador — somente front end

## Objetivo
Usar os conceitos das nove imagens para organizar as informações e os fluxos das telas do morador. As imagens orientam a relação entre condomínio, edifícios, unidades, pessoas, vínculos e espaços; não substituem a referência visual aprovada nem autorizam criar banco de dados ou integrações.

## Ponto de partida confirmado
- Os nove módulos possuem títulos, subtítulos e descrições definidos em `src/config/modules.ts`.
- `ModulePage` apresenta atualmente uma introdução e cartões descritivos dos recursos, sem fluxos específicos por módulo.
- O perfil apresenta morador, unidade, resumo familiar, veículos e preferências demonstrativas.
- A página inicial utiliza `demoHomeData`, com campanhas e ocupação locais.

## O que preservar
- Fundo azul-marinho, detalhes luminosos em laranja, cartões compactos e organização em duas colunas na página inicial.
- Capa Tecnisa e empreendimento Taguá Life Center. No rodapé, manter “Powered by” e substituir a escrita Knows pela logo NØUS enviada, conforme a nova escolha do usuário.
- Banner publicitário com toda a largura disponível e Atendente IA fora dele, sem sobreposição.
- Títulos e subtítulos aprovados; ícone de Serviços com chave inglesa e vassoura.
- Sem painel administrativo, autenticação nova ou alterações nos serviços de dados existentes.

## Ordem de implementação

### 0. Ajustes de marca, capa e cabeçalho
- Manter a marca da incorporadora sobre a capa superior e permitir uma prévia local de edição da imagem, sem persistência ou painel administrativo.
- A configuração atual possui `coverImageUrl`; o cabeçalho apresenta sino, emergência e avatar, mas não possui engrenagem.
- Acrescentar a engrenagem ao lado da foto do perfil, preservando o sino e a proteção do botão de emergência.
- A engrenagem abre as configurações gerais do aplicativo, separadas do perfil: aparência (modo escuro, atual, e modo claro) e conexões. Nesta etapa, manter o modo escuro como o visual ativo; modo claro e conexões aparecem identificados como previstos, sem trocar o tema nem conectar serviços. A prévia de edição da capa fica separada dessas configurações.
- Usar a logo NØUS enviada como marca da desenvolvedora somente no rodapé, substituindo a escrita Knows. Preservar o desenho da marca, sem recriá-la.
- Exibir a logo de forma minimalista, sem o subtítulo “Conecte. Entenda. Evolua.” e sem o cenário das imagens enviadas; manter a assinatura discreta “Powered by”.
- Usar as imagens como referências de marca, sem colocar a composição inteira com telas de código no rodapé.

### 0.1 Banner e Atendente IA
- Hoje o Atendente IA ocupa uma linha própria abaixo do banner, alinhado à direita, deixando espaço vazio à esquerda.
- Mover o botão para a mesma linha do título “Ocupação em tempo real”, à direita e alinhado verticalmente à frase, eliminando a linha vazia.
- A imagem IMG_3852 confirma o ajuste: não deixar o botão isolado entre o banner e a ocupação. Manter o título completo e usar um botão compacto ao lado, reposicionando “Agora” na linha auxiliar se necessário.
- Usar o espaço liberado para aumentar a altura do banner deslizante no celular e em telas maiores, mantendo setas, indicadores, pausa e textos legíveis.

### 1. Organizar os exemplos compartilhados
Criar um conjunto pequeno de dados fictícios que conecte condomínio, torre, unidade, pessoa, vínculo e espaço. Usar os mesmos exemplos no perfil e nos módulos, evitando números ou nomes contraditórios.

Representar uma pessoa com um cadastro único e vínculos distintos, seguindo o conceito das imagens. Nesta etapa, isso organiza os exemplos exibidos, sem implantar controle real de permissões ou isolamento de dados.

### 2. Perfil, Família e Acessos
- Perfil: apresentar condomínio, torre, unidade e vínculo do morador de forma clara.
- Família: exibir integrantes fictícios, vínculos e informações de autorização; manter localização desativada e não solicitar Bluetooth, GPS ou dados biométricos.
- Acessos: separar visitantes, hóspedes e prestadores; permitir explorar um formulário de convite com unidade, período e categoria. A prévia deve informar que não libera acesso nem gera credencial válida.
- Não criar alternância para perfis administrativos nem expor dados pessoais reais.

### 3. Reservas e Serviços
- Reservas: lista de espaços, detalhes, calendário de disponibilidade demonstrativa e seleção de data e horário para uma prévia de solicitação.
- Serviços: catálogo de manutenção, limpeza e serviço de quarto, com detalhes e seleção de horário demonstrativo.
- Compartilhar a apresentação de data, horário e resumo entre os dois módulos, seguindo a ideia de agendamento comum das referências.
- Não inventar taxas, cobranças ou regras oficiais. Identificar horários e disponibilidade como exemplos, sem confirmar reservas reais.

### 4. Encomendas e Veículos
- Encomendas: lista de entregas fictícias, detalhe, estado de retirada e histórico ilustrativo; nenhum código deve liberar uma encomenda real.
- Veículos: lista de veículos e vagas fictícios, com formulário de cadastro para prévia local; nenhum comando de abertura de garagem.

### 5. Mural, Portaria e Administração
- Mural: lista de comunicados, eventos e assembleias com detalhes, usando conteúdo claramente demonstrativo.
- Portaria: lista de chamados e ocorrências, formulário de prévia e histórico ilustrativo. Informar que a portaria não receberá a solicitação.
- Administração: perguntas frequentes, canais de atendimento e prévia de SAC, sem inventar telefone ou e-mail oficial nem enviar mensagens.
- Manter a página Administração como área de atendimento do morador, não como painel de gestão.

## Limites da demonstração
Os formulários servem para visualizar o fluxo e seu resumo. Nenhuma informação é enviada, persistida ou compartilhada; ao recarregar, as alterações demonstrativas são descartadas. Usar apenas dados fictícios e deixar esse limite visível antes da confirmação.

Não implementar PostgreSQL, Redis, armazenamento, filas, sensores, automações, autenticação, auditoria real ou políticas de acesso. Os princípios de segurança das imagens orientarão os avisos e a organização das telas, sem alegar proteção técnica ou conformidade legal já implementada.

O Atendente IA permanece demonstrativo. Na página inicial, limitar as mudanças à capa, à engrenagem, ao tamanho do banner, à posição do Atendente IA e à marca do rodapé.

## Detalhes técnicos
- Manter React, TypeScript e a navegação existente com TanStack Router.
- Reutilizar a estrutura visual de `DemoLayout`, os ícones e os controles existentes, acrescentando apresentações específicas para os módulos.
- Separar dados fictícios, configurações de marca e telas; relacionar os exemplos por identificadores estáveis, sem criar tabelas ou chamadas de servidor.
- Manter alterações temporárias somente em estado de interface, sem localStorage ou armazenamento remoto.
- Usar os tokens semânticos de `src/styles.css` e preservar os textos aprovados em `src/config/modules.ts`.

## Verificação para aprovação da entrega
- Conferir navegação, listas, detalhes, formulários e resumos no celular e em tela ampla.
- Confirmar o banner maior, sem sobreposição, e o Atendente IA alinhado ao título da ocupação em 360 px, 390 px e tela ampla.
- Verificar consistência entre perfil, unidade, família, acessos, encomendas e veículos.
- Exercitar avisos demonstrativos e confirmar que nenhuma ação envia dados, ativa localização, libera acesso ou efetua cobrança.
- Adicionar testes pequenos para novas validações locais que forem necessárias, sem inventar regras de negócio.
- Executar os testes relevantes e verificar os registros de compilação após as mudanças.
