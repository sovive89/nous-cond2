import { createRoot } from 'react-dom/client';
import { Amplify } from 'aws-amplify';
import { FaceLivenessDetector } from '@aws-amplify/ui-react-liveness';
import { ThemeProvider } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react-liveness/styles.css';

const region = import.meta.env.VITE_AWS_REGION as string | undefined;
const identityPoolId = import.meta.env.VITE_AWS_COGNITO_IDENTITY_POOL_ID as string | undefined;
let configured = false;

function configureAmplify() {
  if (configured) return;
  if (!region || !identityPoolId) throw new Error('Face Liveness não configurado para este ambiente.');
  Amplify.configure({ Auth: { Cognito: { identityPoolId, allowGuestAccess: true } } });
  configured = true;
}

export function mountFaceLiveness(
  container: HTMLElement,
  sessionId: string,
  onAnalysisComplete: () => Promise<void>,
  onError: (message: string) => void,
): () => void {
  configureAmplify();
  const root = createRoot(container);
  root.render(
    <ThemeProvider>
      <FaceLivenessDetector
        sessionId={sessionId}
        region={region!}
        onAnalysisComplete={onAnalysisComplete}
        onError={(error) => onError(error?.message || 'Não foi possível concluir a prova de vida.')}
      />
    </ThemeProvider>,
  );
  return () => root.unmount();
}
