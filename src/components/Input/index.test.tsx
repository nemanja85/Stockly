import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { Input } from './index';

describe('Input', () => {
  it('renders a text input by default', () => {
    render(<Input aria-label="Name" />);

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute('type', 'text');
  });

  it('allows overriding the type', () => {
    render(<Input aria-label="Email" type="email" />);

    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute('type', 'email');
  });

  it('accepts user input', async () => {
    const user = userEvent.setup();

    render(<Input aria-label="Name" />);

    const input = screen.getByRole('textbox', { name: 'Name' });

    await user.type(input, 'Nemanja');

    expect(input).toHaveValue('Nemanja');
  });

  it('forwards the ref to the input element', () => {
    const ref = createRef<HTMLInputElement>();

    render(<Input aria-label="Name" ref={ref} />);

    expect(ref.current).toBeInstanceOf(HTMLInputElement);
    expect(ref.current).toBe(screen.getByRole('textbox'));
  });

  it('merges a custom className', () => {
    render(<Input aria-label="Name" className="max-w-xs" />);

    expect(screen.getByRole('textbox')).toHaveClass('max-w-xs', 'w-full');
  });

  describe('disabled state', () => {
    it('is disabled when disabled is true', () => {
      render(<Input aria-label="Name" disabled />);

      expect(screen.getByRole('textbox')).toBeDisabled();
    });

    it('does not accept typing when disabled', async () => {
      const user = userEvent.setup();

      render(<Input aria-label="Name" disabled />);

      const input = screen.getByRole('textbox');

      await user.type(input, 'Nemanja');

      expect(input).toHaveValue('');
    });
  });

  describe('invalid state', () => {
    it('is not marked invalid by default', () => {
      render(<Input aria-label="Name" />);

      const input = screen.getByRole('textbox');

      expect(input).not.toHaveAttribute('aria-invalid');
      expect(input).toBeValid();
    });

    it('sets aria-invalid when invalid is true', () => {
      render(<Input aria-label="Name" invalid />);

      expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    });

    it('applies error styling when invalid', () => {
      render(<Input aria-label="Name" invalid />);

      expect(screen.getByRole('textbox')).toHaveClass('border-red-500');
    });

    it('applies default border styling when valid', () => {
      render(<Input aria-label="Name" />);

      expect(screen.getByRole('textbox')).toHaveClass('border-slate-300');
    });

    it.each([[true], ['true']] as const)('treats aria-invalid=%s as an error state', (value) => {
      render(<Input aria-label="Name" aria-invalid={value} />);

      const input = screen.getByRole('textbox');

      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveClass('border-red-500');
    });

    it('keeps aria-invalid="false" without error styling', () => {
      render(<Input aria-label="Name" aria-invalid="false" />);

      const input = screen.getByRole('textbox');

      expect(input).toHaveAttribute('aria-invalid', 'false');
      expect(input).not.toHaveClass('border-red-500');
    });
  });
});
