import { describe, expect, it } from 'vitest';
import { accessValidation, canPreviewInvitation, demoFavoriteContacts, needsGuestForm, visitorDefaultEnd } from '@/lib/invitations';

describe('Convites demonstrativos', () => {
  it.each(demoFavoriteContacts)('dispensa repetir formulário para $name já salvo', contact => {
    expect(needsGuestForm(contact.id, demoFavoriteContacts.map(item => item.id))).toBe(false);
  });
  it('não dispensa formulário para uma pessoa sem cadastro salvo', () => {
    expect(needsGuestForm('pessoa-nova', demoFavoriteContacts.map(item => item.id))).toBe(true);
    expect(needsGuestForm('favorito-1', [])).toBe(true);
  });
  it('apresenta 15 favoritos já cadastrados como exemplos', () => {
    expect(demoFavoriteContacts).toHaveLength(15);
    expect(new Set(demoFavoriteContacts.map(contact => contact.id)).size).toBe(15);
  });
  it('exige evento, data e destinatário para preparar a prévia', () => {
    expect(canPreviewInvitation('', '2026-12-24', ['favorito-1'])).toBe(false);
    expect(canPreviewInvitation('Evento', '', ['favorito-1'])).toBe(false);
    expect(canPreviewInvitation('Evento', '2026-12-24', [])).toBe(false);
    expect(canPreviewInvitation('Evento', '2026-12-24', ['favorito-1'])).toBe(true);
  });
});

describe('Períodos dos tipos de acesso', () => {
  const start = '2026-12-24T10:30';
  it('define a saída do visitante 24 horas após a entrada', () => {
    expect(visitorDefaultEnd(start)).toBe('2026-12-25T10:30');
    expect(visitorDefaultEnd('2026-12-31T23:00')).toBe('2027-01-01T23:00');
    expect(visitorDefaultEnd('')).toBe('');
  });
  it('aceita visitante por 24 horas ou menos, mas bloqueia duração maior', () => {
    expect(accessValidation('visitor', start, '2026-12-25T10:30')).toBe('');
    expect(accessValidation('visitor', start, '2026-12-24T11:00')).toBe('');
    expect(accessValidation('visitor', start, '2026-12-25T10:31')).not.toBe('');
  });
  it('exige saída posterior à entrada para visitante e hóspede', () => {
    for (const type of ['visitor', 'guest'] as const) {
      expect(accessValidation(type, '', '')).not.toBe('');
      expect(accessValidation(type, start, '')).not.toBe('');
      expect(accessValidation(type, start, start)).not.toBe('');
      expect(accessValidation(type, start, '2026-12-23T10:30')).not.toBe('');
    }
  });
  it('permite hóspede durante vários dias', () => {
    expect(accessValidation('guest', start, '2026-12-29T18:00')).toBe('');
  });
  it('exige empresa, nome e entrada do prestador, sem exigir saída', () => {
    expect(accessValidation('provider', start, '', 'Manutenção', 'José Silva', 'Preventiva', 'Elétrica')).toBe('');
    expect(accessValidation('provider', '', '', 'Manutenção', 'José')).not.toBe('');
    expect(accessValidation('provider', start, '', ' ', 'José')).not.toBe('');
    expect(accessValidation('provider', start, '', 'Manutenção', ' ')).not.toBe('');
  });
  it('exige os tipos de manutenção e serviço do prestador', () => {
    expect(accessValidation('provider', start, '', 'Empresa', 'José Silva', '', 'Elétrica')).not.toBe('');
    expect(accessValidation('provider', start, '', 'Empresa', 'José Silva', 'Preventiva', ' ')).not.toBe('');
  });
  it.each(['08:00', '10:30', '18:00'])('aceita entrada do prestador às %s no horário comercial', time => {
    expect(accessValidation('provider', `2026-12-24T${time}`, '', 'Empresa', 'José Silva', 'Preventiva', 'Elétrica')).toBe('');
  });
  it.each(['07:59', '18:01', '23:00'])('bloqueia entrada do prestador às %s fora do horário comercial', time => {
    expect(accessValidation('provider', `2026-12-24T${time}`, '', 'Empresa', 'José Silva', 'Preventiva', 'Elétrica')).toContain('entre 08:00 e 18:00');
  });
});