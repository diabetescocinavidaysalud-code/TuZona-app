import { useState } from 'react';
import { BadgeCheck, Bike, CheckCircle2, MessageCircle, Package, Store } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useMisPedidos, usePedidosRecibidos } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { formatPrice, pedidoEstadoLabel } from '@/lib/format';
import type { Pedido } from '@/lib/types';

export default function OrdersPanel() {
  const { session, perfil } = useAuth();
  const { pedidos: comprados, refresh: refreshComprados } = useMisPedidos(perfil?.id ?? null);
  const { pedidos: recibidos, refresh: refreshRecibidos } = usePedidosRecibidos(perfil?.id ?? null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmedIds, setConfirmedIds] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  if (!session || !perfil) return null;
  if (comprados.length === 0 && recibidos.length === 0) return null;

  async function marcarListo(p: Pedido) {
    if (busyId) return;
    setBusyId(p.id);
    setError(null);
    const { error: err } = await supabase
      .from('pedidos')
      .update({ estado: 'listo_para_retirar' })
      .eq('id', p.id)
      .eq('estado', 'en_preparacion');
    setBusyId(null);
    if (err) {
      setError('No se pudo actualizar el pedido. Intenta de nuevo.');
      return;
    }
    refreshRecibidos();
  }

  async function confirmarPagoYEntrega(p: Pedido) {
    if (busyId) return;
    setBusyId(p.id);
    setError(null);
    await supabase.from('pedidos').update({ estado: 'entregado' }).eq('id', p.id);

    const { data: pendientes } = await supabase
      .from('ventas_confirmadas')
      .select('id, afiliado_id, comision')
      .eq('producto_id', p.producto_id)
      .eq('vendedor_id', perfil!.id)
      .eq('estado', 'pendiente')
      .limit(1);

    if (pendientes && pendientes.length > 0) {
      const venta = pendientes[0];
      await supabase.from('ventas_confirmadas').update({ estado: 'confirmada' }).eq('id', venta.id);
      if (venta.afiliado_id) {
        await supabase.from('notificaciones').insert({
          usuario_id: venta.afiliado_id,
          tipo: 'venta_afiliada',
          titulo: '💰 ¡Comisión confirmada y liberada!',
          cuerpo: `El vendedor verificó el pago de ${p.producto?.titulo ?? 'un producto'}. Confirma cuando la tengas en tus manos.`,
          referencia_id: p.producto_id,
        });
      }
    }

    setBusyId(null);
    setConfirmedIds((prev) => ({ ...prev, [p.id]: true }));
    refreshRecibidos();
  }

  async function llamarMototaxi(p: Pedido) {
    if (busyId) return;
    setBusyId(p.id);
    setError(null);
    const { error: err } = await supabase.rpc('llamar_mototaxi', { p_pedido: p.id });
    setBusyId(null);
    if (err) {
      setError('No se pudo llamar al mototaxi. Intenta de nuevo.');
      return;
    }
    refreshComprados();
  }
  return (
    <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
      <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
        <Package size={16} className="text-brand-500" /> Pedidos
      </p>
      {error && <p className="mt-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-600">{error}</p>}

      {recibidos.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-bold text-slate-500">Ventas por despachar</p>
          <div className="mt-2 space-y-2">
            {recibidos.map((p) => {
              const waNum = (p.whatsapp || '').replace(/\D/g, '');
              return (
                <div key={p.id} className="rounded-xl border border-slate-100 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-bold text-slate-800">{p.producto?.titulo ?? 'Producto'}</p>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {pedidoEstadoLabel(p.estado)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {p.nombre} · {p.modalidad === 'mototaxi_tuzona' ? 'Mototaxi TuZona' : 'Retiro en tienda'}
                    {p.direccion_entrega ? ` · Entrega: ${p.direccion_entrega}` : ''}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {waNum && (
                      <a
                        href={`https://wa.me{waNum}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700"
                      >
                        <MessageCircle size={12} /> WhatsApp
                      </a>
                    )}
                    {p.estado === 'en_preparacion' && (
                      <button
                        onClick={() => marcarListo(p)}
                        disabled={busyId === p.id}
                        className="flex flex-1 items-center justify-center gap-1 rounded-full bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-white active:scale-[0.99] disabled:opacity-60"
                      >
                        <CheckCircle2 size={12} /> Pedido Listo
                      </button>
                    )}
                    {p.estado !== 'entregado' && !confirmedIds[p.id] && (
                      <button
                        onClick={() => confirmarPagoYEntrega(p)}
                        disabled={busyId === p.id}
                        className="flex flex-1 items-center justify-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white active:scale-[0.99] disabled:opacity-60"
                      >
                        <BadgeCheck size={12} /> Confirmar Pago y Entrega
                      </button>
                    )}
                  </div>
                  {(p.estado === 'entregado' || confirmedIds[p.id]) && (
                    <p className="mt-1.5 text-[11px] font-semibold text-emerald-600">
                      ✓ Pago y entrega confirmados. Comisión liberada al afiliado.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {comprados.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-bold text-slate-500">Mis compras</p>
          <div className="mt-2 space-y-2">
            {comprados.map((p) => (
              <div key={p.id} className="rounded-xl border border-slate-100 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-bold text-slate-800">{p.producto?.titulo ?? 'Producto'}</p>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    {pedidoEstadoLabel(p.estado)}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {p.modalidad === 'mototaxi_tuzona' ? 'Mototaxi TuZona' : 'Retiro en tienda'}
                  {p.tarifa > 0 ? ` · Tarifa ≈ ${formatPrice(p.tarifa, 'Bs')}` : ''}
                </p>
                {p.modalidad === 'mototaxi_tuzona' && p.estado === 'listo_para_retirar' && (
                  <button
                    onClick={() => llamarMototaxi(p)}
                    disabled={busyId === p.id}
                    className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-500 py-2 text-[11px] font-bold text-white active:scale-[0.99] disabled:opacity-60"
                  >
                    <Bike size={13} /> Llamar Mototaxi TuZona Ahora
                  </button>
                )}
                {p.modalidad === 'mototaxi_tuzona' && p.estado === 'mototaxi_solicitado' && (
                  <p className="mt-2 text-[11px] font-semibold text-orange-600">
                    Mototaxis alertados en tu zona; el primero en aceptar irá a la tienda.
                  </p>
                )}
                {p.modalidad === 'retiro_tienda' && p.estado === 'listo_para_retirar' && (
                  <p className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                    <Store size={12} /> Listo para retirar en la tienda del vendedor.
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
