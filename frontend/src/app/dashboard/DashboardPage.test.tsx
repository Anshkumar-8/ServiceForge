import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DashboardPage } from './DashboardPage';

vi.mock('../technician-calendar/TechnicianCalendar', () => ({
  TechnicianCalendar: () => <div data-testid="child">calendar</div>
}));
vi.mock('../parts-reservation/PartsReservation', () => ({
  PartsReservation: () => <div data-testid="child">parts</div>
}));

describe('DashboardPage', () => {
  it('AC-12.4 renders two sections in order with the exact headings and step labels', () => {
    const { container } = render(<DashboardPage />);

    const sections = container.querySelectorAll('main.app-shell > section.feature');
    expect(sections).toHaveLength(2);

    expect(sections[0].querySelector('.step')?.textContent).toBe('1');
    expect(sections[0].querySelector('.kicker')?.textContent).toBe('Feature 1 — Technician Availability Calendar');
    expect(sections[0].querySelector('.section-title')?.textContent).toBe('Who is free, and when');

    expect(sections[1].querySelector('.step')?.textContent).toBe('2');
    expect(sections[1].querySelector('.kicker')?.textContent).toBe('Feature 2 — Parts Stock Reservation');
    expect(sections[1].querySelector('.section-title')?.textContent).toBe('Hold, confirm and release parts for a job');
  });

  it('hosts TechnicianCalendar in section one and PartsReservation in section two', () => {
    render(<DashboardPage />);

    const children = screen.getAllByTestId('child');
    expect(children.map(c => c.textContent)).toEqual(['calendar', 'parts']);
    expect(children[0].closest('section')?.querySelector('.step')?.textContent).toBe('1');
    expect(children[1].closest('section')?.querySelector('.step')?.textContent).toBe('2');
  });
});
