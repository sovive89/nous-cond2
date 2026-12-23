import gourmetAsset from '@/assets/espaco-gourmet.jpg.asset.json';
import festasAsset from '@/assets/salao-festas.jpg.asset.json';
import mudancasAsset from '@/assets/mudancas.jpg.asset.json';
import infantilAsset from '@/assets/festas-infantil.jpg.asset.json';
import jogosAsset from '@/assets/jogos-adulto.jpg.asset.json';
import playgroundAsset from '@/assets/playground.jpg.asset.json';
import churrasqueiraAsset from '@/assets/churrasqueira.jpg.asset.json';
import estudosAsset from '@/assets/estudos.jpg.asset.json';
import reuniaoAsset from '@/assets/reuniao.jpg.asset.json';
import poliesportivaAsset from '@/assets/poliesportiva.jpg.asset.json';
import areiaAsset from '@/assets/areia.jpg.asset.json';
import spaAsset from '@/assets/spa.jpg.asset.json';
import squashAsset from '@/assets/squash.jpg.asset.json';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ptBR } from 'date-fns/locale';
import { format } from 'date-fns';
import { ArrowLeft, CalendarDays, Check, ChevronRight, Info } from 'lucide-react';
import { DemoLayout } from '@/components/layout/DemoLayout';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { canReviewReservation, demoTimes, fullDayLabel, isDemoTimeAvailable, isFullDayReservation, reservationOptions, type ReservationOptionId } from '@/lib/reservations';

export function ReservationsPage() {
  const [option, setOption] = useState<ReservationOptionId>();
  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState('');
  const [note, setNote] = useState('');
  const [step, setStep] = useState<'select' | 'review' | 'done'>('select');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const photos: Record<ReservationOptionId, string> = {
    gourmet: gourmetAsset.url, festas: festasAsset.url, mudancas: mudancasAsset.url,
    'festas-infantil': infantilAsset.url, 'jogos-adulto': jogosAsset.url, playground: playgroundAsset.url,
    'churrasqueira-1': churrasqueiraAsset.url, 'churrasqueira-2': churrasqueiraAsset.url,
    'churrasqueira-3': churrasqueiraAsset.url, 'churrasqueira-4': churrasqueiraAsset.url,
    estudos: estudosAsset.url, reuniao: reuniaoAsset.url, poliesportiva: poliesportivaAsset.url,
    areia: areiaAsset.url, spa: spaAsset.url, squash: squashAsset.url,
  };
  const selected = reservationOptions.find(item => item.id === option);
  const fullDay = isFullDayReservation(option);
  const reservationTime = fullDay && date ? fullDayLabel : time;
  const dateLabel = date ? format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR }) : '';
  return <DemoLayout><main className="app-shell pb-4 pt-5">
    <Link to="/" className="inline-flex min-h-10 items-center gap-2 text-xs text-muted-foreground"><ArrowLeft className="size-4" /> Início</Link>
    <div className="mt-3 flex items-center justify-between gap-3"><div><h1 className="text-2xl font-extrabold">Reservas</h1><p className="mt-1 text-sm text-muted-foreground">Áreas comuns e mudanças.</p></div><CalendarDays className="size-9 text-primary" /></div>
    <p className="mt-4 flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/10 p-3 text-xs text-muted-foreground"><Info className="size-4 shrink-0 text-primary" /> Demonstração: disponibilidade fictícia. Nenhuma reserva será criada ou enviada.</p>
    <div className="mt-5 flex gap-2 text-[10px] font-semibold text-muted-foreground"><span className="text-primary">1. Escolher</span><ChevronRight className="size-3" /><span className={step !== 'select' ? 'text-primary' : ''}>2. Revisar</span><ChevronRight className="size-3" /><span className={step === 'done' ? 'text-primary' : ''}>3. Prévia</span></div>
    {step === 'select' ? <div className="mt-5">
      <section aria-label="Espaços e mudanças"><h2 className="mb-3 text-sm font-bold">O que deseja reservar?</h2><div className="grid grid-cols-2 gap-3">{reservationOptions.map(item => {
        return <button key={item.id} type="button" aria-pressed={option === item.id} aria-label={`Selecionar ${item.name}`} onClick={() => { setOption(item.id); setDate(undefined); setTime(''); setNote(''); setCalendarOpen(true); }} className={`premium-card group relative w-full overflow-hidden rounded-2xl border text-left transition-colors ${option === item.id ? 'border-primary ring-1 ring-primary bg-primary/10' : 'border-border'}`}>
          <div className="relative aspect-[4/3] overflow-hidden"><img src={photos[item.id]} alt={`Foto demonstrativa: ${item.name}`} width={1472} height={1104} loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" /><span className="absolute bottom-2 left-2 rounded-full bg-background/70 px-2 py-0.5 text-[7px] uppercase tracking-wider text-foreground">Foto ilustrativa</span>{option === item.id && <span className="absolute right-2 top-2 rounded-full bg-primary p-1 text-primary-foreground"><Check className="size-4" /></span>}</div>
          <span className="flex min-h-14 items-center justify-between gap-1 p-3"><span className="text-xs font-bold sm:text-sm">{item.name}</span><ChevronRight className="size-4 shrink-0 text-primary" /></span>
        </button>;
      })}</div><p className="mt-4 text-xs text-muted-foreground">Taguá Life Center · Torre A · Unidade 1204<br />Dados da unidade demonstrativos.</p></section>
      <Dialog open={calendarOpen} onOpenChange={setCalendarOpen}><DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl p-4"><DialogTitle className="pr-6">{selected?.name}</DialogTitle><DialogDescription>Calendário e horários ilustrativos. Nenhuma reserva será criada.</DialogDescription><section aria-label="Data e horário"><h2 className="text-sm font-bold">Escolha a data</h2><div className="pointer-events-auto flex justify-center"><Calendar mode="single" locale={ptBR} defaultMonth={new Date(2026, 11, 1)} selected={date} onSelect={value => { setDate(value); setTime(''); }} className="pointer-events-auto bg-transparent" /></div>
        {fullDay ? <div className="rounded-xl border border-primary/30 bg-primary/10 p-3"><h3 className="text-sm font-bold text-primary">Dia inteiro</h3><p className="mt-1 text-xs text-muted-foreground">Esta área é reservada pelo dia inteiro, sem escolha de horário.</p><p className="mt-2 text-xs">{date ? 'Data selecionada · disponibilidade demonstrativa' : 'Selecione a data no calendário.'}</p></div> : <><h3 className="mb-2 text-sm font-bold">Horários</h3>{!option || !date ? <p className="text-xs text-muted-foreground">Selecione uma opção e uma data para ver os horários.</p> : <div className="grid gap-2">{demoTimes.map(slot => { const available = isDemoTimeAvailable(option, date, slot); return <button type="button" key={slot} disabled={!available} aria-pressed={time === slot} aria-label={`Horário ${slot}`} onClick={() => setTime(slot)} className={`flex min-h-11 justify-between rounded-xl border px-3 py-3 text-xs disabled:opacity-40 ${time === slot ? 'border-primary bg-primary/10 text-primary' : 'border-border text-foreground'}`}><span>{slot}</span><span>{available ? 'Disponível · demo' : 'Indisponível · demo'}</span></button>; })}</div>}</>}
        {option === 'mudancas' && <label className="mt-4 block text-xs font-semibold">Observação opcional<Textarea value={note} onChange={e => setNote(e.target.value)} maxLength={500} placeholder="Use apenas informações fictícias" className="mt-2" /></label>}
        <Button className="mt-5 min-h-11 w-full rounded-xl" disabled={!canReviewReservation(option, date, reservationTime)} onClick={() => { setCalendarOpen(false); setStep('review'); }}>Revisar solicitação <ChevronRight className="size-4" /></Button>
      </section></DialogContent></Dialog>
    </div> : <section className="premium-card mt-5 rounded-2xl p-5" aria-label="Resumo da solicitação">
      {step === 'done' && <div className="mb-4 rounded-xl bg-primary/10 p-4"><Check className="mb-2 size-7 text-primary" /><h2 className="text-lg font-bold">Prévia concluída</h2><p className="mt-2 text-xs text-muted-foreground">Nenhuma reserva foi criada, nenhum horário foi bloqueado e nenhuma equipe foi notificada.</p></div>}
      {step === 'review' && <h2 className="mb-4 text-lg font-bold">Revise sua solicitação</h2>}
      <dl className="space-y-4 text-sm">{[['Opção', selected?.name], ['Data', dateLabel], [fullDay ? 'Período' : 'Horário', reservationTime], ['Unidade', 'Torre A · 1204'], ['Condomínio', 'Taguá Life Center']].map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-b border-border pb-3"><dt className="text-muted-foreground">{label}</dt><dd className="text-right font-semibold">{value}</dd></div>)}</dl>
      {note && <p className="mt-4 break-words text-xs text-muted-foreground">Observação: {note}</p>}
      <p className="mt-4 text-xs text-muted-foreground">Prévia local. Os dados não são enviados nem salvos e serão descartados ao recarregar.</p>
      {step === 'done' && <Link to="/acessos" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 text-sm font-bold text-primary">Preparar convite em Acessos <ChevronRight className="size-4" /></Link>}
      <div className="mt-5 flex flex-wrap gap-3"><Button variant="outline" className="min-h-11 rounded-xl" onClick={() => { setStep('select'); setCalendarOpen(true); }}>Voltar e editar</Button>{step === 'review' && <Button className="min-h-11 rounded-xl" onClick={() => setStep('done')}>Concluir prévia</Button>}</div>
    </section>}
  </main></DemoLayout>;
}
