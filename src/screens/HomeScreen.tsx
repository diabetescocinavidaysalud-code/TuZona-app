import { useEffect, useRef, useState } from 'react';
import { MapPin, Search, SlidersHorizontal, Globe, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { CATEGORIES, type Category, type Scope } from '@/lib/types';
import { isNacional, type Localidad } from '@/lib/localidad';
import { zonaMatch } from '@/lib/venezuela';
import { useProductos, useStories } from '@/lib/hooks';
import ListingCard from '@/components/ListingCard';

const categoryIcons: Record<Category, string> = {
  'Comida Rápida': '🍔',
  Vehículos: '🚗',
  Inmuebles: '🏠',
  'Accesorios para Vehículos': '🛞',
  Repuestos: '🔧',
  Tecnología: '📱',
  Computación: '💻',
  Gaming: '🎮',
  Electrodomésticos: '🧺',
  Hogar: '🛋️',
  Moda: '👗',
  Ropa: '👕',
  'Salud/Belleza': '💄',
  Supermercado: '🛒',
  'Herramientas y Construcción': '🔨',
  Agro: '🌱',
  Oficina: '🗂️',
  Papelería: '✏️',
  Bebés: '🍼',
  'Instrumentos Musicales': '🎸',
  Servicios: '🛠️',
  Usados: '📦',
  Animales: '🐾',
  Fitness: '💪',
  Educación: '📚',
  'Otras Categorías': '✨',
};

export default function HomeScreen({
  onOpenListing,
  localidad,
}: {
  onOpenListing: (id: string) => void;
  localidad: Localidad;
}) {
  const [scope, setScope] = useState<Scope>(isNacional(localidad) ? 'nacional' : 'local');
  const [categoria, setCategoria] = useState<Category | null>(null);
  const [search, setSearch] = useState('');
  const [catQuery, setCatQuery] = useState('');
  const [maxDistance, setMaxDistance] = useState(50);
  const [showDistance, setShowDistance] = useState(false);
  const catScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setScope(isNacional(localidad) ? 'nacional' : 'local');
  }, [localidad]);

  const stories = useStories();
  const { productos, loading, error } = useProductos(scope, categoria, search);

  const scrollCategories = (dir: 'left' | 'right') => {
    if (!catScrollRef.current) return;
    const offset = dir === 'left' ? -260 : 260;
    catScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const visible = productos.filter((p) => {
    if (p.publicado === false) return false;
    if (p.distancia_km != null && p.distancia_km > maxDistance) return false;
    if (scope === 'local' && !isNacional(localidad)) {
      const zonaVendedor = p.perfiles?.localidad;
      if (!zonaVendedor || !zonaMatch(localidad, zonaVendedor)) return false;
    }
    return true;
  });

  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const filteredCategories = CATEGORIES.filter((c) => norm(c).includes(norm(catQuery.trim())));

  return (
    <div className="pb-4">
      <div className="sticky top-0 z-20 bg-slate-100/95 px-4 pb-2 pt-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="flex flex-1 rounded-full bg-white p-1 shadow-card">
            <button
              onClick={() => setScope('local')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-colors ${
                scope === 'local' ? 'bg-brand-500 text-white' : 'text-slate-500'
              }`}
            >
              <MapPin size={14} /> {isNacional(localidad) ? 'Mi Zona' : localidad}
            </button>
            <button
              onClick={() => setScope('nacional')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-colors ${
                scope === 'nacional' ? 'bg-brand-500 text-white' : 'text-slate-500'
              }`}
            >
              <Globe size={14} /> Todo el País
            </button>
          </div>
          <button
            onClick={() => setShowDistance((v) => !v)}
            className={`rounded-full bg-white p-2.5 shadow-card ${showDistance ? 'text-brand-600' : 'text-slate-500'}`}
            aria-label="Filtro de distancia"
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>

        <div className="mt-2 flex items-center gap-2 rounded-full bg-white px-4 py-2.5 shadow-card">
          <Search size={18} className="text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar productos, tiendas o servicios en todo TuZona…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="text-xs font-bold text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          )}
        </div>

        {showDistance && (
          <div className="mt-2 animate-pop-in rounded-2xl bg-white p-4 shadow-card">
            <div className="flex justify-between text-xs font-semibold text-slate-600">
              <span>Distancia máxima</span>
              <span className="text-brand-600">{maxDistance} km</span>
            </div>
            <input
              type="range"
              min={1}
              max={50}
              value={maxDistance}
              onChange={(e) => setMaxDistance(Number(e.target.value))}
              className="mt-2 w-full accent-brand-500"
            />
          </div>
        )}
      </div>

      {stories.length > 0 && (
        <div className="px-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-1 text-sm font-bold text-slate-800">
              <Sparkles size={14} className="text-brand-500" /> Historias y videos destacados
            </h2>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {stories.map((s) => (
              <button key={s.id} className="shrink-0 text-center transition-transform active:scale-95">
                <div className="rounded-full bg-gradient-to-tr from-brand-500 to-emerald-500 p-[3px]">
                  <img
                    src={s.image_url}
                    alt={s.label}
                    className="h-16 w-16 rounded-full border-2 border-white object-cover"
                  />
                </div>
                <p className="mt-1 w-16 truncate text-[11px] font-medium text-slate-600">{s.label}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 px-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="shrink-0 text-sm font-bold text-slate-800">Categorías</h2>
          <div className="flex flex-1 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-card">
            <Search size={13} className="shrink-0 text-slate-400" />
            <input
              value={catQuery}
              onChange={(e) => setCatQuery(e.target.value)}
              placeholder="Buscar categoría…"
              className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
            />
            {catQuery && (
              <button
                onClick={() => setCatQuery('')}
                className="text-[11px] font-bold text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            )}
          </div>
          <div className="hidden items-center gap-1 md:flex">
            <button
              onClick={() => scrollCategories('left')}
              className="rounded-full bg-white p-1.5 text-slate-600 shadow-card transition hover:bg-emerald-50 hover:text-emerald-600"
              aria-label="Desplazar categorías a la izquierda"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => scrollCategories('right')}
              className="rounded-full bg-white p-1.5 text-slate-600 shadow-card transition hover:bg-emerald-50 hover:text-emerald-600"
              aria-label="Desplazar categorías a la derecha"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => { setCategoria(null); setCatQuery(''); }}
            className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition-colors ${
              categoria === null
                ? 'bg-brand-500 text-white shadow-sm'
                : 'bg-white text-slate-700 shadow-card hover:bg-slate-50'
            }`}
          >
            🌐 Todas / General
          </button>

          <div
            ref={catScrollRef}
            className="no-scrollbar flex flex-1 gap-2 overflow-x-auto scroll-smooth pb-1"
          >
            {filteredCategories.length === 0 ? (
              <span className="py-2 text-xs text-slate-400">Sin coincidencias</span>
            ) : (
              filteredCategories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategoria(categoria === c ? null : c)}
                  className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                    categoria === c ? 'bg-emerald-500 text-white' : 'bg-white text-slate-600 shadow-card'
                  }`}
                >
                  {categoryIcons[c]} {c}
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 px-4">
        <h2 className="mb-2 text-sm font-bold text-slate-800">
          {categoria ?? (scope === 'local' ? `Todas las categorías · ${localidad}` : 'Todas las categorías · Todo el país')}
          <span className="ml-2 font-medium text-slate-400">{visible.length} resultados</span>
        </h2>
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            No hay productos con estos filtros. Prueba otra categoría o cambia el alcance.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {visible.map((p) => (
              <ListingCard key={p.id} listing={p} onClick={() => onOpenListing(p.id)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
