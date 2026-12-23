export const reservationOptions = [
  { id: 'gourmet', name: 'Espaço Gourmet', description: 'Um espaço para reunir amigos e família.', icon: 'utensils' },
  { id: 'festas', name: 'Salão de Festas', description: 'Organize seu próximo encontro.', icon: 'party' },
  { id: 'mudancas', name: 'Mudanças', description: 'Planeje a entrada ou saída da sua unidade.', icon: 'truck' },
] as const;
export type ReservationOptionId = typeof reservationOptions[number]['id'];
export const demoTimes = ['09:00 – 12:00', '14:00 – 17:00', '18:00 – 21:00'] as const;
export function isDemoTimeAvailable(option: ReservationOptionId, date: Date, time: string) {
  if (Number.isNaN(date.getTime()) || !demoTimes.some(item => item === time)) return false;
  return !(time === demoTimes[1] && (date.getDate() + (option === 'gourmet' ? 0 : 1)) % 2 === 0);
}
export function canReviewReservation(option: ReservationOptionId | undefined, date: Date | undefined, time: string) {
  return !!option && !!date && isDemoTimeAvailable(option, date, time);
}
