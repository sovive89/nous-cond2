import { useEffect, useRef, useState } from 'react';
import { ShieldAlert, Siren } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

export const emergencyHoldDuration = 3000;

export function EmergencyButton() {
  const [progress, setProgress] = useState(0);
  const [activated, setActivated] = useState(false);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const fired = useRef(false);
  const cancel = () => {
    clearInterval(timer.current);
    timer.current = undefined;
    if (!fired.current) setProgress(0);
  };
  const start = () => {
    if (fired.current || timer.current !== undefined) return;
    const started = Date.now();
    timer.current = setInterval(() => {
      const next = Math.min(100, (Date.now() - started) / emergencyHoldDuration * 100);
      setProgress(next);
      if (next === 100) {
        fired.current = true;
        clearInterval(timer.current);
        timer.current = undefined;
        setActivated(true);
        setOpen(true);
      }
    }, 30);
  };
  useEffect(() => {
    const stop = () => { clearInterval(timer.current); timer.current = undefined; if (!fired.current) setProgress(0); };
    const hidden = () => { if (document.hidden) stop(); };
    window.addEventListener('blur', stop);
    document.addEventListener('visibilitychange', hidden);
    return () => { clearInterval(timer.current); window.removeEventListener('blur', stop); document.removeEventListener('visibilitychange', hidden); };
  }, []);
  return <>
    <button type="button" aria-label="Emergência" aria-describedby="emergency-instruction" disabled={activated}
      onPointerDown={e => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); start(); }}
      onPointerUp={cancel} onPointerCancel={cancel} onLostPointerCapture={cancel} onBlur={cancel}
      onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) start(); } }}
      onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cancel(); } }}
      onContextMenu={e => e.preventDefault()}
      className="relative inline-flex h-8 touch-none select-none items-center justify-center gap-1 overflow-hidden rounded-full border border-danger bg-danger/10 px-2 text-[9px] font-bold text-danger shadow-[0_0_12px_color-mix(in_oklab,var(--danger)_18%,transparent)] disabled:opacity-70">
      <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-danger/30" style={{ width: `${progress}%` }} />
      <Siren className="relative size-3.5" /><span className="relative hidden min-[350px]:inline">{activated ? 'Demo concluída' : 'Emergência'}</span>
      {progress > 0 && !activated && <span role="progressbar" aria-label="Carregando emergência" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(progress)} className="sr-only" />}
    </button>
    <span id="emergency-instruction" className="sr-only">Segure por três segundos. Soltar antes cancela. Demonstração: nenhum alerta real será enviado.</span>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-3xl border-danger/40"><ShieldAlert className="size-9 text-danger" /><DialogTitle>Acionamento demonstrativo concluído</DialogTitle><DialogDescription>Você manteve o botão pressionado até completar. Na versão conectada, este acionamento avisará a portaria em outra interface. Nenhum alerta foi enviado nesta demonstração.</DialogDescription><p className="text-xs text-muted-foreground">A portaria não está conectada. Não utilize este botão para pedir ajuda real.</p></DialogContent></Dialog>
  </>;
}