import { Gift, TrendingUp, Users, Wallet } from 'lucide-react';
import { useReferralEarnings, useChallenges, useInviteProgress } from '@/lib/hooks';
import { formatPrice } from '@/lib/format';
import type { Seller } from '@/lib/types';

export default function EarningsPanel({ me }: { me: Seller }) {
  const earnings = useReferralEarnings(me.id);
  const progress = useInviteProgress(me.id);
  const { challenges } = useChallenges(me.id);

  const sales = earnings.filter((e) => e.kind === 'venta');
  const balance = earnings.reduce((s, e) => s + e.amount, 0);
  const invited = progress?.invited ?? 0;
  const goal = progress?.goal ?? 5;
  const pct = Math.min(100, Math.round((invited / goal) * 100));

  function inviteLink(): string {
    return `${window.location.origin}/?invita=${me.name.split(' ')[0].toLowerCase()}`;
  }

  function shareInvite() {
    const url = inviteLink();
    const text = `¡Descarga AlToque y compra al toque! ${url}`;
    if (navigator.share) {
      navigator.share({ title: 'AlToque', text, url }).catch(() => {});
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    }
  }

  function copyInvite() {
    navigator.clipboard?.writeText(inviteLink()).catch(() => {});
  }

  return (
    <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
      <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
        <Wallet size={16} className="text-emerald-600" /> Mis Ganancias y Retos
      </p>

      {/* Saldo acumulado */}
      <div className="mt-3 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-4 text-white">
        <p className="text-[11px] opacity-80">Saldo por comisiones y bonos</p>
        <p className="text-2xl font-extrabold">{formatPrice(balance)}</p>
        <p className="mt-1 text-[11px] opacity-80">
          {sales.length} ventas logradas con tus enlaces
        </p>
      </div>

      {/* Historial */}
      <div className="mt-3">
        <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
          <TrendingUp size={13} /> Historial de ventas recomendadas
        </p>
        <div className="mt-2 space-y-1.5">
          {earnings.map((e) => (
            <div key={e.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-800">{e.listing_title}</p>
                <p className="text-[11px] text-slate-400">
                  {e.kind === 'venta' ? `Compró ${e.buyer}` : 'Bono de invitación'}
                </p>
              </div>
              <span className={`shrink-0 text-xs font-extrabold ${e.kind === 'venta' ? 'text-emerald-600' : 'text-amber-500'}`}>
                +{formatPrice(e.amount)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Retos activos por producto */}
      {challenges.length > 0 && (
        <div className="mt-3">
          <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Gift size={13} /> Retos Activos por Producto
          </p>
          <div className="mt-2 space-y-2">
            {challenges.map((c) => {
              const pct = Math.min(100, Math.round((c.buyers / c.goal) * 100));
              const done = c.buyers >= c.goal;
              return (
                <div key={c.id} className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-bold text-slate-800">{c.listing_title}</p>
                    <span className="shrink-0 text-[11px] font-bold text-amber-700">
                      {c.buyers} de {c.goal} compraron
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-amber-200">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] font-semibold text-amber-700">
                    {done
                      ? `¡Meta cumplida! Reclama tu premio: ${c.prize}`
                      : `Falta ${c.goal - c.buyers} ${c.goal - c.buyers === 1 ? 'compra' : 'compras'} para reclamar tu premio`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Invita y Gana */}
      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <Users size={13} /> Invita y Gana
          </p>
          <span className="text-[11px] font-bold text-amber-700">
            {invited} de {goal} registrados
          </span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-amber-200">
          <div
            className="h-full rounded-full bg-amber-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 flex items-center gap-1 text-[11px] text-amber-700">
          <Gift size={12} /> Meta de invitación cumplida: 1 Anuncio Destacado Gratis
          {progress?.reward_claimed && ' (¡Reclamado!)'}
        </p>
        <div className="mt-2.5 flex gap-2">
          <button
            onClick={shareInvite}
            className="flex-1 rounded-full bg-emerald-500 py-2 text-[11px] font-bold text-white active:scale-[0.98]"
          >
            Invitar amigos por WhatsApp
          </button>
          <button
            onClick={copyInvite}
            className="rounded-full bg-amber-100 px-3 py-2 text-[11px] font-bold text-amber-700 active:scale-95"
          >
            Copiar enlace
          </button>
        </div>
      </div>
    </div>
  );
}
