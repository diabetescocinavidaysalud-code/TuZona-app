import { Bike, Flame, Gift, MapPin } from 'lucide-react';
import { commissionShortLabel, deliveryLabel, formatPrice, getDeliveryType } from '@/lib/format';
import type { ProductoConVendedor } from '@/lib/types';
import { OnlineDot } from './Badges';

export default function ListingCard({
  listing,
  onClick,
}: {
  listing: ProductoConVendedor;
  onClick: () => void;
}) {
  const photo = listing.fotos[0] ?? 'https://images.pexels.com/photos/11712738/pexels-photo-11712738.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
  const hasChallenge = listing.reto_meta != null;
  const deliveryType = getDeliveryType(listing.tipo_delivery, listing.delivery);
  const commissionText = commissionShortLabel(listing.comision_tipo, listing.comision_valor, listing.comision);

  return (
    <button
      onClick={onClick}
      className="text-left bg-white rounded-2xl shadow-card overflow-hidden active:scale-[0.98] transition-transform duration-150 hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] bg-slate-200">
        <img src={photo} alt={listing.titulo} className="h-full w-full object-cover" loading="lazy" />
        {listing.destacado && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-brand-500 px-2.5 py-1 text-[11px] font-bold text-white shadow">
            <Flame size={12} /> Destacado
          </span>
        )}
        {hasChallenge && (
          <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-white shadow">
            <Gift size={12} /> Gana comisión o premio por {listing.reto_meta} compras
          </span>
        )}
        {deliveryType !== 'sin_delivery' && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white">
            <Bike size={12} /> {deliveryType === 'externo_tuzona' ? 'Mototaxis TuZona' : deliveryLabel(deliveryType)}
          </span>
        )}
        <span className="absolute bottom-2 right-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
          {listing.estado}
        </span>
      </div>
      <div className="p-3">
        <p className="truncate text-sm font-bold text-slate-900">{listing.titulo}</p>
        <p className="mt-0.5 text-base font-extrabold text-brand-600">{formatPrice(listing.precio, listing.moneda)}</p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          {listing.perfiles && (
            <div className="flex min-w-0 items-center gap-1.5">
              {listing.perfiles.foto_url && (
                <img src={listing.perfiles.foto_url} alt="" className="h-5 w-5 rounded-full object-cover" />
              )}
              <span className="truncate text-xs font-medium text-slate-600">{listing.perfiles.nombre}</span>
              {listing.perfiles.verificado && <span className="text-emerald-600">✓</span>}
            </div>
          )}
          <OnlineDot online={listing.en_linea} />
        </div>
        {(hasChallenge || commissionText) && (
          <p className="mt-1.5 flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-700">
            <Gift size={11} />
            {hasChallenge ? `Gana comisión o premio por ${listing.reto_meta} compras` : commissionText}
          </p>
        )}
        {listing.distancia_km != null && (
          <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
            <MapPin size={11} /> A {listing.distancia_km.toFixed(1)} km de ti
          </p>
        )}
      </div>
    </button>
  );
}
