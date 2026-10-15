import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-sm font-semibold whitespace-nowrap transition-[background,color,transform,box-shadow] duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[0_8px_24px_-10px_rgb(255_255_255/0.4)] hover:bg-white',
        brand: 'bg-brand text-white shadow-[0_10px_30px_-10px_var(--brand)] hover:bg-brand-strong',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-accent',
        outline: 'border border-input bg-transparent hover:bg-accent',
        ghost: 'text-muted-foreground hover:bg-accent hover:text-foreground',
        glass:
          'bg-white/10 text-foreground shadow-[inset_0_1px_1px_rgb(255_255_255/0.25)] backdrop-blur-md hover:bg-white/15',
      },
      size: {
        sm: 'h-8 px-3.5 text-xs',
        default: 'h-11 px-5',
        lg: 'h-14 px-7 text-base',
        icon: 'size-10',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

/** Nút chuẩn shadcn/ui. asChild để bọc thẻ khác (vd. Link) mà vẫn giữ kiểu nút. */
export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}
