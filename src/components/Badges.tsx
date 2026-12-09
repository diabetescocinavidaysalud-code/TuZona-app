import { BadgeCheck, Star, Wifi } from 'lucide-react';

export function VerifiedBadge({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 ${className}`}>
      <BadgeCheck size={14} /> Vendedor Verificado
    </span>
  );
}

export function OnlineDot({ online }: { online: boolean }) {
  return online ? (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> En línea
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
      <span className="h-2 w-2 rounded-full bg-slate-300" /> Desconectado
    </span>
  );
}

export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          className={i <= Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}
        />
      ))}
    </span>
  );
}
