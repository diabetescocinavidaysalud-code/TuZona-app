import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatPrice } from '@/lib/format';
import type { ProductoConVendedor } from '@/lib/types';
import { Stars } from '@/components/Badges';

const medalColors = ['text-amber-500', 'text-slate-400', 'text-amber-700'];

export default function TopScreen({ onOpenListing }: { onOpenListing: (id: string) => void }) {
  const [top, setTop] = useState<ProductoConVendedor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('productos')
      .select('*, perfiles(*)')
      .order('vistas', { ascending: false })
      .limit(10)
      .then(({ data }) => {
        setTop((data ?? []) as unknown as ProductoConVendedor[]);
        setLoading(false);
      });
  }, []);

  return (
    <div className="px-4 pb-4 pt-4">
      <div className="mb-4 flex items-center gap-2">
        <Trophy className="text-amber-500" size={22} />
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">Top semanal</h1>
          <p className="text-xs text-slate-500">Lo más vendido y solicitado en tu zona</p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {top.map((l, i) => (
            <button
              key={l.id}
              onClick={() => onOpenListing(l.id)}
              className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-card active:scale-[0.98] transition-transform"
            >
              <span className={`w-6 text-center text-xl font-extrabold ${medalColors[i] ?? 'text-slate-300'}`}>
                {i + 1}
              </span>
              <img
                src={l.fotos[0]}
                alt={l.titulo}
                className="h-16 w-16 rounded-xl object-cover"
                loading="lazy"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">{l.titulo}</p>
                <p className="text-sm font-extrabold text-brand-600">{formatPrice(l.precio, l.moneda)}</p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <Stars rating={l.calificacion} size={12} />
                  <span className="text-[11px] text-slate-400">
                    {l.calificacion.toFixed(1)} ({l.num_resenas} reseñas)
                  </span>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[11px] font-semibold text-slate-400">{l.vistas}</p>
                <p className="text-[10px] text-slate-400">vistas</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
