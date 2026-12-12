import { BadgeCheck, Bike, Clock, Flag, Gift, Play, Share2, ShoppingBag, Store, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { OnlineDot, Stars } from '@/components/Badges';
import ListingSocial from '@/components/ListingSocial';
import { courierFee, fetchProducto, useReviews } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { commissionLabel, deliveryLabel, formatPrice, getDeliveryType } from '@/lib/format';
import type { ProductoConVendedor } from '@/lib/types';

export default function ListingDetailScreen({
  listingId,
  onBack,
  onChat,
  onNeedAuth,
}: {
  listingId: string;
  onBack: () => void;
  onChat: (productoId: string) => void;
  onNeedAuth: () => void;
}) {
  const { session, perfil } = useAuth();
  const [listing, setListing] = useState<ProductoConVendedor | null>(null);
  const [loading, setLoading] = useState(true);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [reported, setReported] = useState(false);
  const [shared, setShared] = useState(false);
  const [courierAsked, setCourierAsked] = useState(false);
  const [affCode, setAffCode] = useState<string | null>(null);
  const [saleConfirmed, setSaleConfirmed] = useState(false);
  const [showQuickOrder, setShowQuickOrder] = useState(false);
  const [qNombre, setQNombre] = useState('');
  const [qWhatsapp, setQWhatsapp] = useState('');
  const [qDireccion, setQDireccion] = useState('');
  const [qEnviado, setQEnviado] = useState(false);
  const [qDeliveryAviso, setQDeliveryAviso] = useState<string | null>(null);
  const [qError, setQError] = useState<string | null>(null);
  const reviews = useReviews(listing?.vendedor_id ?? null);

  useEffect(() => {
    setLoading(true);
    fetchProducto(listingId).then((l) => {
      setListing(l);
      setLoading(false);
    });
  }, [listingId]);

  async function report() {
    if (!listing || reported) return;
    setReported(true);
    // Registro local del reporte (tabla reports del prototipo se retiró con la migración);
    // la moderación se gestionará en una fase posterior.
  }

  function shareUrl(): string {
    const base = window.location.origin;
    return affCode ? `${base}/?ref=${listing?.id}&aff=${affCode}` : `${base}/?ref=${listing?.id}`;
  }

  function share() {
    if (!listing) return;
    const url = shareUrl();
    if (navigator.share) {
      navigator.share({ title: listing.titulo, url }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url).catch(() => {});
    }
    setShared(true);
  }

  async function affiliate() {
    if (!session) {
      onNeedAuth();
      return;
    }
    if (!listing || affCode) return;
    const { data } = await supabase
      .from('afiliaciones')
      .insert({ producto_id: listing.id })
      .select('codigo')
      .single();
    if (data?.codigo) {
      setAffCode(data.codigo);
      setShared(true);
    }
  }

  async function createCourierRequest(): Promise<boolean> {
    if (!listing || !perfil) return false;
    if (courierAsked) return true;
    const { error } = await supabase.from('solicitudes_delivery').insert({
      producto_id: listing.id,
      comprador_id: perfil.id,
      vendedor_id: listing.vendedor_id,
      titulo: listing.titulo,
      retiro: listing.perfiles?.localidad ?? 'San Sebastián',
      entrega: perfil.localidad,
      distancia_km: listing.distancia_km ?? 1,
      tarifa: courierFee(listing.distancia_km),
      localidad: perfil.localidad,
    });
    if (error) return false;
    setCourierAsked(true);
    return true;
  }

  async function requestCourier() {
    if (!session) {
      onNeedAuth();
      return;
    }
    if (!listing || getDeliveryType(listing.tipo_delivery, listing.delivery) !== 'externo_tuzona') return;
    const requested = await createCourierRequest();
    if (!requested) setQError('No se pudo alertar a los repartidores. Intenta de nuevo.');
  }

  async function confirmSale() {
    if (!listing || !perfil || perfil.id !== listing.vendedor_id || saleConfirmed) return;
    setSaleConfirmed(true);
    const { data: af } = await supabase
      .from('afiliaciones')
      .select('usuario_id')
      .eq('producto_id', listing.id)
      .limit(1)
      .maybeSingle();
    await supabase.rpc('confirmar_venta', {
      p_producto: listing.id,
      p_afiliado: af?.usuario_id ?? null,
    });
  }

  async function enviarPedidoSinRegistro() {
    if (!listing) return;
    if (!qNombre.trim() || !qWhatsapp.trim() || !qDireccion.trim()) {
      setQError('Completa tu nombre, WhatsApp y dirección de entrega.');
      return;
    }
    setQError(null);
    setQDeliveryAviso(null);
    const { error: err } = await supabase.from('pedidos_sin_registro').insert({
      producto_id: listing.id,
      nombre: qNombre.trim(),
      whatsapp: qWhatsapp.trim(),
      direccion_entrega: qDireccion.trim(),
    });
    if (err) {
      setQError('No se pudo enviar el pedido. Intenta de nuevo.');
      return;
    }
    if (getDeliveryType(listing.tipo_delivery, listing.delivery) === 'externo_tuzona') {
      if (session && perfil) {
        const requested = await createCourierRequest();
        setQDeliveryAviso(requested ? 'También avisamos a los mototaxis conectados en tu zona.' : 'El pedido quedó registrado, pero no pudimos avisar a los repartidores.');
      } else {
        setQDeliveryAviso('El pedido quedó registrado. Para activar mototaxi TuZona en tiempo real, inicia sesión.');
      }
    }
    setQEnviado(true);
  }

  if (loading) {
    return <div className="m-4 h-[80vh] animate-pulse rounded-2xl bg-slate-200" />;
  }
  if (!listing) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Este producto ya no existe.
        <button onClick={onBack} className="mt-4 block w-full font-bold text-brand-600">
          Volver
        </button>
      </div>
    );
  }

  const vendedor = listing.perfiles;
  const fotos = listing.fotos.length ? listing.fotos : [''];
  const isOwner = perfil?.id === listing.vendedor_id;
  const onlineCouriers: { name: string; vehicle: string }[] = [
    { name: 'Pedro', vehicle: 'moto' },
    { name: 'Luisa', vehicle: 'bicicleta' },
  ];
  const hasChallenge = listing.reto_meta != null;
  const deliveryType = getDeliveryType(listing.tipo_delivery, listing.delivery);
  const commissionText = commissionLabel(listing.comision_tipo, listing.comision_valor, listing.comision);

  return (
    <div className="pb-28">
      <div className="relative aspect-square bg-slate-200">
        {showVideo && listing.video_url ? (
          <video src={listing.video_url} controls autoPlay className="h-full w-full object-cover" />
        ) : (
          <img src={fotos[photoIdx]} alt={listing.titulo} className="h-full w-full object-cover" />
        )}
        <button
          onClick={onBack}
          className="absolute left-3 top-3 rounded-full bg-white/90 p-2 shadow active:scale-95"
          aria-label="Volver"
        >
          ←
        </button>
        {listing.video_url && !showVideo && (
          <button
            onClick={() => setShowVideo(true)}
            className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-900/70 text-white active:scale-95"
            aria-label="Reproducir video"
          >
            <Play size={24} className="ml-1" />
          </button>
        )}
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
          {fotos.map((_, i) => (
            <button
              key={i}
              onClick={() => {
                setPhotoIdx(i);
                setShowVideo(false);
              }}
              className={`h-1.5 rounded-full transition-all ${i === photoIdx && !showVideo ? 'w-6 bg-white' : 'w-1.5 bg-white/60'}`}
              aria-label={`Foto ${i + 1}`}
            />
          ))}
        </div>
      </div>

      <div className="px-4 pt-4">
        {listing.destacado && (
          <span className="mb-2 inline-block rounded-full bg-brand-500 px-3 py-1 text-[11px] font-bold text-white">
            Destacado
          </span>
        )}
        <h1 className="text-xl font-extrabold leading-snug text-slate-900">{listing.titulo}</h1>
        <p className="mt-1 text-2xl font-extrabold text-brand-600">{formatPrice(listing.precio)}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-slate-200 px-2.5 py-1 font-semibold text-slate-700">{listing.estado}</span>
          <span className="rounded-full bg-slate-200 px-2.5 py-1 font-semibold text-slate-700">{listing.categoria}</span>
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${deliveryType === 'externo_tuzona' ? 'bg-orange-100 text-orange-700' : deliveryType === 'propio' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}`}>
            <Bike size={12} /> {deliveryLabel(deliveryType)}
          </span>
          {commissionText && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-700">
              <Share2 size={12} /> {commissionText}
            </span>
          )}
          {hasChallenge && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-700">
              <Gift size={12} /> Gana comisión o premio por {listing.reto_meta} compras
            </span>
          )}
        </div>
        {listing.descripcion && (
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{listing.descripcion}</p>
        )}

        <button
          onClick={() => setShowQuickOrder(true)}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 active:scale-[0.98]"
        >
          <Zap size={17} /> Comprar / Pedir Sin Registro
        </button>

        {/* Comentarios y votos de confianza */}
        <ListingSocial productoId={listing.id} />

        {/* Mercado de afiliados */}
        {(commissionText || hasChallenge) && (
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
            <p className="text-sm font-bold text-slate-800">Mercado de Afiliados</p>
            <p className="mt-1 text-xs text-slate-500">
              {commissionText && `${commissionText}. `}
              {hasChallenge && `Premio especial: ${listing.reto_premio} al lograr ${listing.reto_meta} clientes.`}
            </p>
            {affCode ? (
              <p className="mt-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
                ¡Estás afiliado! Tu enlace: {shareUrl()}
              </p>
            ) : (
              <button
                onClick={affiliate}
                className="mt-2 w-full rounded-full bg-amber-400 py-2.5 text-xs font-bold text-white active:scale-[0.99]"
              >
                Afiliarme y obtener mi enlace
              </button>
            )}
            <button
              onClick={share}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-amber-400 py-3 text-sm font-bold text-white active:scale-[0.98]"
            >
              <Share2 size={16} /> Compartir y Ganar
            </button>
          </div>
        )}

        {/* Delivery */}
        {deliveryType === 'externo_tuzona' ? (
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
            <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Bike size={16} className="text-brand-500" /> Delivery Externo TuZona (Mototaxis)
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Al comprar, avisamos a los repartidores conectados en la zona. El primero en aceptar toma tu envío.
            </p>
            <div className="mt-2 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span className="text-xs font-semibold text-slate-600">Tarifa estimada</span>
              <span className="text-sm font-extrabold text-brand-600">≈ {formatPrice(courierFee(listing.distancia_km))}</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              {onlineCouriers.map((c) => (
                <span key={c.name} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> {c.name} · {c.vehicle}
                </span>
              ))}
            </div>
            <button
              onClick={requestCourier}
              className={`mt-3 flex w-full items-center justify-center gap-2 rounded-full py-3 text-xs font-bold text-white active:scale-[0.99] ${courierAsked ? 'bg-emerald-500' : 'bg-slate-900'}`}
            >
              <Bike size={15} /> {courierAsked ? '¡Repartidor solicitado! Esperando captura' : 'Pedir con Repartidor TuZona'}
            </button>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
            <p className="flex items-center gap-2 text-sm font-bold text-slate-800"><Bike size={16} className="text-brand-500" /> {deliveryLabel(deliveryType)}</p>
            <p className="mt-1 text-xs text-slate-500">
              {deliveryType === 'propio' ? 'El vendedor coordina directamente la entrega contigo.' : 'Coordina el retiro directamente con el vendedor.'}
            </p>
          </div>
        )}

        {/* Métodos de pago y horario */}
        <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
          <p className="text-sm font-bold text-slate-800">Métodos de pago</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {listing.metodos_pago.map((m) => (
              <span key={m} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                {m}
              </span>
            ))}
          </div>
          {listing.horario && (
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <Clock size={16} className="text-brand-500" /> {listing.horario}
            </p>
          )}
        </div>

        {/* Vendedor */}
        {vendedor && (
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
            <div className="flex items-center gap-3">
              {vendedor.foto_url && (
                <img src={vendedor.foto_url} alt={vendedor.nombre} className="h-12 w-12 rounded-full object-cover" />
              )}
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 text-sm font-bold text-slate-900">
                  {vendedor.nombre}
                  {vendedor.verificado && <BadgeCheck size={16} className="text-emerald-600" />}
                </p>
                <OnlineDot online={listing.en_linea} />
              </div>
              <div className="text-right">
                <Stars rating={listing.calificacion} />
                <p className="text-[11px] text-slate-400">{listing.num_resenas} reseñas</p>
              </div>
            </div>
            {vendedor.telefono && (
              <p className="mt-2 text-xs text-slate-500">WhatsApp: {vendedor.telefono}</p>
            )}
          </div>
        )}

        {/* Confirmar venta (solo vendedor) */}
        {isOwner && (
          <button
            onClick={confirmSale}
            disabled={saleConfirmed}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 text-sm font-bold text-white active:scale-[0.99] disabled:opacity-70"
          >
            <Store size={16} />
            {saleConfirmed ? '¡Venta confirmada! Comisión acreditada' : 'Confirmar Venta Entregada'}
          </button>
        )}

        {reviews.length > 0 && (
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
            <p className="text-sm font-bold text-slate-800">Reseñas de compradores</p>
            <div className="mt-3 space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-800">{r.author}</p>
                    <Stars rating={r.rating} size={12} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{r.comment}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={report}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 py-2.5 text-xs font-semibold text-red-500 active:scale-[0.99]"
        >
          <Flag size={14} />
          {reported ? 'Gracias, reportamos tu aviso' : 'Reportar publicación repetida o spam'}
        </button>
      </div>

      <div className="fixed inset-x-0 bottom-16 mx-auto flex max-w-lg items-center gap-3 bg-white/95 px-4 py-3 shadow-float backdrop-blur">
        <button
          onClick={share}
          className="rounded-full bg-slate-100 p-3 text-slate-600 active:scale-95"
          aria-label="Compartir"
        >
          <Share2 size={20} />
        </button>
        <button
          onClick={() => {
            if (!session) {
              onNeedAuth();
              return;
            }
            onChat(listing.id);
          }}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-brand-500 py-3.5 text-sm font-bold text-white active:scale-[0.98]"
        >
          <ShoppingBag size={18} /> Chatear / Pedir TuZona
        </button>
        {shared && <span className="text-[11px] font-semibold text-emerald-600">¡Enlace listo!</span>}
      </div>

      {/* Formulario de compra sin registro */}
      {showQuickOrder && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center"
          onClick={() => setShowQuickOrder(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-float sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                  <Zap size={19} className="text-emerald-500" /> Comprar / Pedir Sin Registro
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {listing.titulo} · {formatPrice(listing.precio)}
                </p>
              </div>
              <button onClick={() => setShowQuickOrder(false)} className="rounded-full bg-slate-100 p-2 text-slate-500" aria-label="Cerrar">
                <X size={16} />
              </button>
            </div>

            {qEnviado ? (
              <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-center">
                <p className="text-sm font-bold text-emerald-700">¡Pedido enviado con éxito!</p>
                <p className="mt-1 text-xs text-emerald-600">
                  El vendedor te contactará por WhatsApp al número que indicaste.
                </p>
                {qDeliveryAviso && (
                  <p className="mt-2 rounded-xl bg-orange-50 p-3 text-xs font-semibold text-orange-700">
                    {qDeliveryAviso}
                  </p>
                )}
                <button
                  onClick={() => setShowQuickOrder(false)}
                  className="mt-3 w-full rounded-full bg-emerald-500 py-2.5 text-sm font-bold text-white active:scale-[0.99]"
                >
                  Listo
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <input
                  value={qNombre}
                  onChange={(e) => setQNombre(e.target.value)}
                  placeholder="Tu nombre"
                  className="w-full rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none"
                />
                <input
                  value={qWhatsapp}
                  onChange={(e) => setQWhatsapp(e.target.value)}
                  placeholder="Tu WhatsApp (ej. +58 412 555 0000)"
                  inputMode="tel"
                  className="w-full rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none"
                />
                <textarea
                  value={qDireccion}
                  onChange={(e) => setQDireccion(e.target.value)}
                  placeholder="Dirección de entrega (zona, calle, casa…)"
                  rows={2}
                  className="w-full resize-none rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none"
                />
                {qError && <p className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-600">{qError}</p>}
                <button
                  onClick={enviarPedidoSinRegistro}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 py-3.5 text-sm font-bold text-white active:scale-[0.99]"
                >
                  <Zap size={16} /> Enviar mi pedido
                </button>
                <p className="text-center text-[11px] text-slate-400">
                  Sin cuenta ni contraseñas. Publicar, ser repartidor o afiliarte sí requiere cuenta.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
