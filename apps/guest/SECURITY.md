# NØUS Guest — fundação de segurança

Status: código de primitives server-side, ainda não conectado à PWA, banco, e-mail ou provedores. Não concede acesso físico. Branch independente da interface Resident.

## Fluxo alvo

1. Morador autenticado cria convite com tenant, unidade, categoria, janela de acesso e escopo. Link aleatório de 256 bits, validade de resgate até 24h (distinta da autorização física). Usar token no fragmento, POST explícito após ação humana, limpar URL, Referrer-Policy no-referrer e Cache-Control no-store. GET e prévias de mensageiros não consomem convite. Verificar Turnstile e rate limit antes do resgate.
2. Consumir convite e criar sessão em uma transação. Cookie __Host-, Secure, HttpOnly, SameSite=Strict, sem armazenamento local. Sessão de 30min no máximo, nunca além da validade do convite; recuperação por reemissão autorizada. Validação da origem/CSRF em toda mutação. Não usar fingerprint invasivo.
3. Nome, CPF e e-mail; OTP aleatório de 6 dígitos, 5min, máximo 5 tentativas cumulativas, 3 envios com intervalo de 60s. Gravar HMAC, não o código. Enviar somente pelo adaptador de e-mail server-side. Não retornar código em JSON ou logs. Aplicar limites persistentes adicionais por convite, sessão, endereço e IP protegido por HMAC; não confiar em cabeçalhos IP não validados. Respostas genéricas contra enumeração.
4. Criar AWS Face Liveness session apenas após OTP confirmado e Turnstile quando necessário. Backend vincula sessão AWS ao convite/tenant e consulta resultado oficial, sem aceitar pontuação do navegador. Frontend recebe somente credenciais temporárias de streaming; segredos permanentes no backend. Limitar novas sessões e custos. Validar limiar conforme testes e risco.
5. Serpro Datavalid: consulta server-side conforme contrato e disponibilidade da biometria. Aprovação somente por resultado oficial e critérios definidos; ausência de base, erro ou divergência ficam pendentes para alternativa humana. Não tratar liveness isolado como prova de identidade.
6. Separar identidade de autorização. Favorito só reaproveita cadastro/biometria quando ainda válido, sob política de revalidação. Emissão de credencial física após confirmação das verificações e do terminal. Revogação com evento, confirmação do equipamento e contingência offline. Nunca bloquear saída de emergência.
7. Morador vê status, nunca CPF integral, imagens biométricas, respostas brutas ou OTP. Auditoria sem esses dados. People counting e anti-tailgating são escopo do Edge, não deste pacote.

## Código disponível

- security.mjs: tokens, sessão, OTP, rate limit, Turnstile, AES-GCM e gate de elegibilidade para solicitar provisionamento. Operações de estado retornam o próximo registro; não são um banco.
- security.test.mjs: testes unitários via Node 22+ com `node --test apps/guest/server/security.test.mjs`.

## Bloqueios antes de produção

- Persistência transacional obrigatória: convidar/resgatar/OTP/rate limit com locks ou CAS; restrições únicas, tenant e sessão em todos os registros. Nunca usar memória em produção. O OTP anterior deve ser carregado pelo servidor, não escolhido pelo cliente. Registrar emissão/entrega e lidar com falha do e-mail sem vazar código. Persistir confirmação do e-mail em atestado próprio com validade de política (distinta dos 5min do desafio).
- Lovable gerencia migrações conforme AGENTS.md; não foram editadas. Definir RLS, permissões server-only, autenticação do morador e tabelas de convites, sessões, desafios, verificações, permissões e auditoria por esse fluxo.
- Integrar endpoints e UI Guest, adaptador de e-mail, Turnstile no navegador, AWS e Serpro. Aplicar limites distribuídos antes de ações externas. Não aceitar claims de aprovação enviados por clientes.
- Chaves separadas (HMAC convite/sessão, OTP/rate e criptografia), 32 bytes aleatórios, rotação e KMS/secret store em produção. Não usar variáveis VITE_ para segredos. O .env existente na raiz está versionado; revisar sem expor valores; não usar para credenciais AWS, Serpro, SMTP, Turnstile ou service_role. Chaves reais nunca no Git.
- LGPD: definir base legal, finalidade, retenção e exclusão, alternativa acessível à biometria, acesso mínimo e tratamento de incidentes. Não armazenar imagens sem necessidade. Para objetos de imagem usar armazenamento privado e criptografia com KMS; o helper AES-GCM destina-se a campos de texto.
- Testes de concorrência, replay, revogação, CSRF, isolamento entre condomínios, falhas externas e segurança de terminais; revisão e auditoria antes de produção. Sem aprovação automática na ausência de dados.

## Interface

Mesmo visual do Resident; marca do condomínio em destaque, NØUS no rodapé, Ø com traço diagonal laranja. Texto, logotipo, fundo, cores e fontes permitidas por condomínio; avisos obrigatórios e fluxo fixos. Boas-vindas -> cadastro -> OTP -> vivacidade -> validação -> confirmação. Nenhum mock deve apresentar autorização real.
