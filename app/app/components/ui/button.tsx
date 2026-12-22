import * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { Slot } from 'radix-ui';

import { cn } from '@/app/lib/utils';

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] text-sm font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,color] duration-100 outline-none motion-safe:active:translate-y-[2px] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[inset_0_-3px_0_var(--ui-primary-edge)] hover:bg-[var(--ui-primary-hover)] hover:shadow-[inset_0_-4px_0_var(--ui-primary-edge)] motion-safe:hover:-translate-y-px active:shadow-[inset_0_-1px_0_var(--ui-primary-edge)] disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-none',
        destructive:
          'bg-destructive text-white shadow-[inset_0_-3px_0_#8a2a36] hover:bg-destructive/90 hover:shadow-[inset_0_-4px_0_#8a2a36] motion-safe:hover:-translate-y-px focus-visible:ring-destructive/20 active:shadow-[inset_0_-1px_0_#8a2a36]',
        outline:
          'bg-card text-foreground shadow-[inset_0_0_0_1.5px_var(--ui-secondary-edge),inset_0_-3px_0_var(--ui-secondary-edge)] hover:bg-[var(--ui-band)] hover:shadow-[inset_0_0_0_1.5px_var(--ui-secondary-edge),inset_0_-4px_0_var(--ui-secondary-edge)] motion-safe:hover:-translate-y-px active:shadow-[inset_0_0_0_1.5px_var(--ui-secondary-edge),inset_0_-1px_0_var(--ui-secondary-edge)]',
        secondary:
          'bg-card text-foreground shadow-[inset_0_0_0_1.5px_var(--ui-secondary-edge),inset_0_-3px_0_var(--ui-secondary-edge)] hover:bg-[var(--ui-band)] hover:shadow-[inset_0_0_0_1.5px_var(--ui-secondary-edge),inset_0_-4px_0_var(--ui-secondary-edge)] motion-safe:hover:-translate-y-px active:shadow-[inset_0_0_0_1.5px_var(--ui-secondary-edge),inset_0_-1px_0_var(--ui-secondary-edge)]',
        ghost: 'hover:bg-accent hover:text-accent-foreground active:translate-y-0',
        link: 'text-primary underline-offset-4 hover:underline active:translate-y-0',
      },
      size: {
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-8 gap-1.5 rounded-[8px] px-3 has-[>svg]:px-2.5',
        lg: 'h-12 rounded-[10px] px-6 text-base has-[>svg]:px-5',
        icon: 'size-9',
        'icon-xs': "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8',
        'icon-lg': 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp data-slot="button" data-variant={variant} data-size={size} className={cn(buttonVariants({ variant, size, className }))} {...props} />
  );
}

export { Button, buttonVariants };
