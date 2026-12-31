import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Star, UserPlus, Link2, Share2, Copy } from 'lucide-react';
import { DemoLayout } from '@/components/layout/DemoLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { accessTypes, accessValidation, demoFavoriteContacts, visitorDefaultEnd, type AccessType } from '@/lib/invitations';

export function AccessInvitationsPage() {
  const [type, setType] = useState<AccessType>('visitor');
  const [name, setName] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [company, setCompany] = useState('');
  const [maintenance, setMaintenance] = useState('');
  const [service, setService] = useState('');
  const [favorites, setFavorites] = useState(demoFavoriteContacts.slice(0, 10).map(c => c.name));
  const [showFavorites, setShowFavorites] = useState(false);
  const [preview, setPreview] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [localFixture, setLocalFixture] = useState(false);
  useEffect(() => setLocalFixture(['localhost','127.0.0.1','[::1]'].includes(window.location.hostname)), []);

  const provider = type === 'provider';
  const validation = accessValidation(type, start, end, company, name, maintenance, service);
  const saved = favorites.some(n => n.toLocaleLowerCase() === name.trim().toLocaleLowerCase());
  const matches = favorites.filter(n => n.toLocaleLowerCase().includes(name.trim().toLocaleLowerCase()));
  const demoPath = '/convite.html?demo=1';
  const demoLink = () => new URL(demoPath, window.location.origin).href;
  async function shareDemo() {
    const shareData = { title: 'Demonstração de acesso KøndouZ', text: 'Veja a simulação do fluxo de convite de visitantes. Este link é demonstrativo e não autoriza acesso físico.', url: demoLink() };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareMessage('Demonstração compartilhada.');
        return;
      }
      await navigator.clipboard.writeText(demoLink());
      setShareMessage('Link da demonstração copiado. Cole no WhatsApp, e-mail ou outro app.');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setShareMessage('Não foi possível compartilhar automaticamente. Copie o link: ' + demoLink());
    }
  }
  function changeType(value: AccessType) {
    setType(value); setPreview(false); setShowFavorites(false);
    setEnd(value === 'visitor' ? visitorDefaultEnd(start) : '');
  }
  function dateTime(label: string, value: string, update: (v: string) => void) {
    const [date = '', time = ''] = value.split('T');
    return <fieldset className="min-w-0 space-y-2"><legend className="text-xs font-semibold">{label}</legend>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.65fr)] gap-2">
        <Input aria-label={label + ' data'} type="date" value={date} onChange={e => update(e.target.value ? e.target.value + 'T' + (time || '08:00') : '')} className="min-w-0 w-full px-2 text-sm" />
        <Input aria-label={label + ' horário'} type="time" value={time} disabled={!date} onChange={e => update(date + 'T' + e.target.value)} className="min-w-0 w-full px-2 text-sm" />
      </div></fieldset>;
  }
  return <DemoLayout><main className="app-shell pb-5 pt-5">
    <Link to="/" className="inline-flex min-h-10 items-center gap-2 text-xs text-muted-foreground"><ArrowLeft className="size-4"/> Início</Link>
    <div className="mt-3 flex items-center justify-between"><h1 className="text-2xl font-extrabold">Novo acesso</h1><UserPlus className="size-7 text-primary"/></div>
    <section className="premium-card mt-4 min-w-0 space-y-4 rounded-2xl p-4" aria-label="Preparar acesso">
      <div><h2 className="text-xs font-semibold">Tipo de visita</h2><div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Tipo de acesso">{accessTypes.map(item => <Button key={item.value} variant={type === item.value ? 'default' : 'outline'} aria-pressed={type === item.value} className="h-auto min-h-11 whitespace-normal px-1 text-xs" onClick={() => changeType(item.value)}>{item.value === 'provider' ? 'Prestador' : item.label}</Button>)}</div></div>
      <div><label className="block text-xs font-semibold">Nome<Input value={name} maxLength={100} placeholder="Nome completo" className="mt-2 min-h-11" onChange={e => {setName(e.target.value);setPreview(false);setShowFavorites(true);}}/></label>
      {!provider && <><Button variant="ghost" size="sm" className="mt-1 text-xs" aria-expanded={showFavorites} onClick={() => setShowFavorites(v => !v)}><Star className="size-4"/> Favoritos ({favorites.length}/10)</Button>
      {showFavorites && <div className="space-y-1">{(matches.length ? matches : favorites).map(n => <div key={n} className="flex items-center gap-1"><Button variant="outline" className="min-w-0 flex-1 justify-start truncate" onClick={() => {setName(n);setShowFavorites(false);setPreview(false);}}>{n}</Button><Button variant="ghost" size="sm" aria-label={'Remover ' + n} onClick={() => setFavorites(v => v.filter(x => x !== n))}>Remover</Button></div>)}</div>}
      {name.trim() && !saved && favorites.length < 10 && <Button variant="ghost" size="sm" onClick={() => setFavorites(v => v.length < 10 ? [...v, name.trim()] : v)}>Adicionar aos favoritos</Button>}</>}
      </div>
      {provider && <div className="space-y-3">{([{label:'Empresa',value:company,set:setCompany},{label:'Tipo de manutenção',value:maintenance,set:setMaintenance},{label:'Tipo de serviço',value:service,set:setService}]).map(f => <label key={f.label} className="block text-xs font-semibold">{f.label}<Input className="mt-2" value={f.value} maxLength={100} onChange={e => {f.set(e.target.value);setPreview(false);}}/></label>)}</div>}
      {dateTime('Entrada', start, v => {setStart(v);if(type === 'visitor') setEnd(visitorDefaultEnd(v));setPreview(false);})}
      {!provider && dateTime('Saída', end, v => {setEnd(v);setPreview(false);})}
      <p className="text-xs text-muted-foreground">{type === 'visitor' ? 'Validade máxima: 24 horas.' : provider ? 'Entrada das 08h às 18h. Sem link.' : 'Acesso por vários dias.'}</p>
      {validation && start && <p role="alert" className="text-xs text-danger">{validation}</p>}
      <Button className="min-h-12 w-full rounded-xl" disabled={!!validation || !name.trim()} onClick={() => setPreview(true)}><Link2 className="size-4"/>{provider ? 'Preparar cadastro' : 'Preparar link de convite'}</Button>
      <p className="text-xs text-muted-foreground">Demonstração: favoritos locais; nenhum acesso físico autorizado.</p>{localFixture && <a href="/convite.html?issue=1" className="text-xs text-primary underline">Abrir emissor individual do ambiente isolado (requer fixture autenticada)</a>}
      {preview && <div role="status" className="rounded-xl border border-primary/25 p-3 text-sm"><strong>{name}</strong><p className="mt-1 text-xs">{provider ? 'Cadastro preparado. Integração com portaria pendente.' : 'Prévia local. A simulação usa dados fictícios e não compartilha os dados acima.'}</p>{!provider && <><a className="mt-3 inline-flex min-h-11 items-center text-primary underline" href={demoPath} referrerPolicy="no-referrer">Abrir fluxo demonstrativo do visitante</a><div className="mt-3 grid grid-cols-2 gap-2"><Button type="button" variant="outline" className="min-h-11" onClick={() => void shareDemo()}><Share2 className="size-4"/>Compartilhar demo</Button><Button type="button" variant="outline" className="min-h-11" onClick={() => { void navigator.clipboard.writeText(demoLink()).then(() => setShareMessage('Link da demonstração copiado.')).catch(() => setShareMessage('Copie este link: ' + demoLink())); }}><Copy className="size-4"/>Copiar link demo</Button></div>{shareMessage && <p className="mt-2 break-all text-xs text-muted-foreground" aria-live="polite">{shareMessage}</p>}<p className="mt-2 text-xs text-muted-foreground">Apenas demonstração: ainda não é um link tokenizado, não compartilha estes dados e não libera acesso à portaria.</p></>}</div>}
    </section>
  </main></DemoLayout>;
}
