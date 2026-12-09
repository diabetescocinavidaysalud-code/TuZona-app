import { Check, MapPin, Globe } from 'lucide-react';
import { LOCALIDADES, type Localidad, isNacional } from '@/lib/localidad';

export default function LocationPicker({
  current,
  onSelect,
  onClose,
}: {
  current: Localidad | null;
  onSelect: (l: Localidad) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-float sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200 sm:hidden" />
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <MapPin size={20} className="text-brand-600" /> ¿Dónde estás buscando?
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Elegimos tu zona para mostrarte primero productos y servicios cerca de ti. Puedes cambiarla cuando quieras.
        </p>

        <div className="mt-4 space-y-2">
          {LOCALIDADES.map((l) => {
            const active = current === l;
            const nacional = isNacional(l);
            return (
              <button
                key={l}
                onClick={() => onSelect(l)}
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
                <span className="flex-1 text-sm font-bold text-slate-800">{l}</span>
                {active && <Check size={18} className="text-brand-600" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
