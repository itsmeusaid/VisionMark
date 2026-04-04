import React from 'react';
import { cn } from '@/lib/utils';

const variants = {
  primary:
    'bg-accent/90 text-surface hover:bg-accent shadow-[0_0_20px_rgba(0,229,255,0.25)] hover:shadow-[0_0_30px_rgba(0,229,255,0.4)]',
  secondary:
    'bg-white/[0.06] text-white/80 hover:bg-white/[0.1] border border-white/[0.08]',
  danger:
    'bg-danger/20 text-danger hover:bg-danger/30 border border-danger/20',
  ghost:
    'bg-transparent text-white/60 hover:text-white hover:bg-white/[0.05]',
};

const sizes = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-7 py-3.5 text-base rounded-xl',
};

const Button = React.forwardRef(
  ({ className, variant = 'primary', size = 'md', children, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-display font-medium',
        'transition-all duration-200 active:scale-[0.97]',
        'disabled:opacity-40 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
);
Button.displayName = 'Button';

export { Button };
