import { Slot } from '@radix-ui/react-slot';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const variants = {
  default: 'button',
  outline: 'button button--outline',
  ghost: 'button button--ghost',
};

export function Button({ asChild = false, variant = 'default', size = 'default', className, type = 'button', ...props }) {
  const Component = asChild ? Slot : 'button';
  return (
    <Component
      {...(asChild ? {} : { type })}
      className={twMerge(clsx(variants[variant], size === 'icon' && 'button--icon', className))}
      {...props}
    />
  );
}
