import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReservationsPage } from '@/components/modules/ReservationsPage';

vi.mock('@/components/layout/DemoLayout', () => ({ DemoLayout: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('@tanstack/react-router', () => ({ Link: ({ children }: { children: ReactNode }) => <span>{children}</span> }));
afterEach(cleanup);

describe('Calendário da área', () => {
  it('fica fechado até tocar no cartão e abre para a área escolhida', () => {
    render(<ReservationsPage />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Selecionar Quadra de Squash' }));
    expect(screen.getByRole('dialog', { name: 'Quadra de Squash' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Escolha a data' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Revisar solicitação' })).toBeDisabled();
  });
});