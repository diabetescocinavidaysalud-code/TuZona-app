export function formatPrice(price: number): string {
  return `Bs ${price.toLocaleString('es-VE', { maximumFractionDigits: 0 })}`;
}

export function hoursUntil(dateIso: string): number {
  return Math.max(0, Math.floor((new Date(dateIso).getTime() - Date.now()) / 3_600_000));
}

export function daysUntil(dateIso: string): number {
  return Math.max(0, Math.ceil((new Date(dateIso).getTime() - Date.now()) / 86_400_000));
}

export function timeAgo(dateIso: string): string {
  const diff = Date.now() - new Date(dateIso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h`;
  return `${Math.floor(hours / 24)} d`;
}
