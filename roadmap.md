# Etapa atual — somente front end

- [x] Ampliar banner e colocar Atendente IA chamativo no espaço inferior direito, ao lado de Veículos.
- [x] Adicionar engrenagem de configurações gerais, mantendo capa e logo configuradas por empresa.
- [x] Usar logo NØUS minimalista no rodapé, sem subtítulo.
- [x] Criar Reservas com espaços, mudanças, calendário, horários e resumo demonstrativo.
- [x] Verificar interações, visual móvel, testes e compilação.

- [x] Apresentar áreas de Reservas em cartões com foto e nome, em duas colunas.
- [x] Retirar edição de capa da interface do morador.

- [x] Atualizar Reservas com as áreas informadas, quatro churrasqueiras individuais e fotos ilustrativas.
- [x] Verificar seleção das novas áreas e cartões lado a lado no celular.
- [x] Abrir o calendário da área ao tocar no cartão e verificar data, horário e revisão demonstrativa.

- [x] Ajustar gourmet, salões de festas e churrasqueiras para reserva somente do dia inteiro.
- [x] Verificar calendário e resumo para dia inteiro e horários das demais áreas.
- [x] Preparar convites demonstrativos em Acessos com seleção de 15 contatos favoritos já salvos, sem impor limite máximo.
- [x] Manter o preenchimento do visitante fora da interface do morador.

## Etapa futura — adiada pelo usuário

- Cadastro PWA separado do visitante autorizado em 31/12/2026; reaproveitamento real de favoritos ainda depende da integração futura.

## Correção atual

- [x] Retirar convites e favoritos do fluxo de Reservas.
- [x] Ajustar Acessos: favoritos já cadastrados dispensam repetir o formulário, sem liberar entrada automaticamente.
- [x] Verificar a separação entre Reservas e Acessos e os testes da regra.

## Emergência do morador

- [x] Criar acionamento demonstrativo ao segurar, com preenchimento e cancelamento ao soltar antes de completar.
- [x] Verificar toque breve, pressão completa e proteção contra repetição.
- [ ] Segundo acionamento: aguarda esclarecimento do usuário; interface da portaria fora desta etapa.

## Tipos de acesso

- [x] Separar hóspede, visitante e prestador na interface do morador.
- [x] Aplicar período de hóspede, visitante até 24 horas e prestador somente com entrada, empresa e nome.
- [x] Verificar os três fluxos e manter métodos de verificação indefinidos.
- [x] Completar prestador com nome completo, tipos de manutenção/serviço e entrada das 8h às 18h; edição administrativa futura.

## Cadastro do visitante — solicitação atual

- [ ] Criar página separada com captcha antes dos dados, nome completo, RG ou CPF, e-mail e nascimento.
- [ ] Verificar a sequência demonstrativa e validação dos dados sem aprovar identidade real.
- [ ] Conectar captcha, API cadastral e AWS reais: aguarda escolha da API e configuração do serviço de convites/credenciais.
- [ ] Transferir código para Sovive89/nous-cond2: aguarda confirmação do usuário sobre acesso público; não alterar sincronização automática.
