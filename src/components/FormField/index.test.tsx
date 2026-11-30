import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { FormField } from './index';

describe('FormField', () => {
  describe('label association', () => {
    it('associates the label with the input', () => {
      render(<FormField label="Email" />);

      expect(screen.getByLabelText('Email')).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Email' })).toBeInTheDocument();
    });

    it('focuses the input when the label is clicked', async () => {
      const user = userEvent.setup();

      render(<FormField label="Email" />);

      await user.click(screen.getByText('Email'));

      expect(screen.getByLabelText('Email')).toHaveFocus();
    });

    it('uses a provided id', () => {
      render(<FormField id="email-field" label="Email" />);

      expect(screen.getByLabelText('Email')).toHaveAttribute('id', 'email-field');
    });

    it('generates unique ids for multiple fields', () => {
      render(
        <>
          <FormField label="First name" />
          <FormField label="Last name" />
        </>,
      );

      const first = screen.getByLabelText('First name');
      const second = screen.getByLabelText('Last name');

      expect(first.id).not.toBe('');
      expect(first.id).not.toBe(second.id);
    });

    it('forwards the ref to the input', () => {
      const ref = createRef<HTMLInputElement>();

      render(<FormField label="Email" ref={ref} />);

      expect(ref.current).toBe(screen.getByLabelText('Email'));
    });
  });

  describe('required', () => {
    it('marks the input as required', () => {
      render(<FormField label="Email" required />);

      expect(screen.getByLabelText(/Email/)).toBeRequired();
    });

    it('hides the visual asterisk from assistive technology', () => {
      render(<FormField label="Email" required />);

      const asterisk = screen.getByText('*');

      expect(asterisk).toHaveAttribute('aria-hidden', 'true');
    });

    it('does not render an asterisk when not required', () => {
      render(<FormField label="Email" />);

      expect(screen.queryByText('*')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Email')).not.toBeRequired();
    });
  });

  describe('description', () => {
    it('renders the description and links it to the input', () => {
      render(<FormField label="Email" description="We never share it." />);

      const input = screen.getByLabelText('Email');
      const description = screen.getByText('We never share it.');

      expect(description).toBeInTheDocument();
      expect(input).toHaveAccessibleDescription('We never share it.');
      expect(input).toHaveAttribute('aria-describedby', description.id);
    });

    it('does not set aria-describedby without description or error', () => {
      render(<FormField label="Email" />);

      expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-describedby');
    });
  });

  describe('error state', () => {
    it('renders the error as an alert', () => {
      render(<FormField label="Email" error="Email is required." />);

      expect(screen.getByRole('alert')).toHaveTextContent('Email is required.');
    });

    it('marks the input invalid when an error is present', () => {
      render(<FormField label="Email" error="Email is required." />);

      const input = screen.getByLabelText('Email');

      expect(input).toBeInvalid();
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveClass('border-red-500');
    });

    it('links the error to the input', () => {
      render(<FormField label="Email" error="Email is required." />);

      const input = screen.getByLabelText('Email');
      const error = screen.getByRole('alert');

      expect(input).toHaveAttribute('aria-describedby', error.id);
      expect(input).toHaveAccessibleDescription('Email is required.');
    });

    it('does not render an alert when there is no error', () => {
      render(<FormField label="Email" />);

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid');
    });

    it('supports the invalid prop without an error message', () => {
      render(<FormField label="Email" invalid />);

      expect(screen.getByLabelText('Email')).toBeInvalid();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('removes the invalid state when the error is cleared', () => {
      const { rerender } = render(<FormField label="Email" error="Email is required." />);

      rerender(<FormField label="Email" />);

      expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('aria-describedby composition', () => {
    it('combines custom, description, and error ids', () => {
      render(
        <>
          <p id="custom-hint">Custom hint</p>
          <FormField
            label="Email"
            aria-describedby="custom-hint"
            description="We never share it."
            error="Email is required."
          />
        </>,
      );

      const input = screen.getByLabelText('Email');
      const ids = input.getAttribute('aria-describedby')?.split(' ');

      expect(ids).toHaveLength(3);
      expect(ids?.[0]).toBe('custom-hint');
      expect(input).toHaveAccessibleDescription('Custom hint We never share it. Email is required.');
    });

    it('keeps a custom aria-describedby on its own', () => {
      render(
        <>
          <p id="custom-hint">Custom hint</p>
          <FormField label="Email" aria-describedby="custom-hint" />
        </>,
      );

      expect(screen.getByLabelText('Email')).toHaveAttribute('aria-describedby', 'custom-hint');
    });
  });

  describe('input props', () => {
    it('passes native props through to the input', () => {
      render(<FormField label="Email" type="email" placeholder="you@example.com" disabled />);

      const input = screen.getByLabelText('Email');

      expect(input).toHaveAttribute('type', 'email');
      expect(input).toHaveAttribute('placeholder', 'you@example.com');
      expect(input).toBeDisabled();
    });

    it('applies containerClassName to the wrapper', () => {
      const { container } = render(<FormField label="Email" containerClassName="mb-4" />);

      expect(container.firstElementChild).toHaveClass('mb-4', 'space-y-1.5');
    });
  });
});
