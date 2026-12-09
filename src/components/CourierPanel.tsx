import { useState } from 'react';
import { Bike, CheckCircle2, Package, Wallet } from 'lucide-react';
import { useDeliveryRequests, useMyCourier } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { formatPrice } from '@/lib/format';
import type { Courier, DeliveryRequest } from '@/lib/types';

export default function CourierPanel() {
  const me = useMyCourier();
  const { requests, refresh } = useDeliveryRequests();
  const [signingUp, setSigningUp] = useState(false);
  const [acceptedId, setAcceptedId] = useState<string | null>(null);

  if (!me) {
    return <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />;
  }
  const courier: Courier = me;

  const open = requests.filter((r) => r.status === 'abierta');
  const totalPotential = open.reduce((s, r) => s + r.earning, 0);

  async function toggleOnline() {
    await supabase.from('couriers').update({ online: !courier.online }).eq('id', courier.id);
    refresh();
    window.location.reload();
  }

  async function accept(req: DeliveryRequest) {
    setAcceptedId(req.id);
    await supabase
      .from('delivery_requests')
      .update({ status: 'aceptada', courier_id: courier.id })
      .eq('id', req.id);
    refresh();
  }

  async function signUp() {
    setSigningUp(true);
    await new Promise((r) => setTimeout(r, 1000));
    setSigningUp(false);
    window.location.reload();
  }

  return (
    <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
      <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
        <Bike size={16} className="text-brand-500" /> Repartidor Local
      </p>

      {/* Registro: solo visible si aún no eres repartidor (demo: se activa al instante) */}
      <div className="mt-2 rounded-xl bg-slate-50 p-3">
        <p className="text-xs text-slate-500">
          Con tu cuenta verificada puedes ganar por cada entrega en tu zona.
        </p>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600">Vehículo</span>
          <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-700">
            {courier.vehicle === 'moto' ? 'Moto' : 'Bicicleta'}
          </span>
        </div>
        <button
          onClick={signingUp ? undefined : toggleOnline}
          disabled={signingUp}
          className={`mt-3 flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold text-white transition-colors active:scale-[0.99] ${
            courier.online ? 'bg-emerald-500' : 'bg-slate-400'
          }`}
        >
          {signingUp ? (
            'Activando…'
          ) : (
            <>
              <span className={`h-2.5 w-2.5 rounded-full ${courier.online ? 'bg-white animate-pulse' : 'bg-slate-200'}`} />
              {courier.online ? 'Disponible para entregas' : 'Registrarme como Repartidor'}
            </>
          )}
        </button>
      </div>

      {/* Solicitudes cercanas */}
      {courier.online && (
        <div className="mt-3 animate-pop-in">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Package size={13} /> Solicitudes de envío cercanas
            </p>
            <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600">
              <Wallet size={12} /> Hasta {formatPrice(totalPotential)}
            </span>
          </div>
          <div className="mt-2 space-y-2">
            {open.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-400">
                No hay solicitudes abiertas por ahora.
              </p>
            ) : (
              open.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-100 p-3">
                  <p className="text-xs font-bold text-slate-800">{r.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {r.pickup} → {r.dropoff}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-400">
                      {r.distance_km} km · Ganas {formatPrice(r.earning)}
                    </span>
                    <button
                      onClick={() => accept(r)}
                      className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold text-white active:scale-95 ${
                        acceptedId === r.id ? 'bg-emerald-500' : 'bg-brand-500'
                      }`}
                    >
                      <CheckCircle2 size={12} />
                      {acceptedId === r.id ? '¡Aceptada!' : 'Aceptar carrera'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
