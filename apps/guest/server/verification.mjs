// Server only. Provider adapters must authenticate responses and bind them to the persisted invitation.
export function normalizeCpf(input) {
  if (typeof input !== 'string' || !/^(\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(input)) throw new Error('Invalid CPF');
  const cpf = input.replace(/\D/g, '');
  if (/^(\d)\1{10}$/.test(cpf)) throw new Error('Invalid CPF');
  for (const length of [9,10]) {
    const sum = [...cpf.slice(0,length)].reduce((s,d,i)=>s+Number(d)*(length+1-i),0);
    if (Number(cpf[length]) !== (sum*10%11)%10) throw new Error('Invalid CPF');
  }
  return cpf;
}
export function normalizeName(input) {
  if (typeof input !== 'string' || input.length > 200) throw new Error('Invalid name');
  const name = input.normalize('NFC').trim().replace(/\s+/g,' ').toLocaleUpperCase('pt-BR');
  if (!/^\p{L}[\p{L}\p{M} .’'-]+$/u.test(name) || !name.includes(' ')) throw new Error('Invalid name');
  return name;
}
// Compare only authenticated provider data, never browser-supplied results.
export function matchesIdentity(submitted, verified) {
  try {
    return normalizeCpf(submitted.cpf) === normalizeCpf(verified.cpf)
      && normalizeName(submitted.name) === normalizeName(verified.name)
      && /^\d{4}-\d{2}-\d{2}$/.test(submitted.birthDate)
      && submitted.birthDate === verified.birthDate;
  } catch { return false; }
}
// Inject AWS SDK v3 client and command constructors on the server.
// Persist and atomically reserve session IDs before returning them to clients.
export function awsLiveness({client, CreateFaceLivenessSessionCommand, GetFaceLivenessSessionResultsCommand, threshold}) {
  if (!Number.isFinite(threshold) || threshold <= 0 || threshold > 100) throw new Error('Invalid threshold');
  return {
    async create(clientRequestToken) {
      if (!clientRequestToken) throw new Error('Missing idempotency token');
      const result = await client.send(new CreateFaceLivenessSessionCommand({ClientRequestToken:clientRequestToken}));
      if (!result.SessionId) throw new Error('Missing AWS session');
      return result.SessionId;
    },
    async verify(persistedSessionId) {
      if (!persistedSessionId) return false;
      const result = await client.send(new GetFaceLivenessSessionResultsCommand({SessionId:persistedSessionId}));
      return result.SessionId === persistedSessionId && result.Status === 'SUCCEEDED'
        && Number.isFinite(result.Confidence) && result.Confidence >= threshold;
    }
  };
}
