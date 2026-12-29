import {
  Bot,
  Cloud,
  CreditCard,
  Gamepad2,
  Globe,
  Music,
  Shield,
  Sparkles,
  Tv,
  Youtube,
} from 'lucide-react';
import type { AccentColor, SubscriptionIcon } from '../types';

export const ICON_OPTIONS: { id: SubscriptionIcon; label: string }[] = [
  { id: 'youtube', label: 'Video' },
  { id: 'bot', label: 'AI Bot' },
  { id: 'sparkles', label: 'Sparkles' },
  { id: 'music', label: 'Music' },
  { id: 'tv', label: 'Streaming' },
  { id: 'globe', label: 'Domain' },
  { id: 'cloud', label: 'Cloud' },
  { id: 'gamepad', label: 'Gaming' },
  { id: 'shield', label: 'Security' },
  { id: 'credit-card', label: 'Other' },
];

export const COLOR_OPTIONS: { id: AccentColor; label: string; swatch: string }[] = [
  { id: 'emerald', label: 'Emerald', swatch: 'bg-emerald-500' },
  { id: 'indigo', label: 'Indigo', swatch: 'bg-indigo-500' },
  { id: 'rose', label: 'Rose', swatch: 'bg-rose-500' },
  { id: 'amber', label: 'Amber', swatch: 'bg-amber-500' },
  { id: 'sky', label: 'Sky', swatch: 'bg-sky-500' },
  { id: 'violet', label: 'Violet', swatch: 'bg-violet-500' },
  { id: 'teal', label: 'Teal', swatch: 'bg-teal-500' },
  { id: 'orange', label: 'Orange', swatch: 'bg-orange-500' },
];

const COLOR_STYLES: Record<AccentColor, string> = {
  emerald: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  indigo: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  rose: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/20',
  amber: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/20',
  sky: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/20',
  violet: 'bg-violet-500/12 text-violet-600 dark:text-violet-400 border-violet-500/20',
  teal: 'bg-teal-500/12 text-teal-600 dark:text-teal-400 border-teal-500/20',
  orange: 'bg-orange-500/12 text-orange-600 dark:text-orange-400 border-orange-500/20',
};

function getIconComponent(icon: SubscriptionIcon) {
  switch (icon) {
    case 'youtube': return Youtube;
    case 'sparkles': return Sparkles;
    case 'bot': return Bot;
    case 'music': return Music;
    case 'tv': return Tv;
    case 'globe': return Globe;
    case 'cloud': return Cloud;
    case 'gamepad': return Gamepad2;
    case 'shield': return Shield;
    default: return CreditCard;
  }
}

interface IconBadgeProps {
  icon: SubscriptionIcon;
  color: AccentColor;
  size?: 'sm' | 'md' | 'lg';
}

export function IconBadge({ icon, color, size = 'md' }: IconBadgeProps) {
  const Icon = getIconComponent(icon);
  const sizeClasses =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
        ? 'h-11 w-11 rounded-xl'
        : 'h-9 w-9 rounded-xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-[18px] w-[18px]';

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center border ${sizeClasses} ${COLOR_STYLES[color] ?? COLOR_STYLES.emerald}`}
    >
      <Icon className={iconSize} />
    </div>
  );
}
