import { useMemo, useState } from 'react';
import { Check, Globe, MapPin, Search } from 'lucide-react';
import { type Localidad } from '@/lib/localidad';
import { NACIONAL, searchZones } from '@/lib/venezuela';

export default function LocationPicker({
  current,
  onSelect,
  onClose,
}: {
  current: Localidad | null;
  onSelect: (l: Localidad) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchZones(query), [query]);

  const options: { label: Localidad; nacional: boolean }[] = [
    ...(query.trim() === '' ? [{ label: NACIONAL, nacional: true }] : []),
    ...results.map((r) => ({ label: r.label, nacional: false })),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center" onClick={onClose}>
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl bg-white p-5 shadow-float sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 shrink-0 rounded-full bg-slate-200 sm:hidden" />
        <h2 className="flex shrink-0 items-center gap-2 text-lg font-extrabold text-slate-900">
          <MapPin size={20} className="text-brand-600" /> ¿Dónde estás buscando?
        </h2>
        <p className="mt-1 shrink-0 text-sm text-slate-500">
          Busca tu estado o municipio de Venezuela. Puedes cambiarla cuando quieras.
        </p>

        <div className="mt-3 flex shrink-0 items-center gap-2 rounded-full bg-slate-100 px-4 py-2.5">
          <Search size={17} className="text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ej. Aragua, San Sebastián, Charallave…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="mt-3 space-y-2 overflow-y-auto pb-1">
          {options.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-400">
              No encontramos esa zona. Prueba con otro nombre.
            </p>
          )}
          {options.map(({ label, nacional }) => {
            const active = current === label;
            return (
              <button
                key={label}
                onClick={() => onSelect(label)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors active:scale-[0.99] ${
                  active ? 'border-brand-500 bg-brand-50' : 'border-slate-200 bg-white'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    nacional ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {nacional ? <Globe size={17} /> : <MapPin size={17} />}
                </span>
                <span className="flex-1 text-sm font-bold text-slate-800">
                  {nacional ? (
                    label
                  ) : (
                    <>
                      <span className="block">{label.includes(', ') ? label.split(', ')[0] : label}</span>
                      {label.includes(', ') && (
                        <span className="block text-xs font-semibold text-slate-500">Estado {label.split(', ')[1]}</span>
                      )}
                    </>
                  )}
                </span>
                {active && <Check size={18} className="text-brand-600" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
