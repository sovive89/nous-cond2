export const reservationOptions = [
  { id: 'gourmet', name: 'Espaço gourmet' },
  { id: 'festas', name: 'Salão de festa' },
  { id: 'festas-infantil', name: 'Salão de festas infantil' },
  { id: 'jogos-adulto', name: 'Salão de jogos adulto' },
  { id: 'playground', name: 'Playground' },
  { id: 'churrasqueira-1', name: 'Churrasqueira 1' },
  { id: 'churrasqueira-2', name: 'Churrasqueira 2' },
  { id: 'churrasqueira-3', name: 'Churrasqueira 3' },
  { id: 'churrasqueira-4', name: 'Churrasqueira 4' },
  { id: 'estudos', name: 'Sala de estudos' },
  { id: 'reuniao', name: 'Sala de reunião (coworking)' },
  { id: 'poliesportiva', name: 'Quadra poliesportiva' },
  { id: 'areia', name: 'Quadra de areia' },
  { id: 'spa', name: 'Spa' },
  { id: 'squash', name: 'Quadra de Squash' },
  { id: 'mudancas', name: 'Mudanças', description: 'Planeje a entrada ou saída da sua unidade.', icon: 'truck' },
] as const;
export type ReservationOptionId = typeof reservationOptions[number]['id'];
export const demoTimes = ['09:00 – 12:00', '14:00 – 17:00', '18:00 – 21:00'] as const;
export const fullDayLabel = 'Dia inteiro';
export function isFullDayReservation(option: ReservationOptionId | undefined) {
  return option === 'gourmet' || option === 'festas' || option === 'festas-infantil' || !!option?.startsWith('churrasqueira-');
}
export function isDemoTimeAvailable(option: ReservationOptionId, date: Date, time: string) {
  if (Number.isNaN(date.getTime())) return false;
  if (isFullDayReservation(option)) return time === fullDayLabel;
  if (!demoTimes.some(item => item === time)) return false;
  return !(time === demoTimes[1] && (date.getDate() + (option === 'gourmet' ? 0 : 1)) % 2 === 0);
}
export function canReviewReservation(option: ReservationOptionId | undefined, date: Date | undefined, time: string) {
  return !!option && !!date && isDemoTimeAvailable(option, date, time);
}
