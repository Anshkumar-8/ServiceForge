import { fireEvent, render, screen } from '@testing-library/react';
import legacyHtml from '../../test/fixtures/legacy-how-it-works.component.html?raw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HowItWorksPage } from './HowItWorksPage';
import { BARS, CELLS, FILL_COLOR, cellFill } from './cellFill';

// Text of the legacy Angular template, frozen at git tag legacy-frozen-v1 (comments, tags and the
// one *ngFor line removed; the two numeric character references decoded).
function legacyText(): string {
  return legacyHtml
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<g \*ngFor[^\n]*<\/g>/, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#123;/g, '{')
    .replace(/&#125;/g, '}')
    .replace(/\s+/g, ' ')
    .trim();
}

function renderedText(root: HTMLElement): string {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const parts: string[] = [];
  while (walker.nextNode()) {
    parts.push(walker.currentNode.textContent ?? '');
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

describe('HowItWorksPage', () => {
  afterEach(() => {
    window.location.hash = '';
  });

  it('AC-13.3 shows the title, the nine in-page links and the nine section headings', () => {
    const { container } = render(<HowItWorksPage />);

    expect(screen.getByRole('heading', { name: 'From a click in the browser to a rule in the server' })).toBeInTheDocument();

    const links = Array.from(container.querySelectorAll('nav[aria-label="On this page"] a'));
    expect(links.map(a => a.textContent)).toEqual([
      '1 · System map', '2 · The screens', '3 · Booking a job', '4 · Reserving parts', '5 · API',
      '6 · AI layer', '7 · How it was built', '8 · Modernization', '9 · Demo script'
    ]);

    const headings = Array.from(container.querySelectorAll('section > h2')).map(h => h.textContent);
    expect(headings).toEqual([
      'Who talks to whom',
      'What the user sees',
      'Booking a job: the 45-minute rule',
      'Reserving parts: the life of a reservation',
      'Every endpoint, and who uses it',
      'The MCP dispatcher and its guardrails',
      'Ten days, one pipeline',
      'Understand the current system, then design its target',
      'A two-minute live demo that works'
    ]);
    expect(Array.from(container.querySelectorAll('section')).map(s => s.id)).toEqual([
      'map', 'screens', 'booking', 'parts', 'api', 'ai', 'built', 'modernization', 'demo'
    ]);
  });

  it('AC-13.3 shows the five screenshots from the legacy asset folder', () => {
    const { container } = render(<HowItWorksPage />);

    const sources = Array.from(container.querySelectorAll('img')).map(img => img.getAttribute('src') ?? '');
    expect(sources).toHaveLength(5);
    for (const name of ['01-home', '02-booking-error', '04-confirmed', '03-held', '05-error']) {
      expect(sources.some(src => src.includes(`assets/how-it-works/${name}.png`))).toBe(true);
    }
  });

  it('AC-13.4 a link click scrolls smoothly to the section and leaves the address unchanged', () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    window.location.hash = '#/how-it-works';
    render(<HowItWorksPage />);

    fireEvent.click(screen.getByRole('link', { name: '4 · Reserving parts' }));

    expect(window.location.hash).toBe('#/how-it-works');
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'smooth' }));
    expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('parts'));
  });

  it('AC-13.5 draws four bars of ten cells: green free cells, light-blue held cell after Reserve, dark blue otherwise', () => {
    const { container } = render(<HowItWorksPage />);

    const svg = container.querySelector('svg[aria-label="Stock bar before and after"]')!;
    const rects = Array.from(svg.querySelectorAll('rect'));
    expect(rects).toHaveLength(40);

    const fills = (bar: number) => rects.slice(bar * 10, bar * 10 + 10).map(r => r.getAttribute('fill'));
    const free = '#1f9d73';
    expect(fills(0)).toEqual(Array(10).fill(free));
    expect(fills(1)).toEqual([...Array(9).fill(free), '#8fb8e8']);
    expect(fills(2)).toEqual([...Array(9).fill(free), '#1b5fa8']);
    expect(fills(3)).toEqual(Array(10).fill(free));
  });

  it('cellFill truth table', () => {
    expect(BARS.map(b => b.avail)).toEqual([10, 9, 9, 10]);
    expect(CELLS).toHaveLength(10);
    expect(cellFill(0, 9)).toBe('free');
    expect(cellFill(1, 8)).toBe('free');
    expect(cellFill(1, 9)).toBe('held-light');
    expect(cellFill(2, 9)).toBe('held-dark');
    expect(cellFill(3, 9)).toBe('free');
    expect(FILL_COLOR).toEqual({ 'free': '#1f9d73', 'held-light': '#8fb8e8', 'held-dark': '#1b5fa8' });
  });

  it('ADR-018 / AC-13.1 the page text equals the legacy page text except the two stack names', () => {
    const { container } = render(<HowItWorksPage />);

    const expected = legacyText()
      .replace('Angular 17 UI', 'React UI')
      .replace('Java 17 · port 8080', 'Java 21 · port 8080');

    expect(renderedText(container)).toBe(expected);
  });

  it('the only differences from the legacy text are the two ADR-018 strings', () => {
    const { container } = render(<HowItWorksPage />);
    const text = renderedText(container);

    expect(text).toContain('React UI');
    expect(text).toContain('Java 21 · port 8080');
    expect(text).not.toContain('Angular');
    expect(text).not.toContain('Java 17');
  });

  it('AC-13.2 has no input, no button and makes no API call', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { container } = render(<HowItWorksPage />);

    expect(container.querySelectorAll('input, select, textarea, button')).toHaveLength(0);
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
