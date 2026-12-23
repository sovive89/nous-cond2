export const moduleDefinitions = [
  {
    slug: "reservas",
    path: "/reservas",
    title: "Reservas",
    subtitle: "Áreas comuns e mudanças.",
    icon: "calendar",
    tone: "blue",
    introduction: "Consulte espaços, horários e organize sua próxima reserva.",
    note: "Calendário e disponibilidade exibidos nesta etapa são ilustrativos. Nenhuma reserva real será criada.",
    features: [
      { title: "Espaço Gourmet", description: "Consulte regras, capacidade e horários para confraternizações." },
      { title: "Salão de Festas", description: "Visualize a disponibilidade e os documentos necessários." },
      { title: "Mudanças", description: "Organize a data, o horário e a autorização de acesso da equipe." },
    ],
  },
  {
    slug: "servicos",
    path: "/servicos",
    title: "Serviços",
    subtitle: "Manutenção, serviço de quarto e outros.",
    icon: "services",
    tone: "orange",
    introduction: "Serviços do condomínio reunidos em um só lugar.",
    note: "Os serviços e valores apresentados são exemplos. Agendamentos e pagamentos ainda não estão conectados.",
    features: [
      { title: "Manutenção", description: "Solicite reparos e acompanhe o atendimento da equipe técnica." },
      { title: "Limpeza", description: "Conheça os serviços de limpeza oferecidos aos moradores." },
      { title: "Serviço de quarto", description: "Consulte opções, disponibilidade e condições de agendamento." },
    ],
  },
  {
    slug: "portaria",
    path: "/portaria",
    title: "Portaria",
    subtitle: "Chamados, ocorrências e soluções de convivência.",
    icon: "shield",
    tone: "blue",
    introduction: "Um canal direto para cuidar da vida no condomínio.",
    note: "Nenhum chamado enviado nesta demonstração será recebido pela portaria. Em uma emergência, ligue 190.",
    features: [
      { title: "Abrir chamado", description: "Registre uma solicitação e acompanhe cada atualização." },
      { title: "Ocorrências", description: "Comunique situações que precisam da atenção da equipe." },
      { title: "Convivência", description: "Consulte regras e encontre orientação para questões do dia a dia." },
    ],
  },
  {
    slug: "familia",
    path: "/familia",
    title: "Família",
    subtitle: "Localização e segurança da sua família.",
    icon: "family",
    tone: "purple",
    introduction: "Cuidado e privacidade para quem você ama.",
    note: "Não há localização ativa. O recurso futuro dependerá de autorização, integração Bluetooth e acesso restrito aos responsáveis.",
    features: [
      { title: "Mapa interno", description: "Visualize áreas e referências do condomínio quando o mapa for integrado." },
      { title: "Localização familiar", description: "Compartilhamento somente mediante autorização de cada integrante." },
      { title: "Autorizações", description: "Gerencie quem pode acompanhar e autorizar os membros da família." },
    ],
  },
  {
    slug: "acessos",
    path: "/acessos",
    title: "Acessos",
    subtitle: "Visitantes, hóspedes e prestadores.",
    icon: "access",
    tone: "green",
    introduction: "Convites simples, com validade e mais controle.",
    note: "Links e códigos exibidos são ilustrativos e não liberam acesso à portaria.",
    features: [
      { title: "Convite temporário", description: "Crie um link com validade para uma visita ou evento." },
      { title: "Visitantes e hóspedes", description: "Organize autorizações recorrentes ou para um período." },
      { title: "Prestadores", description: "Cadastre o serviço, o responsável e o horário previsto." },
    ],
  },
  {
    slug: "encomendas",
    path: "/encomendas",
    title: "Encomendas",
    subtitle: "Entregas, recebimento e retirada.",
    icon: "package",
    tone: "orange",
    introduction: "Do recebimento à retirada, tudo mais fácil de acompanhar.",
    note: "As encomendas desta tela são exemplos e não representam entregas reais.",
    features: [
      { title: "Aguardando retirada", description: "Pedido demonstrativo recebido na portaria hoje, às 14h20." },
      { title: "Retirada com código", description: "Apresente uma identificação e o código quando a integração estiver ativa." },
      { title: "Histórico", description: "Consulte recebimentos e retiradas anteriores do seu endereço." },
    ],
  },
  {
    slug: "mural",
    path: "/mural",
    title: "Mural",
    subtitle: "Assembleias, eventos, festas e avisos.",
    icon: "megaphone",
    tone: "teal",
    introduction: "Acompanhe o que acontece na sua comunidade.",
    note: "Eventos, datas e comunicados desta página são conteúdos demonstrativos.",
    features: [
      { title: "Assembleia ordinária", description: "Comunicado ilustrativo · 28 de janeiro, às 19h30." },
      { title: "Festa da comunidade", description: "Evento ilustrativo · Salão de Festas, 7 de fevereiro." },
      { title: "Avisos gerais", description: "Informações da administração e comunicados de manutenção." },
    ],
  },
  {
    slug: "administracao",
    path: "/administracao",
    title: "Administração",
    subtitle: "Contatos, SAC, chat e FAQ.",
    icon: "building",
    tone: "blue",
    introduction: "Fale com a administração e encontre respostas.",
    note: "Chat e SAC são demonstrações de interface e não enviam mensagens nesta etapa.",
    features: [
      { title: "Canais de atendimento", description: "Telefone, e-mail e horários da administração do condomínio." },
      { title: "SAC e chat", description: "Escolha o assunto e acompanhe suas solicitações quando conectado." },
      { title: "Perguntas frequentes", description: "Respostas sobre boletos, regras, documentos e atendimento." },
    ],
  },
  {
    slug: "veiculos",
    path: "/veiculos",
    title: "Veículos",
    subtitle: "Cadastro e garagem.",
    icon: "car",
    tone: "cyan",
    introduction: "Seus veículos e sua garagem sempre organizados.",
    note: "Veículos e vagas apresentados são ilustrativos. O controle de acesso à garagem não está conectado.",
    features: [
      { title: "Meus veículos", description: "Cadastre modelo, cor e placa para facilitar a identificação." },
      { title: "Minhas vagas", description: "Consulte as vagas vinculadas à sua unidade." },
      { title: "Acesso à garagem", description: "Gerencie permissões quando a integração estiver disponível." },
    ],
  },
] as const;

export type ModuleDefinition = (typeof moduleDefinitions)[number];
export type ModuleSlug = ModuleDefinition["slug"];
export type ModulePath = ModuleDefinition["path"];
export type AppPath = ModulePath | "/" | "/perfil" | "/atendente" | "/notificacoes";

export function getModuleDefinition(slug: ModuleSlug): ModuleDefinition {
  const definition = moduleDefinitions.find((item) => item.slug === slug);
  if (!definition) throw new Error(`Módulo não encontrado: ${slug}`);
  return definition;
}

export function asAppPath(path: string): AppPath {
  const validPaths = new Set<string>([
    "/",
    "/perfil",
    "/atendente",
    "/notificacoes",
    ...moduleDefinitions.map((item) => item.path),
  ]);
  return validPaths.has(path) ? (path as AppPath) : "/";
}

export function createModuleHead(slug: ModuleSlug) {
  const definition = getModuleDefinition(slug);
  const description = `${definition.subtitle} ${definition.introduction}`;
  return {
    meta: [
      { title: `${definition.title} | Taguá Life Center` },
      { name: "description", content: description },
      { property: "og:title", content: definition.title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
