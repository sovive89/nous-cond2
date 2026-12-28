import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Star, UserPlus } from 'lucide-react';
import { DemoLayout } from '@/components/layout/DemoLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { accessTypes, accessValidation, demoFavoriteContacts, needsGuestForm, providerBusinessHours, visitorDefaultEnd, type AccessType } from '@/lib/invitations';

export function AccessInvitationsPage() {
  const [type, setType] = useState<AccessType>('visitor');
  const [guests, setGuests] = useState<string[]>([]);
  const [event, setEvent] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [company, setCompany] = useState('');
  const [name, setName] = useState('');
  const [maintenance, setMaintenance] = useState('');
  const [service, setService] = useState('');
  const [preview, setPreview] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const isProvider = type === 'provider';
  const validation = accessValidation(type, start, end, company, name, maintenance, service);
  const invitationValidation = !isProvider && (!firstName.trim() ? 'Informe o primeiro nome do convidado.' : !/^[\p{L}][\p{L}\p{M}’'\-]*$/u.test(firstName.trim()) ? 'Informe apenas o primeiro nome.' : email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 'Informe um e-mail válido.' : !confirmed ? 'Confirme a autorização da visita.' : '');
  const selectedType = accessTypes.find(item => item.value === type);
  const savedContactIds = demoFavoriteContacts.map(contact => contact.id);
  const skipForm = guests.length > 0 && guests.every(id => !needsGuestForm(id, savedContactIds));
  const formatDate = (value: string) => value.replace('T', ' às ').replace(/^(\d{4})-(\d{2})-(\d{2})/, '$3/$2/$1');

  function changeType(value: AccessType) {
    setType(value);
    setPreview(false);
    if (value === 'visitor') setEnd(visitorDefaultEnd(start));
    else setEnd('');
  }

  return <DemoLayout><main className="app-shell pb-5 pt-5">
    <Link to="/" className="inline-flex min-h-10 items-center gap-2 text-xs text-muted-foreground"><ArrowLeft className="size-4" /> Início</Link>
    <div className="mt-3 flex items-center justify-between gap-3"><div><h1 className="text-2xl font-extrabold">Acessos</h1><p className="mt-1 text-sm text-muted-foreground">Visitantes, hóspedes e prestadores.</p></div><UserPlus className="size-8 shrink-0 text-primary" /></div>
    <p className="mt-4 rounded-xl border border-primary/25 bg-primary/10 p-3 text-xs text-muted-foreground">Demonstração do morador: contatos fictícios. Nenhum link é enviado, acesso liberado ou dado salvo.</p>
    <section className="premium-card mt-5 rounded-2xl p-4" aria-label="Preparar acesso">
      <h2 className="text-sm font-bold">Tipo de acesso</h2>
      <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Tipo de acesso">{accessTypes.map(item => <Button key={item.value} variant={type === item.value ? 'default' : 'outline'} aria-pressed={type === item.value} className="h-auto min-h-12 whitespace-normal rounded-xl px-2 text-xs" onClick={() => changeType(item.value)}>{item.label}</Button>)}</div>
      <p className="mt-3 text-xs text-muted-foreground">{selectedType?.description}</p>
      {!isProvider && <label className="mt-4 block text-xs font-semibold">Descrição do acesso (opcional)<Input value={event} onChange={e => { setEvent(e.target.value); setPreview(false); }} maxLength={100} placeholder="Ex.: Visita de família" className="mt-2 min-h-11" /></label>}
      {isProvider && <div className="mt-4 space-y-3">
        <label className="block text-xs font-semibold">Empresa<Input value={company} onChange={e => { setCompany(e.target.value); setPreview(false); }} maxLength={100} className="mt-2 min-h-11" /></label>
        <label className="block text-xs font-semibold">Nome completo do prestador<Input value={name} onChange={e => { setName(e.target.value); setPreview(false); }} maxLength={100} className="mt-2 min-h-11" /></label>
        <label className="block text-xs font-semibold">Tipo de manutenção<Input value={maintenance} onChange={e => { setMaintenance(e.target.value); setPreview(false); }} placeholder="Ex.: Preventiva" maxLength={100} className="mt-2 min-h-11" /></label>
        <label className="block text-xs font-semibold">Tipo de serviço<Input value={service} onChange={e => { setService(e.target.value); setPreview(false); }} placeholder="Ex.: Manutenção de ar-condicionado" maxLength={100} className="mt-2 min-h-11" /></label>
      </div>}
      <label className="mt-4 block min-w-0 text-xs font-semibold">Dia e horário de entrada<Input type="datetime-local" value={start} onChange={e => { setStart(e.target.value); if (type === 'visitor') setEnd(visitorDefaultEnd(e.target.value)); setPreview(false); }} className="mt-2 min-h-11 w-full min-w-0" /></label>
      {!isProvider && <label className="mt-3 block min-w-0 text-xs font-semibold">Dia e horário de saída<Input type="datetime-local" value={end} min={start || undefined} max={type === 'visitor' ? visitorDefaultEnd(start) || undefined : undefined} onChange={e => { setEnd(e.target.value); setPreview(false); }} className="mt-2 min-h-11 w-full min-w-0" /></label>}
      {type === 'visitor' && <p className="mt-3 text-xs text-muted-foreground">A saída começa 24 horas após a entrada. Você pode reduzir, mas não ampliar esse período. Para outro dia, é necessário renovar o acesso.</p>}
      {isProvider && <p className="mt-3 text-xs text-muted-foreground">Entrada no horário comercial: {providerBusinessHours.start} às {providerBusinessHours.end}. Essa faixa será editável pela administração em outra interface. Sem horário de saída previsto. O prestador não recebe link.</p>}
      {validation && (start || end || company || name || maintenance || service) && <p role="alert" className="mt-3 text-xs text-danger">{validation}</p>}
    </section>
    {!isProvider && <section className="premium-card mt-5 rounded-2xl p-4 space-y-3" aria-label="Dados do convite"><h2 className="text-sm font-bold">Dados do convite</h2><label className="block text-xs font-semibold">Primeiro nome do convidado (obrigatório)<Input value={firstName} onChange={e => { setFirstName(e.target.value); setPreview(false); }} maxLength={80} placeholder="Ex.: João" className="mt-2 min-h-11" /></label><label className="block text-xs font-semibold">E-mail para envio (opcional)<Input type="email" value={email} onChange={e => { setEmail(e.target.value); setPreview(false); }} maxLength={254} placeholder="nome@email.com" className="mt-2 min-h-11" /></label><label className="flex items-center gap-2 text-xs font-semibold"><Checkbox checked={confirmed} onCheckedChange={v => { setConfirmed(v === true); setPreview(false); }} />Confirmo que autorizo esta visita.</label><p className="text-xs text-muted-foreground">O primeiro nome será conferido com a validação cadastral. O link poderá ser copiado, compartilhado pelo WhatsApp ou enviado por e-mail após a integração.</p></section>}
    {!isProvider && <section className="mt-5" aria-label="Contatos favoritos"><h2 className="flex items-center gap-2 text-sm font-bold"><Star className="size-4 text-primary" />Favoritos de Acessos</h2><p className="mt-1 text-xs text-muted-foreground">Sua lista de 15 a 20 pessoas fica somente em Acessos. Quem já tem os dados cadastrados não precisa preencher o formulário novamente ao receber o link.</p><p className="mt-2 text-xs text-muted-foreground">15 contatos fictícios nesta demonstração. Seleção opcional: sem favorito, o preenchimento pelo link ficará na futura interface do convidado.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">{demoFavoriteContacts.map(contact => <label key={contact.id} className="premium-card flex min-h-14 cursor-pointer items-center gap-2 rounded-xl p-3"><Checkbox aria-label={`Convidar ${contact.name}`} checked={guests.includes(contact.id)} onCheckedChange={checked => { setGuests(current => checked === true ? [...current, contact.id] : current.filter(id => id !== contact.id)); setPreview(false); }} /><span className="min-w-0 text-xs font-semibold">{contact.name}</span></label>)}</div>
      <p className="mt-3 text-xs text-muted-foreground">{guests.length} contato(s) selecionado(s)</p>
    </section>}
    <p className="mt-5 rounded-xl border border-border p-3 text-xs text-muted-foreground">Fluxo previsto: CAPTCHA, validação cadastral, conferência do primeiro nome e Face Liveness. Reconhecimento facial ou QR Code na entrada. Integrações ainda indisponíveis.</p>
    <Button className="mt-4 min-h-11 w-full rounded-xl" disabled={!!validation || !!invitationValidation} onClick={() => setPreview(true)}>Preparar prévia do acesso</Button>
    {preview && <section className="premium-card mt-5 rounded-2xl p-4" aria-label="Prévia do acesso"><h2 className="text-sm font-bold">Prévia do acesso</h2><p className="mt-2 text-sm font-semibold">{selectedType?.label}</p>{!isProvider && event && <p className="mt-2 break-words text-sm">{event}</p>}<p className="mt-2 text-xs">Entrada: {formatDate(start)}</p>{!isProvider && <p className="mt-2 text-xs">Saída: {formatDate(end)}</p>}
      {isProvider ? <><p className="mt-2 break-words text-xs">Empresa: {company} · Nome completo: {name}</p><p className="mt-2 break-words text-xs">Tipo de manutenção: {maintenance}</p><p className="mt-2 break-words text-xs">Tipo de serviço: {service}</p><p className="mt-3 text-xs text-primary">Sem link para o prestador e sem saída prevista.</p></> : <><p className="mt-2 text-xs text-muted-foreground">Para: {guests.length ? demoFavoriteContacts.filter(contact => guests.includes(contact.id)).map(contact => contact.name).join(', ') : 'Convidado a preencher os dados na interface futura'}</p>{skipForm && <p className="mt-3 rounded-xl border border-primary/25 bg-primary/10 p-3 text-xs text-primary">Favoritos já cadastrados: sem novo preenchimento de formulário.</p>}<p className="mt-3 text-xs text-muted-foreground">Nenhum link foi gerado ou enviado. A interface do convidado fica para uma etapa futura.</p></>}
      {!isProvider && <p className="mt-3 text-xs">Convidado: {firstName.trim()} · Envio por e-mail: {email.trim() ? 'solicitado (indisponível na demonstração)' : 'não solicitado'}</p>}
      {type === 'visitor' && <p className="mt-3 text-xs text-muted-foreground">Validade de até 24 horas. A continuidade exige renovação diária, não automática.</p>}<p className="mt-3 text-xs text-muted-foreground">Esta prévia não autoriza entrada e é descartada ao recarregar.</p>
    </section>}
  </main></DemoLayout>;
}
