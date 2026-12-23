import { describe, expect, it } from 'vitest';
import { canReviewReservation, fullDayLabel, isDemoTimeAvailable, isFullDayReservation, reservationOptions } from '@/lib/reservations';
describe('Prévia de Reservas', () => {
  it.each(reservationOptions)('permite escolher $name na prévia', ({ id }) => {
    expect(canReviewReservation(id, new Date(2026, 11, 24), isFullDayReservation(id) ? fullDayLabel : '09:00 – 12:00')).toBe(true);
  });
  it.each(['gourmet', 'festas', 'festas-infantil', 'churrasqueira-1', 'churrasqueira-2', 'churrasqueira-3', 'churrasqueira-4'] as const)('%s aceita somente o dia inteiro', id => {
    expect(isFullDayReservation(id)).toBe(true);
    expect(canReviewReservation(id, new Date(2026, 11, 24), fullDayLabel)).toBe(true);
    expect(canReviewReservation(id, new Date(2026, 11, 24), '09:00 – 12:00')).toBe(false);
    expect(canReviewReservation(id, undefined, fullDayLabel)).toBe(false);
  });
  it.each(reservationOptions.filter(item => !isFullDayReservation(item.id)))('$name mantém reserva por horário', ({ id }) => {
    expect(canReviewReservation(id, new Date(2026, 11, 24), fullDayLabel)).toBe(false);
    expect(canReviewReservation(id, new Date(2026, 11, 24), '09:00 – 12:00')).toBe(true);
  });
  it('mantém quatro churrasqueiras selecionáveis individualmente', () => {
    expect(reservationOptions.filter(item => item.id.startsWith('churrasqueira-')).map(item => item.name)).toEqual([
      'Churrasqueira 1', 'Churrasqueira 2', 'Churrasqueira 3', 'Churrasqueira 4',
    ]);
  });
  it('exige espaço, data e horário para revisar', () => {
    expect(canReviewReservation(undefined, new Date(2026, 11, 24), '09:00 – 12:00')).toBe(false);
    expect(canReviewReservation('gourmet', undefined, '09:00 – 12:00')).toBe(false);
    expect(canReviewReservation('gourmet', new Date(2026, 11, 24), '')).toBe(false);
  });
  it('não permite revisar horário indisponível no exemplo', () => {
    expect(isDemoTimeAvailable('squash', new Date(2026, 11, 23), '14:00 – 17:00')).toBe(false);
    expect(canReviewReservation('squash', new Date(2026, 11, 23), '14:00 – 17:00')).toBe(false);
  });
  it('permite revisar seleção completa disponível', () => {
    expect(canReviewReservation('mudancas', new Date(2026, 11, 24), '09:00 – 12:00')).toBe(true);
  });
});
