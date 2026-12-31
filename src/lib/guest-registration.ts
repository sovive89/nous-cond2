import { z } from 'zod';

export function validGuestCpf(value: string) {
  const cpf = value.replace(/[.\-]/g, '');
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  return [9, 10].every(length => {
    let sum = 0;
    for (let index = 0; index < length; index++) sum += Number(cpf[index]) * (length + 1 - index);
    return ((sum * 10) % 11) % 10 === Number(cpf[length]);
  });
}

export function validGuestBirthDate(value: string, today = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day || year < 1900) return false;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    && date.getTime() <= new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
}

export const guestRegistrationSchema = z.object({
  fullName: z.string().trim().min(3, 'Informe seu nome completo.').max(160, 'Use até 160 caracteres.')
    .refine(value => /^\p{L}[\p{L}\p{M} .’'\-]+$/u.test(value) && value.trim().includes(' '), 'Informe nome e sobrenome.'),
  documentType: z.enum(['cpf', 'rg']),
  document: z.string().trim().min(1, 'Informe o documento.').max(20, 'Documento muito longo.'),
  email: z.string().trim().email('Informe um e-mail válido.').max(254),
  birthDate: z.string().refine(value => validGuestBirthDate(value), 'Informe uma data de nascimento válida, não futura.'),
}).superRefine((data, context) => {
  const valid = data.documentType === 'cpf' ? validGuestCpf(data.document)
    : /^[0-9A-Za-z.\- ]{4,20}$/.test(data.document) && /\d/.test(data.document);
  if (!valid) context.addIssue({ code: 'custom', path: ['document'], message: data.documentType === 'cpf' ? 'Informe um CPF válido.' : 'Confira o número do RG.' });
});

export type GuestRegistrationData = z.infer<typeof guestRegistrationSchema>;
export type GuestStage = 'security' | 'registration' | 'validation' | 'liveness' | 'complete';

// Demo transitions never represent a provider decision or physical access authorization.
export function nextGuestDemoStage(stage: GuestStage, captchaComplete: boolean, validData: boolean): GuestStage {
  if (stage === 'security' && captchaComplete) return 'registration';
  if (stage === 'registration' && captchaComplete && validData) return 'validation';
  if (stage === 'validation' && captchaComplete && validData) return 'liveness';
  if (stage === 'liveness' && captchaComplete && validData) return 'complete';
  return stage;
}

export function parseGuestInvitation(fragment: string): 'missing' | 'valid-format' | 'invalid' {
  if (!fragment || fragment === '#') return 'missing';
  const params = new URLSearchParams(fragment.replace(/^#/, ''));
  const id = params.get('id');
  const token = params.get('invite') ?? params.get('token');
  return id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    && token && /^[A-Za-z0-9_-]{43}$/.test(token) ? 'valid-format' : 'invalid';
}
