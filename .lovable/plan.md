# Reservas e ajustes visuais — somente front end

## Objetivo
Concentrar a próxima etapa no módulo Reservas, mantendo os ajustes visuais já solicitados. Usar os conceitos das nove imagens para organizar condomínio, unidade e espaços na demonstração de reservas. As imagens orientam a relação entre condomínio, edifícios, unidades, pessoas, vínculos e espaços; não substituem a referência visual aprovada nem autorizam criar banco de dados ou integrações.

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

### 1. Tela de Reservas
- Substituir a apresentação descritiva atual de `/reservas` por uma tela própria, mantendo exatamente “Reservas” e “Áreas comuns e mudanças.”.
- Apresentar espaços demonstrativos, inicialmente Espaço Gourmet e Salão de Festas, e a opção Mudanças, já previstos no conteúdo do módulo.
- Usar cartões compactos com ícones e detalhes de cada opção; não alterar os outros módulos nesta etapa.

### 2. Disponibilidade e seleção
- Permitir escolher um espaço, consultar um calendário mensal demonstrativo e selecionar uma data e um horário disponível no exemplo.
- Diferenciar visualmente a seleção, os horários disponíveis e os indisponíveis, sempre identificados como demonstração.
- Para Mudanças, oferecer seleção de data e horário e um campo de observação opcional, sem envio à portaria.
- Relacionar a prévia ao Taguá Life Center e à unidade demonstrativa do morador.
- Não inventar preços, limites oficiais, antecedência obrigatória, documentos exigidos ou penalidades.

### 3. Resumo da solicitação
- Exibir espaço ou mudança, data, horário e unidade antes de concluir a prévia.
- Permitir voltar e corrigir a seleção.
- Usar uma conclusão explicitamente demonstrativa: nenhuma reserva real será criada, nenhum horário será bloqueado e nenhuma equipe será notificada.
- Descartar as seleções ao recarregar a página, sem armazenamento permanente.

### Fora desta etapa
Não desenvolver os fluxos de Serviços, Família, Acessos, Encomendas, Veículos, Mural, Portaria ou Administração. As referências enviadas continuam como orientação para etapas futuras, sem ampliar o trabalho atual.

## Limites da demonstração
Os formulários servem para visualizar o fluxo e seu resumo. Nenhuma informação é enviada, persistida ou compartilhada; ao recarregar, as alterações demonstrativas são descartadas. Usar apenas dados fictícios e deixar esse limite visível antes da confirmação.

Não implementar PostgreSQL, Redis, armazenamento, filas, sensores, automações, autenticação, auditoria real ou políticas de acesso. Os princípios de segurança das imagens orientarão os avisos e a organização das telas, sem alegar proteção técnica ou conformidade legal já implementada.

O Atendente IA permanece demonstrativo. Na página inicial, limitar as mudanças à capa, à engrenagem, ao tamanho do banner, à posição do Atendente IA e à marca do rodapé.

## Detalhes técnicos
- Manter React, TypeScript e a navegação existente com TanStack Router.
- Reutilizar a estrutura visual de `DemoLayout`, os ícones e os controles existentes, acrescentando uma apresentação específica para Reservas.
- Separar dados fictícios, configurações de marca e telas; relacionar os exemplos por identificadores estáveis, sem criar tabelas ou chamadas de servidor.
- Manter alterações temporárias somente em estado de interface, sem localStorage ou armazenamento remoto.
- Usar os tokens semânticos de `src/styles.css` e preservar os textos aprovados em `src/config/modules.ts`.

## Verificação para aprovação da entrega
- Conferir navegação, listas, detalhes, formulários e resumos no celular e em tela ampla.
- Confirmar o banner maior, sem sobreposição, e o Atendente IA alinhado ao título da ocupação em 360 px, 390 px e tela ampla.
- Verificar consistência da unidade demonstrativa e exercitar o fluxo de escolher espaço ou mudança, data, horário, revisar e voltar.
- Testar que apenas uma seleção completa e disponível no exemplo permite abrir o resumo, sem aplicar regras oficiais não fornecidas.
- Exercitar avisos demonstrativos e confirmar que nenhuma ação envia dados, ativa localização, libera acesso ou efetua cobrança.
- Adicionar testes pequenos para novas validações locais que forem necessárias, sem inventar regras de negócio.
- Executar os testes relevantes e verificar os registros de compilação após as mudanças.
