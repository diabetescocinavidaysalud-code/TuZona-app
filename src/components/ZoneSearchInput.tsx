import { useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { searchZones } from '@/lib/venezuela';

export default function ZoneSearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (zona: string) => void;
  placeholder?: string;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const results = useMemo(() => searchZones(query), [query]);

  return (
    <div className="relative">
      <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2.5">
        <MapPin size={16} className="shrink-0 text-brand-600" />
        {open ? (
          <>
            <Search size={16} className="shrink-0 text-slate-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Estado o municipio…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
            <button
              onClick={() => setOpen(false)}
              className="shrink-0 text-xs font-bold text-brand-600"
            >
              Cerrar
            </button>
          </>
        ) : (
          <button onClick={() => setOpen(true)} className="w-full text-left text-sm">
            {value ? <span className="font-semibold text-slate-800">{value}</span> : <span className="text-slate-400">{placeholder ?? 'Elige tu zona'}</span>}
          </button>
        )}
      </div>

      {open && results.length > 0 && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 space-y-0.5 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-float">
          {results.map((r) => (
            <button
              key={r.label}
              onClick={() => {
                onChange(r.label);
                setOpen(false);
                setQuery('');
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
            >
              <MapPin size={14} className="shrink-0 text-slate-400" />
              <span>{r.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
