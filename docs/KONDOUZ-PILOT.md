# KøndouZ — Escopo e operação do piloto

Atualização: 31/12/2026. Repositório oficial: [nous-cond2](https://github.com/sovive89/nous-cond2). Coordenação: [issue #28](https://github.com/sovive89/nous-cond2/issues/28).

## Escopo

Plataforma white-label mobile-first de gestão condominial, direcionada inicialmente a condomínios horizontais, com expansão futura a verticais. Módulos planejados: Access (convites/visitantes/credenciais), Residence (unidades, moradores e veículos), Finance (taxas, boletos, prestação de contas), Connect (comunicados, ocorrências e notificações), Ads (comércio local), Admin (permissões e relatórios) e Core (API, identidade, persistência e integrações AWS). Interfaces: morador, administração, visitante e anunciante.

Fora do piloto: reservas, Smart Locker, Wave Sensor, vigilância/monitoramento/CFTV inteligente. Sem acionamento físico automático, pagamentos ou dados biométricos reais na primeira homologação.

Preservar README e código existentes; `nous_cond` é demonstração anterior, não base oficial. Lovable é referência visual, não nova dependência. Identidade KøndouZ, mobile-first, azul-marinho/laranja/branco, sem reescrever identificadores técnicos indiscriminadamente.

## Evidências — 31/12/2026

- Main: `15a2fc55629944a26eb1370918d12afc262b5087`, [CI](https://github.com/sovive89/nous-cond2/actions/runs/53013085241) falhou no build Linux após 121 testes.
- [PR #27](https://github.com/sovive89/nous-cond2/pull/27): `2d8234ed524cf19d42c514019bf227e86002240c`, [CI verde](https://github.com/sovive89/nous-cond2/actions/runs/53021067935). Verificação independente local com Node 22.24.0/npm 10.9.11: instalação, Vitest 80/80, Guest Node 41/41, build normal, Liveness e preset AWS aprovados; manifesto SSR Amplify presente. Smoke HTTP local em /, /acessos e /cadastro-visitante: HTTP 200 em Node 20 e 22. Node 24/npm 11 não reproduziu o lockfile. Não houve deploy ou integração AWS real. Ainda há marca e conteúdo demo legados.
- Caracterização test-only em checkout separado da main: Guest Node 45/45 (quatro novos), Python/moto 7/7 (um novo). Resultado local; não é homologação. Os novos testes documentam inconsistências presentes e devem ser revisados ao corrigir o contrato. Integração distribuída ainda precisa de prova.
- Consultas somente leitura à AWS: aplicativo de desenvolvimento identificado, com branch dev, autobuild, criação automática de branches e preview por PR desabilitados. Isso não prova que inexistem outras automações externas nem que o ambiente foi homologado.
- Níveis: E0 proposta; E1 versionado no SHA; E2 execução controlada local; E3 CI no SHA exato; E4 homologação ponta a ponta autorizada com dados sintéticos; E5 produção autorizada, verificada e com rollback. Um checkbox não constitui evidência.

## Governança KZ-00

| Papel | Responsabilidade |
|---|---|
| KZ-00 | Orchestrator: coordenação geral |
| KZ-01 | Product: produto e roadmap |
| KZ-02 | Design: identidade visual/UX |
| KZ-03 | Frontend |
| KZ-04 | Backend |
| KZ-05 | DevOps/AWS |
| KZ-06 | Security/LGPD |
| KZ-07 | QA |
| KZ-08 | Business |
| KZ-09 | Research |
| KZ-10 | Documentation |
| KZ-11 | Claude: segunda opinião de engenharia |
| KZ-12 | Grok: auditoria independente |
| KZ-13 | Manus: execução complementar |

Papéis lógicos; não presumir Dots persistentes ou acesso ilimitado. GitHub é fonte do backlog; branches isoladas e revisão de PR. Proteger dados e credenciais, usar fixtures sintéticas; documentos públicos não devem conter dados pessoais ou detalhes sensíveis.

## Backlog priorizado e aceite

- [ ] Revisar PR #27: confirmar efeito de automações externas, validar marca e separar conteúdo demonstrativo antes de merge.
- [ ] #12/#13: consolidar contrato de convite/sessão, autorização, vínculo à unidade/condomínio; validar sucesso e casos inválido, expirado, revogado, reutilizado, concorrência e falhas de recuperação.
- [ ] #14/#15/#16: OTP por e-mail somente; validação com stubs/fixtures DataX, SES, Liveness, limites e persistência. Teste real somente em ambiente autorizado; não liberar portão.
- [ ] QA: celular/SSR, navegação, reload, erros, expiração/recuperação, isolamento e logs sem dados reais.
- [ ] P1: alinhar interface/admin/anúncios, conteúdo demo e documentação, sem apagar módulos legados.
- [ ] P2: validar um piloto comercial, adesão, custos de suporte e disposição a pagar. Hardware e vigilância regulada separadamente; nenhuma receita contratada presumida.

## Gate AWS e aprovação

Confirmar região/ambiente, todas as automações de deploy, CI, segurança, homologação, estimativa de custos e rollback. Despesas, mudanças críticas, operações destrutivas e publicação em produção exigem autorização expressa. Nenhum merge/deploy nesta fase.
