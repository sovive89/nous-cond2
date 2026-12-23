import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Star, UserPlus } from 'lucide-react';
import { DemoLayout } from '@/components/layout/DemoLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { canPreviewInvitation, demoFavoriteContacts, needsGuestForm } from '@/lib/invitations';

export function AccessInvitationsPage() {
  const [guests, setGuests] = useState<string[]>([]);
  const [event, setEvent] = useState('');
  const [date, setDate] = useState('');
  const [preview, setPreview] = useState(false);
  const savedContactIds = demoFavoriteContacts.map(contact => contact.id);
  const skipForm = guests.length > 0 && guests.every(id => !needsGuestForm(id, savedContactIds));
  return <DemoLayout><main className="app-shell pb-5 pt-5">
    <Link to="/" className="inline-flex min-h-10 items-center gap-2 text-xs text-muted-foreground"><ArrowLeft className="size-4" /> Início</Link>
    <div className="mt-3 flex items-center justify-between gap-3"><div><h1 className="text-2xl font-extrabold">Acessos</h1><p className="mt-1 text-sm text-muted-foreground">Visitantes, hóspedes e prestadores.</p></div><UserPlus className="size-8 shrink-0 text-primary" /></div>
    <p className="mt-4 rounded-xl border border-primary/25 bg-primary/10 p-3 text-xs text-muted-foreground">Demonstração: contatos fictícios. Convites não são enviados, não liberam entrada e não salvam dados.</p>
    <section className="premium-card mt-5 rounded-2xl p-4" aria-label="Preparar convite"><h2 className="text-sm font-bold">Convite para visita ou evento</h2>
      <label className="mt-4 block text-xs font-semibold">Nome da visita ou evento<Input value={event} onChange={e => { setEvent(e.target.value); setPreview(false); }} maxLength={100} placeholder="Ex.: Encontro no espaço gourmet" className="mt-2 min-h-11" /></label>
      <label className="mt-3 block text-xs font-semibold">Data do convite<Input type="date" value={date} onChange={e => { setDate(e.target.value); setPreview(false); }} className="mt-2 min-h-11" /></label>
    </section>
    <section className="mt-5" aria-label="Contatos favoritos"><h2 className="flex items-center gap-2 text-sm font-bold"><Star className="size-4 text-primary" />Favoritos de Acessos</h2><p className="mt-1 text-xs text-muted-foreground">Sua lista de 15 a 20 pessoas fica somente em Acessos. Quem já tem os dados cadastrados não precisa preencher o formulário novamente ao receber o link.</p><p className="mt-2 text-xs text-muted-foreground">15 contatos fictícios nesta demonstração. Não há salvamento real nesta etapa.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">{demoFavoriteContacts.map(contact => <label key={contact.id} className="premium-card flex min-h-14 cursor-pointer items-center gap-2 rounded-xl p-3"><Checkbox aria-label={`Convidar ${contact.name}`} checked={guests.includes(contact.id)} onCheckedChange={checked => { setGuests(current => checked === true ? [...current, contact.id] : current.filter(id => id !== contact.id)); setPreview(false); }} /><span className="min-w-0 text-xs font-semibold">{contact.name}</span></label>)}</div>
      <p className="mt-3 text-xs text-muted-foreground">{guests.length} contato(s) selecionado(s)</p>
      <Button className="mt-4 min-h-11 w-full rounded-xl" disabled={!canPreviewInvitation(event, date, guests)} onClick={() => setPreview(true)}>Preparar prévia do convite</Button>
    </section>
    {preview && <section className="premium-card mt-5 rounded-2xl p-4" aria-label="Prévia do convite"><h2 className="text-sm font-bold">Prévia do convite</h2><p className="mt-2 break-words text-sm">{event} · {date}</p><p className="mt-2 text-xs text-muted-foreground">Para: {demoFavoriteContacts.filter(contact => guests.includes(contact.id)).map(contact => contact.name).join(', ')}</p>{skipForm && <p className="mt-3 rounded-xl border border-primary/25 bg-primary/10 p-3 text-xs text-primary">Favoritos já cadastrados: sem novo preenchimento de formulário.</p>}<p className="mt-3 text-xs text-muted-foreground">Na futura interface do visitante, o link aproveitará os dados já cadastrados dos favoritos. Isso não autoriza a entrada automaticamente. Nenhum link foi gerado ou enviado nesta demonstração.</p></section>}
  </main></DemoLayout>;
}