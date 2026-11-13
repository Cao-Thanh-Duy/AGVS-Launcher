import { Switch as SwitchPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';

/** Công tắc bật/tắt (vd. Ghi nhớ đăng nhập). Núm trượt có độ nảy nhẹ. */
export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'peer relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full bg-muted-foreground/35 transition-colors duration-300 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="pointer-events-none block size-4 translate-x-[3px] rounded-full bg-white shadow-soft transition-transform duration-300 ease-spring data-[state=checked]:translate-x-[19px]" />
    </SwitchPrimitive.Root>
  );
}
