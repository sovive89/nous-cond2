import { afterEach, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GuestRegistrationPage } from '@/components/guest/GuestRegistrationPage';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

it('reconhece novo convite aberto na mesma página e limpa a demonstração anterior', () => {
  window.history.replaceState(null, '', '/cadastro-visitante');
  render(<GuestRegistrationPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Explorar demonstração' }));
  fireEvent.click(screen.getByRole('button', { name: 'Simular captcha' }));
  fireEvent.click(screen.getByRole('button', { name: 'Continuar para cadastro' }));
  fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Pessoa Fictícia' } });
  act(() => {
    window.history.replaceState(null, '', '/cadastro-visitante#id=invalid&invite=invalid');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
  expect(screen.getByRole('heading', { name: 'Link de convite inválido' })).toBeVisible();
  expect(screen.queryByLabelText('Nome completo')).not.toBeInTheDocument();
  expect(window.location.hash).toBe('');
  fireEvent.click(screen.getByRole('button', { name: 'Explorar demonstração' }));
  expect(screen.getByRole('button', { name: 'Continuar para cadastro' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Simular captcha' }));
  fireEvent.click(screen.getByRole('button', { name: 'Continuar para cadastro' }));
  expect(screen.getByLabelText('Nome completo')).toHaveValue('');
});