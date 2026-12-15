import { cn } from '@/app/lib/utils';

export function initialsFromName(name?: string | null): string {
  const cleaned = (name ?? '').replace(/@.*$/, '').trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? `${parts[0]![0]}${parts[parts.length - 1]![0]}` : parts[0]!.slice(0, 1);
  return letters.toUpperCase();
}

type UserInitialsAvatarProps = {
  name?: string | null;
  className?: string;
};

export function UserInitialsAvatar({ name, className }: UserInitialsAvatarProps) {
  return (
    <span className={cn('ui-avatar size-9 text-sm', className)} aria-hidden>
      {initialsFromName(name)}
    </span>
  );
}
