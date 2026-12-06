import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Spinner } from './Spinner';

describe('Spinner', () => {
  describe('accessibility', () => {
    it('exposes a status role with the default label', () => {
      render(<Spinner />);

      expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    });

    it('uses a custom label', () => {
      render(<Spinner label="Loading product…" />);

      expect(screen.getByRole('status')).toHaveTextContent('Loading product…');
    });

    it('hides the label visually but keeps it for screen readers', () => {
      render(<Spinner label="Saving" />);

      expect(screen.getByText('Saving')).toHaveClass('sr-only');
    });

    it('hides the icon from assistive technology', () => {
      const { container } = render(<Spinner />);

      expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('decorative mode', () => {
    it('renders only the icon without a status role', () => {
      const { container } = render(<Spinner decorative />);

      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
      expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    it('does not announce a label even when one is provided', () => {
      render(<Spinner decorative label="Saving" />);

      expect(screen.queryByText('Saving')).not.toBeInTheDocument();
    });
  });

  describe('size', () => {
    it.each([
      ['sm', 'h-4', 'w-4'],
      ['md', 'h-6', 'w-6'],
      ['lg', 'h-10', 'w-10'],
    ] as const)('applies the %s size', (size, height, width) => {
      const { container } = render(<Spinner size={size} />);

      expect(container.querySelector('svg')).toHaveClass(height, width);
    });

    it('defaults to the medium size', () => {
      const { container } = render(<Spinner />);

      expect(container.querySelector('svg')).toHaveClass('h-6', 'w-6');
    });
  });

  describe('motion', () => {
    it('spins only when motion is allowed', () => {
      const { container } = render(<Spinner />);

      expect(container.querySelector('svg')).toHaveClass('motion-safe:animate-spin');
    });

    it('pulses instead of spinning for reduced motion', () => {
      const { container } = render(<Spinner />);

      expect(container.querySelector('svg')).toHaveClass('motion-reduce:animate-pulse');
    });

    it('keeps the motion classes in decorative mode', () => {
      const { container } = render(<Spinner decorative />);

      expect(container.querySelector('svg')).toHaveClass('motion-safe:animate-spin', 'motion-reduce:animate-pulse');
    });
  });

  describe('styling', () => {
    it('adds a custom className to the status wrapper', () => {
      render(<Spinner className="mx-auto" />);

      expect(screen.getByRole('status')).toHaveClass('mx-auto');
    });
  });
});
