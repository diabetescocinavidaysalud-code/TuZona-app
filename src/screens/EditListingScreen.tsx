import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Images, Loader2, X } from 'lucide-react';
import { compressImage } from '@/lib/image';
import { supabase } from '@/lib/supabase';
import type { Moneda, ProductoConVendedor } from '@/lib/types';

const MAX_PHOTOS = 10;
const MONEDAS: Moneda[] = ['Bs', '$'];

export default function EditListingScreen({
  listing,
  onDone,
  onCancel,
}: {
  listing: ProductoConVendedor;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(listing.titulo);
  const [price, setPrice] = useState(String(listing.precio));
  const [moneda, setMoneda] = useState<Moneda>(listing.moneda ?? 'Bs');
  const [description, setDescription] = useState(listing.descripcion ?? '');
  const [photos, setPhotos] = useState<string[]>(listing.fotos);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      setError(`Máximo ${MAX_PHOTOS} fotos por anuncio.`);
      return;
    }
    const all = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (all.length === 0) return;
    setError(null);
    setProcessing(true);
    try {
      const compressed: string[] = [];
      for (const file of all.slice(0, room)) {
        compressed.push(await compressImage(file));
      }
      setPhotos((p) => [...p, ...compressed]);
    } catch {
      setError('No se pudo procesar una de las fotos. Intenta de nuevo.');
    } finally {
      setProcessing(false);
    }
  }

  async function save() {
    if (!title.trim()) {
      setError('El título no puede quedar vacío.');
      return;
    }
    if (photos.length === 0) {
      setError('El anuncio necesita al menos una foto.');
      return;
    }
    setSaving(true);
    setError(null);
    const { error: err } = await supabase
      .from('productos')
      .update({
        titulo: title.trim(),
        precio: Number(price) || 0,
        moneda,
        descripcion: description.trim() || null,
        fotos: photos,
      })
      .eq('id', listing.id);
    setSaving(false);
    if (err) {
      setError('No se pudo guardar el anuncio. Intenta de nuevo.');
      return;
    }
    onDone();
  }

  return (
    <div className="px-4 pb-6 pt-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">Editar publicación</h1>
          <p className="text-xs text-slate-500">Corrige el título, precio, descripción o fotos</p>
        </div>
        <button onClick={onCancel} className="rounded-full bg-slate-100 p-2 text-slate-500" aria-label="Cerrar">
          <X size={16} />
        </button>
      </div>

      <section className="mt-4 rounded-2xl bg-white p-4 shadow-card">
        <p className="text-sm font-bold text-slate-800">Fotos ({photos.length}/{MAX_PHOTOS})</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={() => cameraInputRef.current?.click()}
            disabled={processing}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white active:scale-[0.98] disabled:opacity-50"
          >
            <Camera size={16} /> Tomar Foto
          </button>
          <button
            onClick={() => galleryInputRef.current?.click()}
            disabled={processing}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-700 active:scale-[0.98] disabled:opacity-50"
          >
            <Images size={16} /> Galería
          </button>
        </div>
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        {processing && (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-brand-600">
            <Loader2 size={13} className="animate-spin" /> Comprimiendo fotos…
          </p>
        )}
        {photos.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {photos.map((p, i) => (
              <div key={i} className="relative">
                <img src={p} alt="" className="h-16 w-16 rounded-xl object-cover" />
                <button
                  onClick={() => setPhotos(photos.filter((_, j) => j !== i))}
                  className="absolute -right-1.5 -top-1.5 rounded-full bg-red-500 p-1 text-white"
                  aria-label="Quitar foto"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-4 rounded-2xl bg-white p-4 shadow-card">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título"
          className="w-full rounded-xl bg-slate-100 px-3 py-2.5 text-sm outline-none"
        />
        <div className="mt-2 flex items-center gap-2 rounded-xl bg-slate-100 px-3">
          <div className="flex rounded-full bg-white p-0.5 shadow-sm">
            {MONEDAS.map((m) => (
              <button
                key={m}
                onClick={() => setMoneda(m)}
                className={`rounded-full px-2.5 py-1 text-xs font-extrabold transition-colors ${
                  moneda === m ? 'bg-brand-500 text-white' : 'text-slate-400'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <input
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ''))}
            placeholder={moneda === 'Bs' ? 'Precio en bolívares' : 'Precio en dólares'}
            inputMode="decimal"
            className="w-full bg-transparent py-2.5 text-sm outline-none"
          />
        </div>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descripción del anuncio"
          rows={4}
          className="mt-2 w-full resize-none rounded-xl bg-slate-100 px-3 py-2.5 text-sm outline-none"
        />
      </section>

      {error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      <button
        onClick={save}
        disabled={saving}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 py-4 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-60"
      >
        {saving ? 'Guardando…' : <><CheckCircle2 size={18} /> Guardar cambios</>}
      </button>
    </div>
  );
}
