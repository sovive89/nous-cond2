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

export type AccessType = 'guest' | 'visitor' | 'provider';
export const accessTypes: { value: AccessType; label: string; description: string }[] = [
  { value: 'guest', label: 'Hóspede', description: 'Entrada e saída agendadas, inclusive em vários dias.' },
  { value: 'visitor', label: 'Visitante', description: 'Até 24 horas a partir da entrada. Renove a cada dia.' },
  { value: 'provider', label: 'Prestador de serviço', description: 'Empresa, nome e entrada. Sem link de convite.' },
];

const dayInMs = 24 * 60 * 60 * 1000;
// Demonstration configuration; future administration owns changes to this range.
export const providerBusinessHours = { start: '08:00', end: '18:00' };

export function visitorDefaultEnd(start: string) {
  if (!start) return '';
  const end = new Date(new Date(start).getTime() + dayInMs);
  if (!Number.isFinite(end.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}T${pad(end.getHours())}:${pad(end.getMinutes())}`;
}

export function accessValidation(type: AccessType, start: string, end: string, company = '', name = '', maintenance = '', service = '') {
  if (!start || !Number.isFinite(new Date(start).getTime())) return 'Escolha o dia e horário de entrada.';
  if (type === 'provider') {
    const time = start.slice(11, 16);
    if (time < providerBusinessHours.start || time > providerBusinessHours.end) return `A entrada do prestador deve ser entre ${providerBusinessHours.start} e ${providerBusinessHours.end}.`;
    return company.trim() && name.trim() && maintenance.trim() && service.trim() ? '' : 'Preencha nome completo, empresa, tipo de manutenção e tipo de serviço.';
  }
  if (!end || !Number.isFinite(new Date(end).getTime())) return 'Escolha o dia e horário de saída.';
  const duration = new Date(end).getTime() - new Date(start).getTime();
  if (duration <= 0) return 'A saída deve ser depois da entrada.';
  if (type === 'visitor' && duration > dayInMs) return 'Visitantes não podem ultrapassar 24 horas. Reduza o período ou renove o acesso para outro dia.';
  return '';
}