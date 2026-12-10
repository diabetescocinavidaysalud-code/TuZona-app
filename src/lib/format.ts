import type { CommissionType, DeliveryType } from '@/lib/types';

export function formatPrice(price: number): string {
  return `Bs ${price.toLocaleString('es-VE', { maximumFractionDigits: 0 })}`;
}

export function commissionLabel(
  type: CommissionType | null | undefined,
  value: number | null | undefined,
  legacyValue = 0,
): string | null {
  const amount = value && value > 0 ? value : legacyValue;
  if (amount <= 0) return null;
  return type === 'bono' ? `Bono de ${formatPrice(amount)} por venta` : `Comisión de ${amount}% por venta`;
}

export function commissionShortLabel(
  type: CommissionType | null | undefined,
  value: number | null | undefined,
  legacyValue = 0,
): string | null {
  const amount = value && value > 0 ? value : legacyValue;
  if (amount <= 0) return null;
  return type === 'bono' ? `Bono ${formatPrice(amount)} por venta` : `Gana ${amount}% compartiendo`;
}

export function getDeliveryType(type: DeliveryType | null | undefined, legacyDelivery: boolean): DeliveryType {
  return type ?? (legacyDelivery ? 'propio' : 'externo_tuzona');
}

export function deliveryLabel(type: DeliveryType): string {
  if (type === 'propio') return 'Delivery Propio';
  if (type === 'externo_tuzona') return 'Delivery Externo TuZona (Mototaxis)';
  return 'Sin delivery (Retiro personal)';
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
