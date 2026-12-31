import { normalizeCpf, normalizeName } from './verification.mjs';

const DATA_X_ORIGIN = 'https://api.datax.plus';

function providerError(status) {
  const error = new Error('DataX identity verification unavailable');
  error.code = 'DATAX_UNAVAILABLE';
  error.providerStatus = status;
  return error;
}

function comparableName(value) {
  return normalizeName(value).normalize('NFD').replace(/\p{M}/gu, '');
}

/**
 * Server-only DataX adapter. The API key must never be exposed to a browser.
 * Only a boolean identity decision is returned; the provider response is not retained.
 */
export function createDataXIdentityProvider({
  apiKey = process.env.DATAX_API_KEY,
  fetcher = globalThis.fetch,
  baseUrl = DATA_X_ORIGIN,
  timeoutMs = 8000,
} = {}) {
  return {
    async matches({ name, cpf }) {
      if (!apiKey) throw providerError('not_configured');
      if (typeof fetcher !== 'function') throw providerError('no_fetch');

      let normalizedCpf;
      let normalizedName;
      try {
        normalizedCpf = normalizeCpf(cpf);
        normalizedName = comparableName(name);
      } catch {
        return false;
      }

      let endpoint;
      try {
        const origin = new URL(baseUrl);
        if (origin.protocol !== 'https:' || origin.username || origin.password || origin.search || origin.hash) {
          throw new Error('Invalid DataX URL');
        }
        endpoint = new URL(`/v1/pessoas/${encodeURIComponent(normalizedCpf)}`, origin);
        if (endpoint.origin !== origin.origin) throw new Error('Cross-origin DataX endpoint');
      } catch {
        throw providerError('configuration');
      }

      let response;
      try {
        response = await fetcher(endpoint, {
          method: 'GET',
          headers: { accept: 'application/json', 'api-key': apiKey },
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch {
        throw providerError('network');
      }
      if (!response.ok) throw providerError(response.status);

      let record;
      try {
        record = await response.json();
      } catch {
        throw providerError('invalid_response');
      }
      if (!record || typeof record !== 'object' || Array.isArray(record)) throw providerError('invalid_response');

      let returnedCpf;
      let returnedName;
      try {
        returnedCpf = normalizeCpf(String(record.cpf ?? ''));
        returnedName = comparableName(String(record.nome ?? ''));
      } catch {
        return false;
      }

      return returnedCpf === normalizedCpf
        && returnedName === normalizedName
        && String(record.situacaoCadastral ?? '').trim().toLocaleUpperCase('pt-BR') === 'REGULAR'
        && record.falecido !== true;
    },
  };
}
