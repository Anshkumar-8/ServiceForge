import { fireEvent, render, screen } from '@testing-library/react';
import { HashRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './AppShell';

vi.mock('./dashboard/DashboardPage', () => ({ DashboardPage: () => <p>dashboard route</p> }));
vi.mock('./job-board/JobBoardPage', () => ({ JobBoardPage: () => <p>job board route</p> }));
vi.mock('./how-it-works/HowItWorksPage', () => ({ HowItWorksPage: () => <p>how it works route</p> }));

function renderAt(hash: string) {
  window.location.hash = hash;
  return render(
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}

describe('AppShell', () => {
  beforeEach(() => {
    window.location.hash = '';
  });

  it('AC-12.3 shows the logo, the title, the tagline, three links and three badges', () => {
    const { container } = renderAt('#/');

    expect(screen.getByRole('img', { name: 'ServiceForge logo' })).toBeInTheDocument();
    expect(container.querySelector('.brand-text h1')?.textContent).toBe('ServiceForge');
    expect(container.querySelector('.brand-text p')?.textContent).toBe(
      'Field service management: schedule technicians, reserve parts'
    );

    const links = Array.from(container.querySelectorAll('nav[aria-label="Main"] a'));
    expect(links.map(a => a.textContent)).toEqual(['Dashboard', 'Job Board', 'How it works']);
    expect(links.map(a => a.getAttribute('href'))).toEqual(['#/', '#/job-board', '#/how-it-works']);

    // ADR-018 / T-06: only the two stack names differ from the legacy badges.
    const badges = Array.from(container.querySelectorAll('.stack[aria-label="Technology"] span'));
    expect(badges.map(b => b.textContent)).toEqual(['Java 21 · Spring Boot 3', 'React', 'MCP dispatcher']);
  });

  it('AC-12.5 each of the three routes renders its page and highlights its link', () => {
    for (const [hash, text, label] of [
      ['#/', 'dashboard route', 'Dashboard'],
      ['#/job-board', 'job board route', 'Job Board'],
      ['#/how-it-works', 'how it works route', 'How it works']
    ] as const) {
      const { unmount, container } = renderAt(hash);
      expect(screen.getByText(text)).toBeInTheDocument();
      const active = Array.from(container.querySelectorAll('nav a.active')).map(a => a.textContent);
      expect(active).toEqual([label]);
      unmount();
    }
  });

  it('AC-12.7 an unknown path redirects to the dashboard with no error shown', () => {
    renderAt('#/no-such-page');

    expect(screen.getByText('dashboard route')).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('clicking a link navigates with a hash route', () => {
    renderAt('#/');
    fireEvent.click(screen.getByRole('link', { name: 'Job Board' }));

    expect(window.location.hash).toBe('#/job-board');
    expect(screen.getByText('job board route')).toBeInTheDocument();
  });
});
