import { useEffect, useState } from 'react';
import { ArrowRight, Check, Fingerprint, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NousFooter } from '@/components/brand/NousFooter';
import { TecnisaLogo } from '@/components/brand/TecnisaLogo';
import { guestRegistrationSchema, nextGuestDemoStage, parseGuestInvitation, type GuestRegistrationData, type GuestStage } from '@/lib/guest-registration';

const steps = ['Segurança', 'Cadastro', 'Validação', 'Prova de vida', 'Conclusão'];
const stages: GuestStage[] = ['security', 'registration', 'validation', 'liveness', 'complete'];
const emptyData: GuestRegistrationData = { fullName: '', documentType: 'cpf', document: '', email: '', birthDate: '' };

export function GuestRegistrationPage() {
  const [invitation, setInvitation] = useState<'loading' | 'missing' | 'valid-format' | 'invalid'>('loading');
  const [demo, setDemo] = useState(false);
  const [stage, setStage] = useState<GuestStage>('security');
  const [captcha, setCaptcha] = useState(false);
  const [data, setData] = useState(emptyData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const current = stages.indexOf(stage);

  useEffect(() => {
    function receiveInvitation() {
      setInvitation(parseGuestInvitation(window.location.hash));
      setData(emptyData);
      setErrors({});
      setDemo(false);
      setCaptcha(false);
      setStage('security');
      // Never retain the invitation token in local storage, analytics or referrers.
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }
    receiveInvitation();
    window.addEventListener('hashchange', receiveInvitation);
    return () => window.removeEventListener('hashchange', receiveInvitation);
  }, []);

  function update(key: keyof GuestRegistrationData, value: string) {
    setData(previous => ({ ...previous, [key]: value }));
    setErrors({});
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = guestRegistrationSchema.safeParse(data);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map(issue => [String(issue.path[0]), issue.message])));
      return;
    }
    setData(parsed.data);
    setStage(nextGuestDemoStage(stage, captcha, true));
  }
  function advance() {
    setStage(nextGuestDemoStage(stage, captcha, guestRegistrationSchema.safeParse(data).success));
  }
  function reset() {
    setData(emptyData); setErrors({}); setCaptcha(false); setStage('security'); setDemo(false);
  }

  return <div className="min-h-screen bg-background text-foreground">
    <main className="mx-auto max-w-lg px-4 pb-6 pt-8 sm:pt-12">
      <header className="mb-8 flex items-center justify-between gap-4 border-b border-border pb-5">
        <TecnisaLogo /><span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">Portal do visitante</span>
      </header>
      <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Taguá Life Center</p>
      <h1 className="text-2xl font-bold">Cadastro de visitante</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Seu convite começa aqui. Confirme seus dados e siga as etapas de identificação.</p>
      <ol aria-label="Etapas do cadastro" className="my-7 grid grid-cols-5 gap-1">
        {steps.map((label, index) => <li key={label} aria-current={index === current ? 'step' : undefined} className="min-w-0 text-center">
          <span className={`mx-auto mb-2 flex size-8 items-center justify-center rounded-full border text-xs font-bold ${index <= current ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'}`}>{index < current ? <Check className="size-4" aria-hidden="true" /> : index + 1}</span>
          <span className={`block text-[0.625rem] sm:text-xs ${index === current ? 'font-bold text-primary' : 'text-muted-foreground'}`}>{label}</span>
        </li>)}
      </ol>
      {!demo ? <section className="premium-card rounded-2xl p-5">
        <ShieldCheck className="mb-4 size-9 text-primary" aria-hidden="true" />
        <h2 className="text-lg font-bold">{invitation === 'invalid' ? 'Link de convite inválido' : invitation === 'valid-format' ? 'Convite recebido' : 'Abra seu link de convite'}</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground" role="status">{invitation === 'loading' ? 'Preparando a página…' : invitation === 'invalid' ? 'Solicite um novo link ao morador. Nenhum cadastro foi iniciado.' : invitation === 'valid-format' ? 'O formato do link foi reconhecido, mas a validade ainda precisa ser confirmada pelo serviço de convites. O cadastro real está indisponível até configurar os serviços.' : 'O cadastro real é iniciado pelo link enviado pelo morador. Para conferir esta página, você pode explorar a demonstração abaixo.'}</p>
        <div className="mt-5 rounded-xl border border-border bg-background/50 p-3 text-xs leading-relaxed text-muted-foreground">Captcha, consulta cadastral e AWS Face Liveness aguardam configuração. Nenhuma identidade será aprovada nem entrada liberada nesta página.</div>
        {invitation !== 'loading' && <Button variant="outline" className="mt-5 min-h-11 w-full" onClick={() => setDemo(true)}>Explorar demonstração</Button>}
      </section> : <>
        <div role="note" className="mb-4 rounded-xl border border-primary/30 bg-primary/10 p-3 text-xs leading-relaxed text-primary">Demonstração · Use apenas dados fictícios. Nenhum dado é enviado, salvo ou verificado por serviços externos.</div>
        <section className="premium-card rounded-2xl p-5">
          {stage === 'security' && <>
            <LockKeyhole className="mb-4 size-8 text-primary" aria-hidden="true" /><h2 className="text-lg font-bold">Antes de começar</h2>
            <p className="mt-3 text-sm text-muted-foreground">A verificação de segurança acontece antes de preencher seus dados.</p>
            <div className="my-5 rounded-xl border border-border bg-background/50 p-4"><p className="text-sm font-semibold">Captcha</p><p className="mt-2 text-xs leading-relaxed text-muted-foreground">No cadastro real, este espaço terá o desafio de segurança. O botão abaixo simula somente a passagem de etapa.</p>
              <Button variant="outline" className="mt-4 min-h-11 w-full" disabled={captcha} onClick={() => setCaptcha(true)}>{captcha ? 'Etapa simulada' : 'Simular captcha'}</Button></div>
            <Button className="min-h-11 w-full" disabled={!captcha} onClick={() => setStage(nextGuestDemoStage(stage, captcha, false))}>Continuar para cadastro<ArrowRight aria-hidden="true" /></Button>
          </>}
          {stage === 'registration' && <>
            <UserRound className="mb-4 size-8 text-primary" aria-hidden="true" /><h2 className="text-lg font-bold">Seus dados</h2><p className="mt-2 text-sm text-muted-foreground">Preencha todos os campos para continuar.</p>
            <form onSubmit={submit} noValidate className="mt-5 space-y-4">
              <div><label className="mb-2 block text-sm" htmlFor="guest-name">Nome completo</label><Input id="guest-name" autoComplete="name" value={data.fullName} onChange={e => update('fullName', e.target.value)} maxLength={160} required aria-invalid={!!errors['fullName']} aria-describedby={errors['fullName'] ? 'error-name' : undefined} className="h-12" />{errors['fullName'] && <p id="error-name" className="mt-2 text-xs text-danger">{errors['fullName']}</p>}</div>
              <fieldset><legend className="mb-2 text-sm">RG ou CPF</legend><div className="mb-3 grid grid-cols-2 gap-2">{(['cpf', 'rg'] as const).map(type => <label key={type} className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border text-sm ${data.documentType === type ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`}><input type="radio" name="documentType" value={type} checked={data.documentType === type} onChange={() => { setData(previous => ({ ...previous, documentType: type, document: '' })); setErrors({}); }} />{type.toUpperCase()}</label>)}</div>
                <label htmlFor="guest-document" className="mb-2 block text-sm">Número do {data.documentType.toUpperCase()}</label><Input id="guest-document" inputMode={data.documentType === 'cpf' ? 'numeric' : 'text'} maxLength={20} required value={data.document} onChange={e => update('document', e.target.value)} aria-invalid={!!errors['document']} aria-describedby="document-help" className="h-12" />
                <p id="document-help" className={`mt-2 text-xs ${errors['document'] ? 'text-danger' : 'text-muted-foreground'}`}>{errors['document'] ?? (data.documentType === 'rg' ? 'A consulta por RG depende da cobertura da API escolhida; formato válido não confirma identidade.' : 'Informe os 11 dígitos, com ou sem pontuação.')}</p>
              </fieldset>
              <div><label htmlFor="guest-email" className="mb-2 block text-sm">E-mail</label><Input id="guest-email" type="email" autoComplete="email" maxLength={254} required value={data.email} onChange={e => update('email', e.target.value)} aria-invalid={!!errors['email']} aria-describedby={errors['email'] ? 'error-email' : undefined} className="h-12" />{errors['email'] && <p id="error-email" className="mt-2 text-xs text-danger">{errors['email']}</p>}</div>
              <div><label htmlFor="guest-birth" className="mb-2 block text-sm">Data de nascimento</label><Input id="guest-birth" type="date" autoComplete="bday" required value={data.birthDate} onChange={e => update('birthDate', e.target.value)} aria-invalid={!!errors['birthDate']} aria-describedby={errors['birthDate'] ? 'error-birth' : undefined} className="h-12 min-w-0" />{errors['birthDate'] && <p id="error-birth" className="mt-2 text-xs text-danger">{errors['birthDate']}</p>}</div>
              {Object.keys(errors).length > 0 && <p role="alert" className="text-xs text-danger">Confira os campos indicados antes de continuar.</p>}
              <Button type="submit" className="min-h-11 w-full">Continuar para validação<ArrowRight aria-hidden="true" /></Button>
            </form>
          </>}
          {stage === 'validation' && <>
            <ShieldCheck className="mb-4 size-8 text-primary" aria-hidden="true" /><h2 className="text-lg font-bold">Validação dos dados</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">No fluxo real, a API consulta os dados cadastrais antes de permitir a prova de vida. Divergências ou indisponibilidade não aprovam o cadastro.</p>
            <p role="status" className="mt-5 rounded-xl border border-border p-4 text-sm">Consulta cadastral não realizada. Esta etapa é apenas ilustrativa.</p>
            <Button className="mt-5 min-h-11 w-full" onClick={advance}>Simular validação e continuar</Button><Button variant="ghost" className="mt-3 w-full" onClick={() => setStage('registration')}>Revisar dados</Button>
          </>}
          {stage === 'liveness' && <>
            <Fingerprint className="mb-4 size-10 text-primary" aria-hidden="true" /><h2 className="text-lg font-bold">Prova de vida AWS</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Após a validação cadastral, a câmera orientará a prova de vida. A conclusão depende do resultado oficial consultado pelo servidor.</p>
            <div className="my-5 flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border p-7 text-center"><div className="flex size-24 items-center justify-center rounded-full border-2 border-primary/50 bg-primary/10"><UserRound className="size-12 text-primary" aria-hidden="true" /></div><p className="text-xs leading-relaxed text-muted-foreground">Câmera não ativada na demonstração.<br />Nenhuma imagem ou biometria é capturada.</p></div>
            <Button className="min-h-11 w-full" onClick={advance}>Simular conclusão do ciclo</Button>
          </>}
          {stage === 'complete' && <>
            <div className="mb-5 flex size-14 items-center justify-center rounded-full border border-primary/40 bg-primary/10"><Check className="size-7 text-primary" aria-hidden="true" /></div><h2 className="text-lg font-bold">Demonstração concluída</h2>
            <p role="status" className="mt-3 text-sm leading-relaxed text-muted-foreground">Você percorreu o cadastro, a consulta cadastral e a prova de vida de forma ilustrativa. Nenhuma verificação real foi feita e este resultado não autoriza entrada.</p>
            <Button variant="outline" className="mt-5 min-h-11 w-full" onClick={reset}>Fechar e limpar demonstração</Button>
          </>}
        </section>
      </>}
      <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />O convite é individual. Para alterações ou um novo link, fale com o morador que convidou você.</p>
      <NousFooter />
    </main>
  </div>;
}