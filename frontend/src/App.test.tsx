import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('ServiceForge React shell', () => {
  it('renders the dashboard navigation', () => {
    render(<App />);
    expect(screen.getByRole('link', { name: /job board/i })).toBeTruthy();
  });
});
