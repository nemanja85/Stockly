import { forwardRef, type ComponentPropsWithoutRef } from 'react';

export type InputProps = ComponentPropsWithoutRef<'input'> & {
  invalid?: boolean;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { type = 'text', invalid = false, disabled, className = '', 'aria-invalid': ariaInvalid, ...props },
  ref,
) {
  const hasError = invalid || ariaInvalid === true || ariaInvalid === 'true';

  return (
    <input
      {...props}
      ref={ref}
      type={type}
      disabled={disabled}
      aria-invalid={hasError ? true : ariaInvalid}
      className={[
        'block w-full rounded-lg border px-4 py-2 text-sm',
        'bg-white text-slate-900 placeholder:text-slate-400',
        'dark:bg-slate-900 dark:text-slate-100',
        'dark:placeholder:text-slate-500',
        'transition-colors',
        'focus-visible:outline-none focus-visible:ring-2',
        'disabled:cursor-not-allowed disabled:opacity-50',
        hasError
          ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20 dark:border-red-500'
          : 'border-slate-300 focus-visible:border-blue-500 focus-visible:ring-blue-500/20 dark:border-slate-700',
        className,
      ].join(' ')}
    />
  );
});
