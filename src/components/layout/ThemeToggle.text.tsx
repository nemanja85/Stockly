import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { useThemeStore } from '../../stores/theme';
import { ThemeToggle } from './ThemeToggle';

describe('ThemeToggle', () => {
  beforeEach(() => {
    useThemeStore.setState({ theme: 'light' });
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('offers to switch to dark mode in the light theme', () => {
    render(<ThemeToggle />);

    const button = screen.getByRole('button', { name: 'Switch to dark mode' });

    expect(button).toHaveAttribute('title', 'Switch to dark mode');
  });

  it('offers to switch to light mode in the dark theme', () => {
    useThemeStore.setState({ theme: 'dark' });

    render(<ThemeToggle />);

    const button = screen.getByRole('button', { name: 'Switch to light mode' });

    expect(button).toHaveAttribute('title', 'Switch to light mode');
  });

  it('toggles to dark mode when clicked', async () => {
    const user = userEvent.setup();

    render(<ThemeToggle />);

    await user.click(screen.getByRole('button', { name: 'Switch to dark mode' }));

    expect(useThemeStore.getState().theme).toBe('dark');
    expect(document.documentElement).toHaveClass('dark');
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
  });

  it('toggles back to light mode on a second click', async () => {
    const user = userEvent.setup();

    render(<ThemeToggle />);

    await user.click(screen.getByRole('button'));
    await user.click(screen.getByRole('button'));

    expect(useThemeStore.getState().theme).toBe('light');
    expect(document.documentElement).not.toHaveClass('dark');
    expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeInTheDocument();
  });

  it('persists the selected theme', async () => {
    const user = userEvent.setup();

    render(<ThemeToggle />);

    await user.click(screen.getByRole('button'));

    const saved = JSON.parse(localStorage.getItem('stockly-theme') ?? '{}');

    expect(saved.state.theme).toBe('dark');
  });

  it('is operable with the keyboard', async () => {
    const user = userEvent.setup();

    render(<ThemeToggle />);

    await user.tab();

    expect(screen.getByRole('button')).toHaveFocus();

    await user.keyboard('{Enter}');

    expect(useThemeStore.getState().theme).toBe('dark');
  });

  it('keeps the icon decorative', () => {
    const { container } = render(<ThemeToggle />);

    const icon = container.querySelector('svg');

    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveAttribute('focusable', 'false');
  });

  it('renders a different icon for each theme', async () => {
    const user = userEvent.setup();
    const { container } = render(<ThemeToggle />);

    const lightIcon = container.querySelector('svg')?.innerHTML;

    await user.click(screen.getByRole('button'));

    const darkIcon = container.querySelector('svg')?.innerHTML;

    expect(darkIcon).not.toBe(lightIcon);
  });
});
