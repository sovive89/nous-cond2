import { describe, expect, it } from 'vitest';
import { guestRegistrationSchema, nextGuestDemoStage, parseGuestInvitation, validGuestBirthDate } from '@/lib/guest-registration';
const data = { fullName: 'João da Silva', documentType: 'cpf' as const, document: '529.982.247-25', email: 'visitante@example.test', birthDate: '1990-05-12' };
describe('Cadastro do visitante', () => {
  it('exige nome completo, documento, e-mail e nascimento', () => {
    expect(guestRegistrationSchema.safeParse(data).success).toBe(true);
    for (const key of ['fullName', 'document', 'email', 'birthDate']) expect(guestRegistrationSchema.safeParse({ ...data, [key]: '' }).success).toBe(false);
    expect(guestRegistrationSchema.safeParse({ ...data, fullName: 'João' }).success).toBe(false);
  });
  it('rejeita CPF inválido e permite formato de RG sem afirmar consulta de identidade', () => {
    expect(guestRegistrationSchema.safeParse({ ...data, document: '11111111111' }).success).toBe(false);
    expect(guestRegistrationSchema.safeParse({ ...data, documentType: 'rg', document: '12.345.678-X' }).success).toBe(true);
    expect(guestRegistrationSchema.safeParse({ ...data, documentType: 'rg', document: '<script>' }).success).toBe(false);
  });
  it('rejeita nascimento futuro e datas inexistentes', () => {
    expect(validGuestBirthDate('2099-01-01', new Date(2026, 11, 31))).toBe(false);
    expect(validGuestBirthDate('2000-02-30')).toBe(false);
    expect(validGuestBirthDate('2000-02-29')).toBe(true);
  });
  it('exige captcha antes dos dados e validação antes da prova de vida', () => {
    expect(nextGuestDemoStage('security', false, true)).toBe('security');
    expect(nextGuestDemoStage('security', true, false)).toBe('registration');
    expect(nextGuestDemoStage('registration', true, false)).toBe('registration');
    expect(nextGuestDemoStage('registration', true, true)).toBe('validation');
    expect(nextGuestDemoStage('validation', false, true)).toBe('validation');
    expect(nextGuestDemoStage('validation', true, true)).toBe('liveness');
    expect(nextGuestDemoStage('liveness', true, true)).toBe('complete');
  });
  it('classifica formato sem declarar um token autorizado', () => {
    expect(parseGuestInvitation('')).toBe('missing');
    expect(parseGuestInvitation('#id=invalid&invite=invalid')).toBe('invalid');
    expect(parseGuestInvitation(`#id=12345678-1234-1234-1234-123456789abc&invite=${'a'.repeat(43)}`)).toBe('valid-format');
  });
});
