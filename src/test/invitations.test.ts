import { describe, expect, it } from 'vitest';
import { canPreviewInvitation, demoFavoriteContacts } from '@/lib/invitations';

describe('Convites demonstrativos', () => {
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