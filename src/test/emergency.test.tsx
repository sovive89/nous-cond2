import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EmergencyButton, emergencyHoldDuration } from '@/components/layout/EmergencyButton';

beforeEach(() => vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); });
describe('Pressão de emergência', () => {
  it('toque breve e liberação antecipada não acionam', () => {
    render(<EmergencyButton />);
    const button = screen.getByRole('button', { name: 'Emergência' });
    fireEvent.click(button);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(button, { key: ' ' });
    act(() => vi.advanceTimersByTime(emergencyHoldDuration / 2));
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    fireEvent.keyUp(button, { key: ' ' });
    act(() => vi.advanceTimersByTime(emergencyHoldDuration));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
  it('segurar até completar aciona uma única vez e bloqueia repetição', () => {
    render(<EmergencyButton />);
    const button = screen.getByRole('button', { name: 'Emergência' });
    fireEvent.keyDown(button, { key: 'Enter' });
    act(() => vi.advanceTimersByTime(emergencyHoldDuration));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(button).toBeDisabled();
    fireEvent.keyDown(button, { key: 'Enter', repeat: true });
    act(() => vi.advanceTimersByTime(emergencyHoldDuration));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
  });
  it('perder o foco cancela o carregamento', () => {
    render(<EmergencyButton />);
    const button = screen.getByRole('button', { name: 'Emergência' });
    fireEvent.keyDown(button, { key: 'Enter' });
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.blur(button);
    act(() => vi.advanceTimersByTime(emergencyHoldDuration));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});