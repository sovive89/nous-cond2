export const demoFavoriteContacts = [
  'Ana Lima', 'Bruno Costa', 'Carla Martins', 'Daniel Alves', 'Elisa Santos',
  'Felipe Rocha', 'Gabriela Souza', 'Henrique Melo', 'Isabela Dias', 'João Ribeiro',
  'Luiza Campos', 'Marcos Ferreira', 'Natalia Barros', 'Paulo Oliveira', 'Renata Silva',
].map((name, index) => ({ id: `favorito-${index + 1}`, name }));

export function canPreviewInvitation(event: string, date: string, guests: readonly string[]) {
  return !!event.trim() && !!date && guests.length > 0;
}

// Local demonstration only; the visitor interface must verify saved data in the connected release.
export function needsGuestForm(contactId: string, savedContactIds: readonly string[]) {
  return !savedContactIds.includes(contactId);
}