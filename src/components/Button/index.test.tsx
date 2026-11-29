import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './index';

describe('Button', () => {
  describe('defaults', () => {
    it('renders children as a primary, medium button', () => {
      render(<Button>Save</Button>);

      const button = screen.getByRole('button', { name: 'Save' });

      expect(button).toBeInTheDocument();
      expect(button).toHaveClass('bg-slate-900', 'min-h-10');
    });

    it('defaults to type="button"', () => {
      render(<Button>Save</Button>);

      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });

    it('allows overriding the type', () => {
      render(<Button type="submit">Submit</Button>);

      expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
    });

    it('merges a custom className with the built-in classes', () => {
      render(<Button className="w-full">Save</Button>);

      expect(screen.getByRole('button')).toHaveClass('w-full', 'inline-flex');
    });
  });

  describe('variants', () => {
    it.each([
      ['primary', 'bg-slate-900'],
      ['secondary', 'border-slate-300'],
      ['danger', 'bg-red-600'],
      ['ghost', 'bg-transparent'],
    ] as const)('applies the %s variant classes', (variant, expectedClass) => {
      render(<Button variant={variant}>Action</Button>);

      expect(screen.getByRole('button')).toHaveClass(expectedClass);
    });
  });

  describe('sizes', () => {
    it.each([
      ['sm', 'min-h-8'],
      ['md', 'min-h-10'],
      ['lg', 'min-h-12'],
      ['icon', 'w-10'],
    ] as const)('applies the %s size classes', (size, expectedClass) => {
      render(<Button size={size}>Action</Button>);

      expect(screen.getByRole('button')).toHaveClass(expectedClass);
    });
  });

  describe('disabled state', () => {
    it('is disabled when disabled is true', () => {
      render(<Button disabled>Save</Button>);

      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('does not call onClick when disabled', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(
        <Button disabled onClick={onClick}>
          Save
        </Button>,
      );

      await user.click(screen.getByRole('button'));

      expect(onClick).not.toHaveBeenCalled();
    });

    it('is enabled by default and calls onClick', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(<Button onClick={onClick}>Save</Button>);

      await user.click(screen.getByRole('button'));

      expect(screen.getByRole('button')).toBeEnabled();
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('loading state', () => {
    it('is disabled and marked busy while loading', () => {
      render(<Button isLoading>Save</Button>);

      const button = screen.getByRole('button');

      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-busy', 'true');
    });

    it('does not call onClick while loading', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(
        <Button isLoading onClick={onClick}>
          Save
        </Button>,
      );

      await user.click(screen.getByRole('button'));

      expect(onClick).not.toHaveBeenCalled();
    });

    it('renders a decorative spinner while loading', () => {
      const { container } = render(<Button isLoading>Save</Button>);

      const spinner = container.querySelector('svg');

      expect(spinner).toBeInTheDocument();
      expect(spinner).toHaveAttribute('aria-hidden', 'true');
    });

    it('does not render a spinner when not loading', () => {
      const { container } = render(<Button>Save</Button>);

      expect(container.querySelector('svg')).not.toBeInTheDocument();
    });

    it('shows loadingText instead of children while loading', () => {
      render(
        <Button isLoading loadingText="Saving…">
          Save
        </Button>,
      );

      expect(screen.getByRole('button', { name: 'Saving…' })).toBeInTheDocument();
      expect(screen.queryByText('Save')).not.toBeInTheDocument();
    });

    it('keeps children when loading without loadingText', () => {
      render(<Button isLoading>Save</Button>);

      expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    });

    it('ignores loadingText when not loading', () => {
      render(<Button loadingText="Saving…">Save</Button>);

      expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
      expect(screen.queryByText('Saving…')).not.toBeInTheDocument();
    });
  });
});
