import { render, screen, waitFor } from '@testing-library/react';
import { HashRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from './AppShell';
import { ApiClient } from './services/ApiClient';

// T-32: the screens wired together exactly as in the app (real children, only ApiClient mocked).
function renderApp(hash: string) {
  window.location.hash = hash;
  vi.spyOn(ApiClient, 'getTechnicians').mockResolvedValue([{ id: 1, name: 'Jordan Reyes', region: 'North' }]);
  vi.spyOn(ApiClient, 'getJobsForTechnician').mockResolvedValue([]);
  vi.spyOn(ApiClient, 'getParts').mockResolvedValue([{ sku: 'CAP-40UF', name: 'Capacitor 40uF', quantityOnHand: 10, available: 10 }]);
  vi.spyOn(ApiClient, 'getReservations').mockResolvedValue([]);
  vi.spyOn(ApiClient, 'getJobs').mockResolvedValue([]);
  return render(
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}

describe('the five screens in the app', () => {
  it('the dashboard route hosts the technician calendar in section 1 and parts reservation in section 2', async () => {
    const { container } = renderApp('#/');

    await screen.findByText('Jordan Reyes (North)');
    await screen.findByText('Capacitor 40uF');
    const sections = container.querySelectorAll('main.app-shell > section.feature');
    expect(sections).toHaveLength(2);
    expect(sections[0].textContent).toContain('Jordan Reyes (North)');
    expect(sections[0].textContent).not.toContain('Parts stock');
    expect(sections[1].querySelector('h2')?.textContent).toBe('Parts stock');
  });

  it('the job board route shows the Job Board and leaves the dashboard sections out', async () => {
    const { container } = renderApp('#/job-board');

    expect(await screen.findByText('No jobs match the selected filters.')).toBeInTheDocument();
    expect(container.querySelector('section.feature')).toBeNull();
  });

  it('the how-it-works route shows the guide and makes no API call', async () => {
    const { container } = renderApp('#/how-it-works');

    expect(await screen.findByText('From a click in the browser to a rule in the server')).toBeInTheDocument();
    expect(container.querySelectorAll('.hw-nav a')).toHaveLength(9);
    await waitFor(() => expect(container.querySelectorAll('.hcard img')).toHaveLength(5));
    expect(ApiClient.getTechnicians).not.toHaveBeenCalled();
    expect(ApiClient.getParts).not.toHaveBeenCalled();
    expect(ApiClient.getJobs).not.toHaveBeenCalled();
  });

  it('an unknown path ends on the dashboard', async () => {
    renderApp('#/nope/at/all');

    expect(await screen.findByText('Who is free, and when')).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
  });
});

describe('SEC-6 no source renders raw HTML', () => {
  it('no source file under src/app uses dangerouslySetInnerHTML', () => {
    const sources = import.meta.glob(['./**/*.ts', './**/*.tsx', '!./**/*.test.ts', '!./**/*.test.tsx'], {
      query: '?raw',
      import: 'default',
      eager: true
    }) as Record<string, string>;

    const banned = 'dangerously' + 'SetInnerHTML'; // built in two parts so the lint rule does not flag this test
    expect(Object.keys(sources).length).toBeGreaterThan(10);
    for (const [file, text] of Object.entries(sources)) {
      expect(text.includes(banned), file).toBe(false);
    }
  });
});
