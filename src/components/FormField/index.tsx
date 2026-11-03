import { forwardRef, useId } from 'react';
import { Input, type InputProps } from '../Input';

export type FormFieldProps = InputProps & {
  label: string;
  description?: string;
  error?: string;
  containerClassName?: string;
};

export const FormField = forwardRef<HTMLInputElement, FormFieldProps>(function FormField(
  {
    id,
    label,
    description,
    error,
    required,
    invalid,
    containerClassName = '',
    'aria-describedby': ariaDescribedBy,
    ...inputProps
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const descriptionId = `${inputId}-description`;
  const errorId = `${inputId}-error`;

  const describedBy =
    [ariaDescribedBy, description ? descriptionId : undefined, error ? errorId : undefined].filter(Boolean).join(' ') ||
    undefined;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      <label htmlFor={inputId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}

        {required && (
          <span aria-hidden="true" className="ml-1 text-red-500 dark:text-red-400">
            *
          </span>
        )}
      </label>

      <Input
        {...inputProps}
        ref={ref}
        id={inputId}
        required={required}
        invalid={Boolean(error) || invalid}
        aria-describedby={describedBy}
      />

      {description && (
        <p id={descriptionId} className="text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      )}

      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-500 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
});
