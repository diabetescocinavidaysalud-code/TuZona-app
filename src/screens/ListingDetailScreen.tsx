import { BadgeCheck, Bike, Clock, Copy, Flag, Gift, Minus, Pencil, Play, Plus, Share2, ShoppingBag, Store, Trash2, Wallet, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { OnlineDot, Stars } from '@/components/Badges';
import ListingSocial from '@/components/ListingSocial';
import ConfirmDialog from '@/components/ConfirmDialog';
import { courierFee, fetchProducto, useReviews } from '@/lib/hooks';
import type { ModalidadPedido, ProductoConVendedor } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { commissionLabel, formatPrice } from '@/lib/format';

export default function ListingDetailScreen({
  listingId,
  onBack,
  onChat,
  onNeedAuth,
  onEdit,
}: {
  listingId: string;
  onBack: () => void;
  onChat: (productoId: string, conversacionId?: string) => void;
  onNeedAuth: () => void;
  onEdit: (listing: ProductoConVendedor) => void;
}) {
  const { session, perfil } = useAuth();
  const [listing, setListing] = useState<ProductoConVendedor | null>(null);
  const [loading, setLoading] = useState(true);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [reported, setReported] = useState(false);
  const [shared, setShared] = useState(false);
  const [affCode, setAffCode] = useState<string | null>(null);
  const [saleConfirmed, setSaleConfirmed] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [startingChat, setStartingChat] = useState(false);
  const [showQuickOrder, setShowQuickOrder] = useState(false);
  const [cantidad, setCantidad] = useState(1);
  const [qNombre, setQNombre] = useState('');
  const [qWhatsapp, setQWhatsapp] = useState('');
  const [qDireccion, setQDireccion] = useState('');
  const [qModalidad, setQModalidad] = useState<ModalidadPedido | null>(null);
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

  useEffect(() => {
    if (perfil) {
      if (!qNombre && perfil.nombre) setQNombre(perfil.nombre);
      if (!qWhatsapp && perfil.telefono) setQWhatsapp(perfil.telefono.replace(/^\+?58/, ''));
    }
  }, [perfil]);

  const refAffCode = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('aff') : null;

  function shareUrl(): string {
    const base = window.location.origin;
    return affCode ? `${base}/?ref=${listing?.id}&aff=${affCode}` : `${base}/?ref=${listing?.id}`;
  }

  function paymentText(): string {
    if (!listing?.perfiles) return '';
    const p = listing.perfiles;
    const parts: string[] = [];
    if (p.banco) parts.push(`Banco: ${p.banco}`);
    if (p.cedula_rif) parts.push(`Cédula/RIF: ${p.cedula_rif}`);
    if (p.telefono_pago_movil) parts.push(`Pago móvil: ${p.telefono_pago_movil}`);
    if (p.zelle_email) parts.push(`Zelle: ${p.zelle_email}`);
    if (p.binance_id) parts.push(`Binance ID: ${p.binance_id}`);
    return parts.join(' | ');
  }

  async function copyPaymentData() {
    const text = paymentText();
    if (!text) return;
    await navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  const [pedidoCreadoId, setPedidoCreadoId] = useState<string | null>(null);
  const [refPago, setRefPago] = useState('');
  const [pagoReportado, setPagoReportado] = useState(false);

  function share() {
    if (!listing) return;
    const url = shareUrl();
    if (navigator.share) navigator.share({ title: listing.titulo, url }).catch(() => {});
    else navigator.clipboard?.writeText(url).catch(() => {});
    setShared(true);
  }

  async function startChat() {
    if (!session) { onNeedAuth(); return; }
    if (!listing || !perfil || startingChat) return;
    if (perfil.id === listing.vendedor_id) { onChat(listing.id); return; }
    setStartingChat(true);
    const { data: existing } = await supabase
      .from('conversaciones')
      .select('id')
      .eq('producto_id', listing.id)
      .eq('comprador_id', perfil.id)
      .maybeSingle();
    let chatId = existing?.id ?? null;
    if (!chatId) {
      const { data: created } = await supabase
        .from('conversaciones')
        .insert({ producto_id: listing.id, comprador_id: perfil.id, vendedor_id: listing.vendedor_id })
        .select('id')
        .single();
      chatId = created?.id ?? null;
    }
    setStartingChat(false);
    if (chatId) onChat(listing.id, chatId);
  }

  async function affiliate() {
    if (!session) { onNeedAuth(); return; }
    if (!listing || affCode) return;
    const { data } = await supabase.from('afiliaciones').insert({ producto_id: listing.id }).select('codigo').single();
    if (data?.codigo) { setAffCode(data.codigo); setShared(true); }
  }

  async function confirmSale() {
    if (!listing || !perfil || perfil.id !== listing.vendedor_id || saleConfirmed) return;
    setSaleConfirmed(true);
    const { data: af } = await supabase.from('afiliaciones').select('usuario_id').eq('producto_id', listing.id).limit(1).maybeSingle();
    await supabase.rpc('confirmar_venta', { p_producto: listing.id, p_afiliado: af?.usuario_id ?? null });
  }

  async function deleteListing() {
    if (!listing || deleting) return;
    setDeleting(true);
    const { error: err } = await supabase.from('productos').delete().eq('id', listing.id);
    setDeleting(false);
    if (!err) { setShowDeleteConfirm(false); onBack(); }
  }

  const cleanPhone = qWhatsapp.replace(/\D/g, '').replace(/^58/, '').replace(/^0+/, '');
  const fullPhone = cleanPhone ? `+58${cleanPhone}` : '';

  async function enviarPedidoSinRegistro() {
    if (!listing) return;
    if (!qNombre.trim() || cleanPhone.length < 10) { setQError('Completa tu nombre y los 10 dígitos de tu WhatsApp.'); return; }
    if (!qModalidad) { setQError('Elige cómo recibirás tu pedido: retiro o mototaxi.'); return; }
    if (qModalidad === 'mototaxi_tuzona' && !qDireccion.trim()) { setQError('Escribe la dirección de entrega.'); return; }
    setQError(null);
    const tarifa = qModalidad === 'mototaxi_tuzona' ? courierFee(listing.distancia_km) : 0;
    const totalPedido = listing.precio * cantidad + tarifa;
    const { data: pedidoCreado, error: err } = await supabase
      .from('pedidos')
      .insert({
        producto_id: listing.id,
        nombre: `${qNombre.trim()} (x${cantidad})`,
        whatsapp: fullPhone,
        direccion_entrega: qDireccion.trim() || null,
        modalidad: qModalidad,
        estado: 'en_preparacion',
        tarifa,
        total: totalPedido,
        moneda: listing.moneda,
        tienda_direccion: listing.perfiles?.direccion_tienda ?? null,
      })
      .select('id')
      .maybeSingle();
    if (err || !pedidoCreado) { setQError('No se pudo enviar el pedido. Intenta de nuevo.'); return; }
    setPedidoCreadoId(pedidoCreado.id);
    if (refAffCode) {
      const { data: afRow } = await supabase.from('afiliaciones').select('usuario_id').eq('codigo', refAffCode).maybeSingle();
      if (afRow?.usuario_id && afRow.usuario_id !== listing.vendedor_id) {
        const comisionMonto = listing.comision_tipo === 'porcentaje'
          ? (listing.precio * cantidad * Number(listing.comision_valor ?? listing.comision ?? 0)) / 100
          : Number(listing.comision_valor ?? 0) * cantidad;

        await supabase.from('ventas_confirmadas').insert({
          producto_id: listing.id,
          vendedor_id: listing.vendedor_id,
          afiliado_id: afRow.usuario_id,
          comision: comisionMonto,
          estado: 'pendiente',
        });
      }
    }
    setQEnviado(true);
    setQDeliveryAviso(
      qModalidad === 'mototaxi_tuzona'
        ? 'Pedido En preparación. Cuando el vendedor lo marque Listo podrás llamar al mototaxi.'
        : 'Pedido En preparación. Te avisaremos cuando esté listo para retirar.'
    );
  }

  async function reportarPagoCliente() {
    if (!listing || !refPago.trim()) return;
    setPagoReportado(true);
    await supabase.from('notificaciones').insert({
      usuario_id: listing.vendedor_id,
      tipo: 'nueva_compra',
      titulo: `💳 Pago reportado (Ref: ${refPago.trim()})`,
      cuerpo: `${qNombre.trim()} reportó el pago de ${listing.titulo} (x${cantidad}). Verifica tu banco y confirma.`,
      referencia_id: listing.id,
    });
    if (refAffCode) {
      const { data: afRow } = await supabase.from('afiliaciones').select('usuario_id').eq('codigo', refAffCode).maybeSingle();
      if (afRow?.usuario_id) {
        await supabase.from('notificaciones').insert({
          usuario_id: afRow.usuario_id,
          tipo: 'venta_afiliada',
          titulo: `⏳ Cliente reportó pago (Ref: ${refPago.trim()})`,
          cuerpo: `Tu referido pagó ${listing.titulo} (x${cantidad}). Esperando verificación del vendedor.`,
          referencia_id: listing.id,
        });
      }
    }
  }
  if (loading) return <div className="m-4 h-[80vh] animate-pulse rounded-2xl bg-slate-200" />;
  if (!listing) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Este producto ya no existe.
        <button onClick={onBack} className="mt-4 block w-full font-bold text-brand-600">Volver</button>
      </div>
    );
  }

  const vendedor = listing.perfiles;
  const fotos = listing.fotos.length ? listing.fotos : [''];
  const isOwner = perfil?.id === listing.vendedor_id;
  const hasChallenge = listing.reto_meta != null;
  const commissionText = commissionLabel(listing.comision_tipo, listing.comision_valor, listing.comision);
  const tarifaActual = qModalidad === 'mototaxi_tuzona' ? courierFee(listing.distancia_km) : 0;
  const totalActual = listing.precio * cantidad + tarifaActual;

  return (
    <div className="pb-28">
      <div className="relative aspect-square bg-slate-200">
        {showVideo && listing.video_url ? (
          <video src={listing.video_url} controls autoPlay className="h-full w-full object-cover" />
        ) : (
          <img src={fotos[photoIdx]} alt={listing.titulo} className="h-full w-full object-cover" />
        )}
        <button onClick={onBack} className="absolute left-3 top-3 rounded-full bg-white/90 p-2 shadow active:scale-95" aria-label="Volver">
          ←
        </button>
        {listing.video_url && !showVideo && (
          <button onClick={() => setShowVideo(true)} className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-900/70 text-white active:scale-95">
            <Play size={24} className="ml-1" />
          </button>
        )}
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
          {fotos.map((_, i) => (
            <button key={i} onClick={() => { setPhotoIdx(i); setShowVideo(false); }} className={`h-1.5 rounded-full transition-all ${i === photoIdx && !showVideo ? 'w-6 bg-white' : 'w-1.5 bg-white/60'}`} />
          ))}
        </div>
      </div>

      <div className="px-4 pt-4">
        {listing.destacado && (
          <span className="mb-2 inline-block rounded-full bg-brand-500 px-3 py-1 text-[11px] font-bold text-white">Destacado</span>
        )}
        <h1 className="text-xl font-extrabold leading-snug text-slate-900">{listing.titulo}</h1>
        <p className="mt-1 text-2xl font-extrabold text-brand-600">{formatPrice(listing.precio, listing.moneda)}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-slate-200 px-2.5 py-1 font-semibold text-slate-700">{listing.estado}</span>
          <span className="rounded-full bg-slate-200 px-2.5 py-1 font-semibold text-slate-700">{listing.categoria}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 font-semibold text-orange-700">
            <Bike size={12} /> Mototaxi TuZona disponible
          </span>
          {commissionText && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-700">
              <Share2 size={12} /> {commissionText}
            </span>
          )}
          {hasChallenge && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-700">
              <Gift size={12} /> Premio por {listing.reto_meta} compras
            </span>
          )}
        </div>
        {listing.descripcion && <p className="mt-3 text-sm leading-relaxed text-slate-600">{listing.descripcion}</p>}

        {listing.perfiles && paymentText() && (
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
            <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Wallet size={16} className="text-emerald-600" /> Datos de pago del vendedor
            </p>
            <div className="mt-2 space-y-1">
              {listing.perfiles.banco && <p className="text-xs text-slate-600">Banco: <b>{listing.perfiles.banco}</b></p>}
              {listing.perfiles.cedula_rif && <p className="text-xs text-slate-600">Cédula/RIF: <b>{listing.perfiles.cedula_rif}</b></p>}
              {listing.perfiles.telefono_pago_movil && <p className="text-xs text-slate-600">Pago móvil: <b>{listing.perfiles.telefono_pago_movil}</b></p>}
              {listing.perfiles.zelle_email && <p className="text-xs text-slate-600">Zelle: <b>{listing.perfiles.zelle_email}</b></p>}
              {listing.perfiles.binance_id && <p className="text-xs text-slate-600">Binance ID: <b>{listing.perfiles.binance_id}</b></p>}
            </div>
            <button onClick={copyPaymentData} className={`mt-3 flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold text-white active:scale-[0.99] ${copied ? 'bg-emerald-500' : 'bg-slate-900'}`}>
              <Copy size={14} /> {copied ? '¡Datos copiados!' : 'Copiar datos de pago'}
            </button>
          </div>
        )}

        <button onClick={() => setShowQuickOrder(true)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 active:scale-[0.98]">
          <Zap size={17} /> Comprar / Pedir Sin Registro
        </button>

        <ListingSocial productoId={listing.id} />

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
              <button onClick={affiliate} className="mt-2 w-full rounded-full bg-amber-400 py-2.5 text-xs font-bold text-white active:scale-[0.99]">
                Afiliarme y obtener mi enlace
              </button>
            )}
            <button onClick={share} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-amber-400 py-3 text-sm font-bold text-white active:scale-[0.98]">
              <Share2 size={16} /> Compartir y Ganar
            </button>
          </div>
        )}

        <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
          <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Bike size={16} className="text-brand-500" /> Delivery con Mototaxi TuZona
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Elige Retiro o Mototaxi al comprar. Cuando el vendedor marque Listo, podrás llamar al mototaxi.
          </p>
          <div className="mt-2 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
            <span className="text-xs font-semibold text-slate-600">Tarifa estimada</span>
            <span className="text-sm font-extrabold text-brand-600">≈ {formatPrice(courierFee(listing.distancia_km), 'Bs')}</span>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
          <p className="text-sm font-bold text-slate-800">Métodos de pago</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {listing.metodos_pago.map((m) => (
              <span key={m} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{m}</span>
            ))}
          </div>
          {listing.horario && (
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <Clock size={16} className="text-brand-500" /> {listing.horario}
            </p>
          )}
        </div>

        {vendedor && (
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
            <div className="flex items-center gap-3">
              {vendedor.foto_url && <img src={vendedor.foto_url} alt={vendedor.nombre} className="h-12 w-12 rounded-full object-cover" />}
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
            {vendedor.telefono && <p className="mt-2 text-xs text-slate-500">WhatsApp: {vendedor.telefono}</p>}
          </div>
        )}

        {isOwner && (
          <div className="mt-4 space-y-2">
            <div className="flex gap-2">
              <button onClick={() => onEdit(listing)} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-brand-500 bg-white py-3 text-sm font-bold text-brand-600">
                <Pencil size={15} /> Editar
              </button>
              <button onClick={() => setShowDeleteConfirm(true)} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-red-200 bg-white py-3 text-sm font-bold text-red-500">
                <Trash2 size={15} /> Eliminar
              </button>
            </div>
            <button onClick={confirmSale} disabled={saleConfirmed} className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 text-sm font-bold text-white disabled:opacity-70">
              <Store size={16} /> {saleConfirmed ? '¡Venta confirmada! Comisión acreditada' : 'Confirmar Venta Entregada'}
            </button>
          </div>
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

        <button onClick={() => setReported(true)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 py-2.5 text-xs font-semibold text-red-500">
          <Flag size={14} /> {reported ? 'Gracias, reportamos tu aviso' : 'Reportar publicación repetida o spam'}
        </button>
      </div>
      <div className="fixed inset-x-0 bottom-16 mx-auto flex max-w-lg items-center gap-3 bg-white/95 px-4 py-3 shadow-float backdrop-blur">
        <button onClick={share} className="rounded-full bg-slate-100 p-3 text-slate-600 active:scale-95" aria-label="Compartir">
          <Share2 size={20} />
        </button>
        <button onClick={startChat} disabled={startingChat} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-brand-500 py-3.5 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-60">
          <ShoppingBag size={18} /> {startingChat ? 'Abriendo chat…' : 'Chatear / Pedir TuZona'}
        </button>
        {shared && <span className="text-[11px] font-semibold text-emerald-600">¡Listo!</span>}
      </div>

      {showDeleteConfirm && (
        <ConfirmDialog
          title="Eliminar publicación"
          message={`¿Seguro que quieres eliminar "${listing.titulo}"?`}
          confirmLabel="Eliminar"
          danger
          busy={deleting}
          onConfirm={deleteListing}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}

      {showQuickOrder && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center" onClick={() => setShowQuickOrder(false)}>
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-float sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                  <Zap size={19} className="text-emerald-500" /> Comprar / Pedir
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">{listing.titulo} · {formatPrice(listing.precio, listing.moneda)} c/u</p>
              </div>
              <button onClick={() => setShowQuickOrder(false)} className="rounded-full bg-slate-100 p-2 text-slate-500"><X size={16} /></button>
            </div>

            {qEnviado ? (
              <div className="mt-4 space-y-3 rounded-2xl bg-emerald-50 p-4">
                <p className="text-center text-sm font-bold text-emerald-700">¡Pedido enviado! Total: {formatPrice(totalActual, listing.moneda)}</p>
                {qDeliveryAviso && <p className="rounded-xl bg-orange-50 p-3 text-xs font-semibold text-orange-700">{qDeliveryAviso}</p>}

                {!pagoReportado ? (
                  <div className="rounded-xl border border-emerald-200 bg-white p-3">
                    <p className="text-xs font-bold text-slate-800">💳 ¿Ya realizaste el pago?</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">Ingresa los últimos dígitos de tu referencia para notificar al vendedor{refAffCode ? ' y al afiliado' : ''}:</p>
                    <div className="mt-2 flex gap-2">
                      <input value={refPago} onChange={(e) => setRefPago(e.target.value)} placeholder="Ej. Ref #4589" className="flex-1 rounded-xl bg-slate-100 px-3 py-2 text-xs outline-none" />
                      <button onClick={reportarPagoCliente} disabled={!refPago.trim()} className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50">
                        Ya pagué
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="rounded-xl bg-emerald-600 p-3 text-center text-xs font-bold text-white">
                    ✓ Pago reportado (Ref: {refPago}). Notificamos al vendedor{refAffCode ? ' y al afiliado' : ''}.
                  </p>
                )}

                <button onClick={() => setShowQuickOrder(false)} className="w-full rounded-full bg-slate-900 py-2.5 text-xs font-bold text-white">Cerrar</button>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3.5 py-2">
                  <span className="text-xs font-bold text-slate-700">Cantidad</span>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => setCantidad((c) => Math.max(1, c - 1))} className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm"><Minus size={14} /></button>
                    <span className="text-sm font-extrabold text-slate-900">{cantidad}</span>
                    <button type="button" onClick={() => setCantidad((c) => c + 1)} className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm"><Plus size={14} /></button>
                  </div>
                </div>

                <input value={qNombre} onChange={(e) => setQNombre(e.target.value)} placeholder="Tu nombre y apellido" className="w-full rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none" />
                <div className="flex items-center overflow-hidden rounded-xl bg-slate-100">
                  <span className="border-r border-slate-200 bg-slate-200/70 px-3 py-2.5 text-xs font-extrabold text-slate-700">🇻🇪 +58</span>
                  <input value={qWhatsapp} onChange={(e) => setQWhatsapp(e.target.value)} placeholder="4121234567" inputMode="tel" className="w-full bg-transparent px-3 py-2.5 text-sm outline-none" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setQModalidad('retiro_tienda')} className={`rounded-xl border-2 p-3 text-left ${qModalidad === 'retiro_tienda' ? 'border-brand-500 bg-brand-50' : 'border-slate-100 bg-slate-50'}`}>
                    <Store size={16} className={qModalidad === 'retiro_tienda' ? 'text-brand-600' : 'text-slate-400'} />
                    <p className="mt-1 text-xs font-bold text-slate-800">Retirar en tienda</p>
                    <p className="text-[10px] text-slate-500">Sin costo de envío</p>
                  </button>
                  <button onClick={() => setQModalidad('mototaxi_tuzona')} className={`rounded-xl border-2 p-3 text-left ${qModalidad === 'mototaxi_tuzona' ? 'border-brand-500 bg-brand-50' : 'border-slate-100 bg-slate-50'}`}>
                    <Bike size={16} className={qModalidad === 'mototaxi_tuzona' ? 'text-brand-600' : 'text-slate-400'} />
                    <p className="mt-1 text-xs font-bold text-slate-800">Mototaxi TuZona</p>
                    <p className="text-[10px] text-slate-500">≈ {formatPrice(courierFee(listing.distancia_km), 'Bs')}</p>
                  </button>
                </div>

                <textarea value={qDireccion} onChange={(e) => setQDireccion(e.target.value)} placeholder={qModalidad === 'mototaxi_tuzona' ? 'Dirección exacta para el mototaxi...' : 'Dirección (opcional si retiras)'} rows={2} className="w-full resize-none rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none" />

                <div className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-2.5 text-white">
                  <span className="text-xs font-semibold">Total a pagar ({cantidad}x):</span>
                  <span className="text-base font-extrabold text-emerald-400">{formatPrice(totalActual, listing.moneda)}</span>
                </div>

                {qError && <p className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-600">{qError}</p>}
                <button onClick={enviarPedidoSinRegistro} className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 py-3.5 text-sm font-bold text-white active:scale-[0.99]">
                  <Zap size={16} /> Enviar mi pedido
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
