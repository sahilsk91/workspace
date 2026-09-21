import { getEmotionMeta } from '@/lib/types';
import { cn } from '@/lib/utils';

interface EmotionBadgeProps {
  emotion: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap = {
  sm: 'text-xs px-2 py-0.5 gap-1',
  md: 'text-sm px-3 py-1 gap-1.5',
  lg: 'text-base px-4 py-1.5 gap-2',
} as const;

const emojiSizeMap = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-xl',
} as const;

export function EmotionBadge({ emotion, size = 'md', className }: EmotionBadgeProps) {
  const meta = getEmotionMeta(emotion);
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-border bg-muted/60 font-medium',
        meta.color,
        sizeMap[size],
        className,
      )}
    >
      <span className={emojiSizeMap[size]}>{meta.emoji}</span>
      <span className="capitalize">{meta.label}</span>
    </span>
  );
}
