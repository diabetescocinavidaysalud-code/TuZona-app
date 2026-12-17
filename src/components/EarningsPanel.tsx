import { useEffect, useState } from 'react';
import { Archive, Bell, CheckCircle2, Clock, Gift, TrendingUp, Users, Wallet } from 'lucide-react';
import { useReferralEarnings, useChallenges, useInviteProgress } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { formatPrice, timeAgo } from '@/lib/format';
import type { Seller } from '@/lib/types';

interface VentaAfiliadaItem {
  id: string;
  comision: number;
  estado?: string;
  creado_en: string;
  producto?: { titulo: string; moneda: string } | null;
}

export default function EarningsPanel({ me }: { me: Seller }) {
  const earnings = useReferralEarnings(me.id);
  const progress = useInviteProgress(me.id);
  const { challenges } = useChallenges(me.id);
  const [ventasAfiliadas, setVentasAfiliadas] = useState<VentaAfiliadaItem[]>([]);
  const [closingId, setClosingId] = useState<string | null>(null);

  useEffect(() => {
    if (!me.id) return;
    supabase
      .from('ventas_confirmadas')
      .select('id, comision, estado, creado_en, producto:productos(titulo, moneda)')
      .eq('afiliado_id', me.id)
      .order('creado_en', { ascending: false })
      .then(({ data }) => setVentasAfiliadas((data ?? []) as unknown as VentaAfiliadaItem[]));
  }, [me.id]);

  async function confirmarComisionRecibida(id: string) {
    if (closingId) return;
    setClosingId(id);
    await supabase.from('ventas_confirmadas').update({ estado: 'pagada' }).eq('id', id);
    setVentasAfiliadas((prev) => prev.map((v) => (v.id === id ? { ...v, estado: 'pagada' } : v)));
    setClosingId(null);
  }

  const pendientes = ventasAfiliadas.filter((v) => v.estado === 'pendiente');
  const liberadas = ventasAfiliadas.filter((v) => !v.estado || v.estado === 'confirmada');
  const cerradas = ventasAfiliadas.filter((v) => v.estado === 'pagada');

  const saldoPorCobrar = liberadas.reduce((s, v) => s + Number(v.comision), 0);
  const saldoPendiente = pendientes.reduce((s, v) => s + Number(v.comision), 0);
  const totalHistoricoCobrado = cerradas.reduce((s, v) => s + Number(v.comision), 0);
  const balance = Math.max(saldoPorCobrar, earnings.reduce((s, e) => s + e.amount, 0));
  const ventas = liberadas.length + cerradas.length;
  const invited = progress?.invited ?? 0;
  const goal = progress?.goal ?? 5;
  const pct = Math.min(100, Math.round((invited / goal) * 100));

  function inviteLink(): string {
    return `${window.location.origin}/?invita=${me.name.split(' ')[0].toLowerCase()}`;
  }

  function shareInvite() {
    const url = inviteLink();
    const text = `¡Descarga TuZona y compra en tu zona! ${url}`;
    if (navigator.share) {
      navigator.share({ title: 'TuZona', text, url }).catch(() => {});
    } else {
      window.open(`https://wa.me{encodeURIComponent(text)}`, '_blank');
    }
  }

  function copyInvite() {
    navigator.clipboard?.writeText(inviteLink()).catch(() => {});
  }

  return (
    <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
      <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
        <Wallet size={16} className="text-emerald-600" /> Mis Ganancias y Afiliados
      </p>

      {/* Saldo liberado vs en espera vs historial cobrado */}
      <div className="mt-3 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-4 text-white">
        <p className="text-[11px] opacity-85">Comisiones liberadas por cobrar</p>
        <p className="text-2xl font-extrabold">{formatPrice(balance)}</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/20 pt-2 text-[11px]">
          <span>{ventas} {ventas === 1 ? 'venta concretada' : 'ventas concretadas'}</span>
          {saldoPendiente > 0 && (
            <span className="rounded-full bg-amber-400/30 px-2.5 py-0.5 font-bold text-amber-100">
              En espera: {formatPrice(saldoPendiente)}
            </span>
          )}
          {totalHistoricoCobrado > 0 && (
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-semibold text-white">
              Ya cobrado: {formatPrice(totalHistoricoCobrado)}
            </span>
          )}
        </div>
      </div>
      {/* Comisiones activas (en espera y liberadas para confirmar cobro) */}
      <div className="mt-3">
        <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
          <TrendingUp size={13} /> Ventas recomendadas y comisión
        </p>
        <div className="mt-2 space-y-2">
          {pendientes.length === 0 && liberadas.length === 0 ? (
            <p className="rounded-xl bg-slate-50 px-3 py-3 text-center text-[11px] text-slate-400">
              Comparte enlaces de afiliado y aquí verás tus ventas en espera y liberadas.
            </p>
          ) : (
            [...pendientes, ...liberadas].map((v) => {
              const esPendiente = v.estado === 'pendiente';
              return (
                <div
                  key={v.id}
                  className={`rounded-xl border px-3 py-2.5 ${
                    esPendiente ? 'border-amber-200 bg-amber-50/70' : 'border-emerald-200 bg-emerald-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-slate-800">{v.producto?.titulo ?? 'Producto'}</p>
                    <span
                      className={`shrink-0 text-xs font-extrabold ${
                        esPendiente ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      +{formatPrice(Number(v.comision), v.producto?.moneda ?? 'Bs')}
                    </span>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                    {esPendiente ? (
                      <>
                        <Clock size={11} className="text-amber-600" />
                        <span className="font-semibold text-amber-700">En espera de verificación del vendedor</span> · {timeAgo(v.creado_en)}
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={11} className="text-emerald-600" />
                        <span className="font-semibold text-emerald-700">Pago verificado por el vendedor</span> · {timeAgo(v.creado_en)}
                      </>
                    )}
                  </p>
                  {!esPendiente && (
                    <button
                      onClick={() => confirmarComisionRecibida(v.id)}
                      disabled={closingId === v.id}
                      className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full bg-emerald-600 py-2 text-[11px] font-bold text-white active:scale-[0.98] disabled:opacity-60"
                    >
                      <CheckCircle2 size={13} />
                      {closingId === v.id ? 'Cerrando ciclo…' : 'Ya recibí mi comisión en mano'}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Historial de ciclos cerrados en gris */}
      {cerradas.length > 0 && (
        <div className="mt-3">
          <p className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Archive size={13} /> Historial de comisiones cobradas ({cerradas.length})
          </p>
          <div className="mt-1.5 space-y-1.5">
            {cerradas.map((v) => (
              <div key={v.id} className="rounded-xl border border-slate-200 bg-slate-100/80 px-3 py-2 text-slate-500">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-slate-600">{v.producto?.titulo ?? 'Producto'}</p>
                  <span className="shrink-0 text-xs font-bold text-slate-500">
                    {formatPrice(Number(v.comision), v.producto?.moneda ?? 'Bs')}
                  </span>
                </div>
                <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                  <CheckCircle2 size={10} /> Comisión cobrada · Ciclo cerrado · {timeAgo(v.creado_en)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {ventas > 0 && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 p-3">
          <Bell size={14} className="shrink-0 text-emerald-600" />
          <p className="text-[11px] font-semibold text-emerald-700">
            Llevas {ventas} {ventas === 1 ? 'venta concretada' : 'ventas concretadas'} como afiliado en TuZona.
          </p>
        </div>
      )}

      {challenges.length > 0 && (
        <div className="mt-3">
          <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Gift size={13} /> Retos Activos por Producto
          </p>
          <div className="mt-2 space-y-2">
            {challenges.map((c) => {
              const p = Math.min(100, Math.round((c.buyers / c.goal) * 100));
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
                    <div className="h-full rounded-full bg-amber-500 transition-all duration-500" style={{ width: `${p}%` }} />
                  </div>
                  <p className="mt-1.5 text-[11px] font-semibold text-amber-700">
                    {done ? `¡Meta cumplida! Reclama tu premio: ${c.prize}` : `Falta ${c.goal - c.buyers} para reclamar: ${c.prize}`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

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
          <div className="h-full rounded-full bg-amber-500 transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 flex items-center gap-1 text-[11px] text-amber-700">
          <Gift size={12} /> Meta cumplida: 1 Anuncio Destacado Gratis {progress?.reward_claimed && '(¡Reclamado!)'}
        </p>
        <div className="mt-2.5 flex gap-2">
          <button onClick={shareInvite} className="flex-1 rounded-full bg-emerald-500 py-2 text-[11px] font-bold text-white active:scale-[0.98]">
            Invitar amigos por WhatsApp
          </button>
          <button onClick={copyInvite} className="rounded-full bg-amber-100 px-3 py-2 text-[11px] font-bold text-amber-700 active:scale-95">
            Copiar enlace
          </button>
        </div>
      </div>
    </div>
  );
}
