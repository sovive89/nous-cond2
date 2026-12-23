import { describe, expect, it } from 'vitest';
import { canPreviewInvitation, demoFavoriteContacts, needsGuestForm } from '@/lib/invitations';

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