# Nous Neighbor Nexus

Desenvolva um aplicativo mobile-first de gestão, segurança, automação e serviços condominiais, utilizando a imagem anexada como referência visual obrigatória.

1. Identidade visual

* Preservar rigorosamente a estética, as cores, os ícones, os gradientes e o estilo dos cards da imagem de referência.
* Fundo azul-marinho escuro, detalhes luminosos e destaques em laranja.
* Interface premium, compacta e intuitiva.
* Priorizar telas de smartphones, especialmente iOS e Android.
* Arquitetura white-label, permitindo personalização de logotipo, cores e identidade visual por incorporadora e condomínio.
* Utilizar inicialmente a Tecnisa como marca principal e o Taguá Life Center como empreendimento demonstrativo.
* A marca NØUS deverá aparecer discretamente no rodapé: Powered by NØUS.

2. Cabeçalho

Manter os seguintes elementos:

* Logotipo da incorporadora.
* Nome do condomínio.
* Sino de notificações.
* Botão compacto de Emergência, com proteção contra acionamento acidental.
* Avatar do morador, direcionando para a página de perfil.

3. Carrossel publicitário

Criar um banner horizontal de destaque, destinado a publicidade, campanhas comerciais e comunicados.

* Transição automática animada.
* Navegação por gestos horizontais.
* Setas laterais.
* Indicadores de posição.
* Imagens e links configuráveis.
* Suporte futuro a campanhas publicitárias segmentadas por empreendimento.

Ao lado direito do banner, posicionar um botão compacto Atendente IA, com ícone de assistente virtual e destaque luminoso em laranja.

Maximizar o espaço publicitário sem comprometer a usabilidade.

4. Ocupação em tempo real

Criar quatro indicadores compactos, com ícones, contagem de ocupação e barras de progresso animadas.

Utilizar inicialmente os seguintes dados demonstrativos:

* Academia: 12/25 pessoas.
* Sala de Estudo: 4/12 pessoas.
* Piscina: 18/40 pessoas.
* Lavanderia: 8/12 máquinas em uso.

Preparar os componentes para receber dados de APIs, sensores IoT e sistemas de people counting.

Não apresentar indicadores de ocupação para áreas de uso exclusivamente reservado.

5. Módulos principais

Organizar os cards em duas colunas, mantendo o estilo da imagem de referência.

Utilizar exatamente os seguintes títulos e subtítulos:

Reservas

Áreas comuns e mudanças.

Ícone: calendário.

Serviços

Manutenção, serviço de quarto e outros.

Ícone: chave inglesa com uma vassoura cruzada atrás, seguindo o mesmo estilo visual dos demais ícones.

Portaria

Chamados, ocorrências e soluções de convivência.

Ícone: escudo.

Família

Localização e segurança da sua família.

Ícone: família.

Acessos

Visitantes, hóspedes e prestadores.

Ícone: pessoas com símbolo de adição.

Encomendas

Entregas, recebimento e retirada.

Ícone: caixa de encomenda.

Mural

Assembleias, eventos, festas e avisos.

Ícone: megafone.

Administração

Contatos, SAC, chat e FAQ.

Ícone: edifício administrativo.

Veículos

Cadastro e garagem.

Ícone: automóvel.

6. Funcionalidades previstas

Preparar páginas independentes para cada módulo.

* Reservas: calendário, disponibilidade, agendamento de áreas comuns e mudanças.
* Serviços: manutenção, limpeza, agendamento de serviço de quarto e demais serviços oferecidos pelo condomínio.
* Portaria: abertura e acompanhamento de chamados, ocorrências e questões de convivência.
* Família: mapa interno do condomínio, futura integração Bluetooth e localização familiar mediante autorização, com acesso restrito aos responsáveis.
* Acessos: convites por links temporários, visitantes, hóspedes e prestadores de serviços.
* Encomendas: notificações, recebimento, retirada e acompanhamento.
* Mural: assembleias, eventos, festas e comunicados.
* Administração: contatos, SAC, chat e perguntas frequentes.
* Veículos: cadastro de veículos, vagas e acesso à garagem.
* Atendente IA: interface conversacional por texto, preparada para integração futura com inteligência artificial e comandos por voz.

7. Arquitetura técnica

Utilizar:

* React.
* TypeScript.
* Tailwind CSS.
* Componentes reutilizáveis.
* Supabase para autenticação, banco de dados, armazenamento e atualizações em tempo real.
* Arquitetura multi-tenant com isolamento de dados por condomínio.
* Row Level Security.
* Estrutura PWA instalável.
* Camada de integração com APIs externas e dispositivos IoT.

Separar identidade visual, regras de negócio, permissões e configurações por empreendimento.

8. Primeira etapa de desenvolvimento

Nesta primeira etapa, priorizar a construção fiel da página inicial do morador.

Implementar:

* Layout responsivo mobile-first.
* Carrossel publicitário funcional e animado.
* Indicadores de ocupação.
* Navegação entre módulos.
* Botão do atendente IA.
* Página de perfil.
* Dados demonstrativos claramente identificados.

Não simular integrações reais como se estivessem operacionais.

Não criar painel administrativo nesta primeira etapa.

Não alterar os títulos, subtítulos, identidade visual ou organização estabelecida sem autorização.

A imagem anexada é a referência principal de design. Não substituir sua estética por um template genérico.

Nome interno do projeto: NØUS Condomínios.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/95e807e7-ad5d-47af-948b-27e2e6a960d1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
