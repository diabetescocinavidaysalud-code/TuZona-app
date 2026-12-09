import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Camera,
  Clock,
  Copy,
  Flame,
  RefreshCw,
  Share2,
  ShieldCheck,
  Star,
  TrendingUp,
} from 'lucide-react';
import { useMyProfile } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { daysUntil } from '@/lib/format';
import CourierPanel from '@/components/CourierPanel';
import EarningsPanel from '@/components/EarningsPanel';
import type { ListingWithSeller } from '@/lib/types';

export default function ProfileScreen({ onOpenListing }: { onOpenListing: (id: string) => void }) {
  const me = useMyProfile();
  const [mine, setMine] = useState<ListingWithSeller[]>([]);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [renewed, setRenewed] = useState<string | null>(null);
  const [featured, setFeatured] = useState<string | null>(null);

  async function loadMine() {
    if (!me) return;
    const { data } = await supabase
      .from('listings')
      .select('*, seller:sellers(*)')
      .eq('seller_id', me.id)
      .order('created_at', { ascending: false });
    setMine((data ?? []) as unknown as ListingWithSeller[]);
  }

  useEffect(() => {
    loadMine();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id]);

  if (!me) {
    return <div className="m-4 h-64 animate-pulse rounded-2xl bg-slate-200" />;
  }

  async function renew(id: string) {
    setRenewed(id);
    const expires = new Date(Date.now() + 15 * 86_400_000).toISOString();
    await supabase.from('listings').update({ expires_at: expires }).eq('id', id);
    loadMine();
  }

  async function feature(id: string) {
    setFeatured(id);
    await supabase.from('listings').update({ featured: true }).eq('id', id);
    loadMine();
  }

  async function submitVerification() {
    setVerifying(true);
    await new Promise((r) => setTimeout(r, 1200));
    setVerified(true);
    setVerifying(false);
  }

  const totalViews = mine.reduce((s, l) => s + l.views, 0);

  return (
    <div className="px-4 pb-4 pt-4">
      {/* Encabezado del perfil */}
      <div className="rounded-2xl bg-white p-4 shadow-card">
        <div className="flex items-center gap-4">
          {me.avatar_url && (
            <img src={me.avatar_url} alt={me.name} className="h-16 w-16 rounded-full object-cover ring-4 ring-brand-100" />
          )}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
              {me.name}
              {(me.verified || verified) && <BadgeCheck size={18} className="text-emerald-600" />}
            </p>
            <p className="text-xs text-slate-500">{me.zone} · Miembro desde 2024</p>
            <div className="mt-1 flex items-center gap-1">
              <Star size={13} className="fill-amber-400 text-amber-400" />
              <span className="text-xs font-bold text-slate-700">{me.rating}</span>
              <span className="text-xs text-slate-400">({me.reviews_count} reseñas)</span>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 py-3">
            <p className="text-lg font-extrabold text-slate-900">{mine.length}</p>
            <p className="text-[11px] text-slate-500">Publicaciones</p>
          </div>
          <div className="rounded-xl bg-slate-50 py-3">
            <p className="text-lg font-extrabold text-slate-900">{totalViews}</p>
            <p className="text-[11px] text-slate-500">Vistas totales</p>
          </div>
          <div className="rounded-xl bg-slate-50 py-3">
            <p className="text-lg font-extrabold text-emerald-600">{mine.filter((l) => l.delivery).length}</p>
            <p className="text-[11px] text-slate-500">Con delivery</p>
          </div>
        </div>
      </div>

      {/* Verificación de identidad */}
      <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
        <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <ShieldCheck size={16} className="text-emerald-600" /> Identidad Verificada
        </p>
        {me.verified || verified ? (
          <p className="mt-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
            Tu identidad está verificada. Los compradores confían más en ti.
          </p>
        ) : (
          <div className="mt-2">
            <p className="text-xs text-slate-500">
              Sube una foto de tu documento de identidad y una selfie para obtener la insignia.
            </p>
            <div className="mt-3 flex gap-2">
              <button className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600">
                <Camera size={14} /> Documento
              </button>
              <button className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600">
                <Camera size={14} /> Selfie
              </button>
            </div>
            <button
              onClick={submitVerification}
              disabled={verifying}
              className="mt-3 w-full rounded-full bg-emerald-500 py-2.5 text-xs font-bold text-white active:scale-[0.99] disabled:opacity-60"
            >
              {verifying ? 'Verificando…' : 'Enviar a verificación'}
            </button>
          </div>
        )}
      </div>

      {/* Mis publicaciones */}
      <div className="mt-4">
        <h2 className="mb-2 text-sm font-bold text-slate-800">Mis Publicaciones</h2>
        {mine.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-400 shadow-card">
            Aún no tienes publicaciones. ¡Publica tu primer anuncio desde la pestaña +
          </p>
        ) : (
          <div className="space-y-3">
            {mine.map((l) => {
              const dLeft = daysUntil(l.expires_at);
              const urgent = dLeft <= 1;
              return (
                <div key={l.id} className="rounded-2xl bg-white p-3 shadow-card">
                  <div className="flex gap-3">
                    <img
                      src={l.photos[0]}
                      alt=""
                      className="h-16 w-16 cursor-pointer rounded-xl object-cover"
                      onClick={() => onOpenListing(l.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900">{l.title}</p>
                      <p className="text-sm font-extrabold text-brand-600">
                        Bs {l.price.toLocaleString('es-VE')}
                      </p>
                      <p className={`mt-0.5 flex items-center gap-1 text-[11px] font-semibold ${urgent ? 'text-red-500' : 'text-slate-400'}`}>
                        <Clock size={11} />
                        {dLeft <= 0 ? 'Caduca hoy' : `Caduca en ${dLeft} ${dLeft === 1 ? 'día' : 'días'}`}
                      </p>
                    </div>
                    {l.featured && (
                      <span className="self-start rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">
                        Destacado
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      onClick={() => renew(l.id)}
                      className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600 active:scale-95"
                    >
                      <RefreshCw size={12} /> {renewed === l.id ? '¡Renovado!' : 'Renovar'}
                    </button>
                    <button
                      onClick={() => feature(l.id)}
                      className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1.5 text-[11px] font-bold text-amber-700 active:scale-95"
                    >
                      <Flame size={12} /> {l.featured ? 'Ya destacado' : 'Destacar anuncio'}
                    </button>
                    <button
                      onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/?ref=${l.id}&aff=5`).catch(() => {})}
                      className="flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1.5 text-[11px] font-bold text-emerald-700 active:scale-95"
                    >
                      {featured === l.id ? <Copy size={12} /> : <Share2 size={12} />}
                      Compartir como afiliado
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Ganancias y premios */}
      <EarningsPanel me={me} />

      {/* Repartidor local */}
      <CourierPanel />

      {/* Métricas */}
      <div className="mt-4 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 p-4 text-white shadow-card">
        <p className="flex items-center gap-2 text-sm font-bold">
          <TrendingUp size={16} /> Rendimiento de tus anuncios
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-white/15 p-3">
            <p className="text-xl font-extrabold">{totalViews}</p>
            <p className="text-[11px] opacity-80">Visitas este mes</p>
          </div>
          <div className="rounded-xl bg-white/15 p-3">
            <p className="text-xl font-extrabold">{mine.filter((l) => l.featured).length}</p>
            <p className="text-[11px] opacity-80">Anuncios destacados</p>
          </div>
        </div>
      </div>
    </div>
  );
}
