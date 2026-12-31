# ÀtriØ em dev

Na região us-east-1, o Amplify dev serve o conteúdo de apps/guest/registration na raiz. O arquivo simular.html emite um convite de teste. A página index.html trata o convite real separadamente. A aplicação anterior continua independente.

A função Python da pilha atrio-access-invite-dev usa invitation_base.py seguido de preview.py no mesmo index.py. O primeiro arquivo reproduz o código anterior da pilha e preserva a emissão autenticada por JWT. Para gerar o código da função na pasta infra, use `cat invitation_base.py preview.py > /tmp/index.py`. Defina PREVIEW_ORIGIN com a origem HTTPS exata do Amplify dev. As duas rotas POST adicionais são /v1/invitations/demo e /v1/invitations/redeem. Ambas usam a integração Lambda existente da rota validate. As regras dev estão em amplify-rules.json. Não substituir outras regras em ambientes compartilhados.

O resgate de demonstração exige ação do visitante, usa uma atualização condicional no DynamoDB e só aceita tokens do espaço GUEST_DEMO. Os links expiram em 15 minutos. Os registros de teste ocupam até 4096 posições reutilizáveis e dois contadores de limite. Não armazenam dados pessoais. SMS, e-mail, CPF e o enquadramento facial são simulações locais. Não há sessão autenticada, câmera, cobrança biométrica ou acesso físico. A API de verificação de convites reais só consulta a validade. A emissão de sessões reais permanece bloqueada até configurar Turnstile, montar o serviço de cadastro protegido e conectar os provedores.

## Testes na raiz

- `npm test` e `npm run build`
- `node --test apps/guest/server/*.test.mjs apps/guest/tests/*.test.mjs`
- Com Python 3.12 e `moto[dynamodb]>=5,<6` instalado, execute `python -m unittest discover -s apps/guest/tests`.
