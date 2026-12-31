import { createDynamoSessionResolver } from './dynamo-session-resolver.mjs';
import { createAwsProviders } from './aws-providers.mjs';
import { createDataXIdentityProvider } from './datax-provider.mjs';
import { createRegistrationEngine } from './registration-engine.mjs';
import { createRegistrationRoutes } from './registration-routes.mjs';

/**
 * Server-only composition root for the real Guest registration endpoints.
 * `store`, `invitations`, `resolveSession`, and `rateLimit` must be durable,
 * tenant-scoped production implementations; never pass browser-provided values.
 */
export function createGuestRegistrationRuntime({
  store,
  invitations,
  resolveSession,
  sessionDynamo,
  rateLimit,
  origin,
  residentOrigin,
  resolveResident,
  otpSecret,
  ses,
  rekognition,
  commands,
  env = process.env,
  fetcher = globalThis.fetch,
  clock = Date.now,
}) {
  const aws = createAwsProviders({
    ses,
    rekognition,
    commands,
    fromEmail: env.GUEST_SES_FROM_EMAIL,
    configurationSet: env.GUEST_SES_CONFIGURATION_SET,
    livenessThreshold: Number(env.AWS_FACE_LIVENESS_THRESHOLD),
  });
  const identity = createDataXIdentityProvider({
    apiKey: env.DATAX_API_KEY,
    fetcher,
  });
  const engine = createRegistrationEngine({
    store,
    secret: otpSecret,
    email: aws.email,
    identity,
    liveness: aws.liveness,
    clock,
  });
  const handle = createRegistrationRoutes({
    engine,
    invitations,
    resolveSession: resolveSession ?? createDynamoSessionResolver({...sessionDynamo,clock}),
    origin,
    residentOrigin,
    resolveResident,
    rateLimit,
  });
  return { handle };
}
