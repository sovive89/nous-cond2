import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { GuestRegistrationPage, getGuestPortalPath } from '@/components/guest/GuestRegistrationPage';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

it('oferece o link acessível para o portal canônico quando a navegação automática não ocorre', () => {
  window.history.replaceState(null, '', '/cadastro-visitante');
  render(<GuestRegistrationPage />);
  expect(screen.getByRole('status')).toHaveTextContent('Abrindo o portal');
  expect(screen.getByRole('link', { name: 'Abrir portal manualmente' })).toHaveAttribute('href', '/convite.html');
  expect(screen.queryByRole('button', { name: 'Explorar demonstração' })).not.toBeInTheDocument();
});

it('preserva o convite no fragmento e descarta parâmetros não previstos', () => {
  const hash = '#invite=' + 'A'.repeat(43);
  expect(getGuestPortalPath({ hostname: 'example.invalid', search: '?token=discard&unused=1', hash })).toBe('/convite.html' + hash);
});

it('encaminha a demonstração explícita sem transformar o link em convite real', () => {
  expect(getGuestPortalPath({ hostname: 'example.invalid', search: '?demo=1', hash: '' })).toBe('/convite.html?demo=1');
});

it('permite emissão de convite apenas no ambiente local', () => {
  expect(getGuestPortalPath({ hostname: 'localhost', search: '?issue=1', hash: '' })).toBe('/convite.html?issue=1');
  expect(getGuestPortalPath({ hostname: 'example.invalid', search: '?issue=1', hash: '' })).toBe('/convite.html');
});
