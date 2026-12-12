import { useRef, useState } from 'react';
import { Camera, CheckCircle2, Clock, Images, Info, Loader2, X } from 'lucide-react';
import {
  CATEGORIES,
  CONDITIONS,
  PAYMENT_METHODS,
  type CommissionType,
  type DeliveryType,
  type Scope,
} from '@/lib/types';
import { supabase } from '@/lib/supabase';

const MAX_PHOTOS = 10;
const MAX_DIMENSION = 1280;
const JPEG_QUALITY = 0.72;

async function compressImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('No se pudo leer la foto'));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Foto inválida'));
    image.src = dataUrl;
  });
  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}

const DELIVERY_OPTIONS: { id: DeliveryType; label: string; detail: string }[] = [
  { id: 'sin_delivery', label: 'Sin delivery (Retiro personal)', detail: 'El comprador retira directamente contigo.' },
  { id: 'propio', label: 'Delivery Propio', detail: 'Tú coordinas y realizas la entrega.' },
  { id: 'externo_tuzona', label: 'Delivery Externo TuZona (Mototaxis)', detail: 'Tu pedido alerta a repartidores conectados en la zona.' },
];

export default function PublishScreen({ onDone }: { onDone: () => void }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [price, setPrice] = useState('');
  const [scope, setScope] = useState<Scope>('local');
  const [payments, setPayments] = useState<string[]>([]);
  const [schedule, setSchedule] = useState('');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('sin_delivery');
  const [deliveryCost, setDeliveryCost] = useState('');
  const [commissionType, setCommissionType] = useState<CommissionType>('porcentaje');
  const [commissionValue, setCommissionValue] = useState('0');
  const [challengeOn, setChallengeOn] = useState(false);
  const [challengeGoal, setChallengeGoal] = useState<3 | 5>(3);
  const [challengePrize, setChallengePrize] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const isFood = condition === 'Comida del día';

  function togglePayment(m: string) {
    setPayments((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]));
  }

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
      if (all.length > room) setError(`Solo se agregaron ${room} fotos: el máximo es ${MAX_PHOTOS} por anuncio.`);
    } catch {
      setError('No se pudo procesar una de las fotos. Intenta de nuevo.');
    } finally {
      setProcessing(false);
    }
  }

  async function submit() {
    if (!title.trim() || !category || !condition) {
      setError('Completa el título, la categoría y el estado.');
      return;
    }
    setSaving(true);
    setError(null);
    const hours = isFood ? 24 : 15 * 24;
    const commissionAmount = Number(commissionValue) || 0;
    const { data: newListing, error: err } = await supabase
      .from('productos')
      .insert({
      titulo: title.trim(),
      descripcion: null,
      categoria: category,
      estado: condition,
      precio: Number(price) || 0,
      alcance: scope,
      metodos_pago: payments,
      horario: schedule.trim() || null,
      delivery: deliveryType !== 'sin_delivery',
      delivery_costo: deliveryType === 'sin_delivery' ? 0 : Number(deliveryCost) || 0,
      tipo_delivery: deliveryType,
      comision: commissionType === 'porcentaje' ? commissionAmount : 0,
      comision_tipo: commissionType,
      comision_valor: commissionAmount,
      reto_meta: challengeOn ? challengeGoal : null,
      reto_premio: challengeOn ? challengePrize.trim() || 'Producto gratis' : null,
      fotos: photos,
      destacado: false,
      en_linea: true,
      distancia_km: scope === 'local' ? 1.0 : null,
      expira_en: new Date(Date.now() + hours * 3_600_000).toISOString(),
    })
      .select('id')
      .single();
    setSaving(false);
    if (err || !newListing) {
      setError('No se pudo publicar el anuncio. Intenta de nuevo.');
      return;
    }
    onDone();
  }

  return (
    <div className="px-4 pb-6 pt-4">
      <h1 className="text-lg font-extrabold text-slate-900">Publicar anuncio</h1>
      <p className="text-xs text-slate-500">Completa los pasos para vender más rápido</p>

      {/* Fotos */}
      <section className="mt-4 rounded-2xl bg-white p-4 shadow-card">
        <p className="text-sm font-bold text-slate-800">Fotos ({photos.length}/{MAX_PHOTOS})</p>
        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
          <Info size={12} /> Hasta {MAX_PHOTOS} fotos. Se comprimen solas para cargar rápido.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={() => cameraInputRef.current?.click()}
            disabled={processing}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white active:scale-[0.98] disabled:opacity-50"
          >
            <Camera size={16} /> Tomar Foto con Cámara
          </button>
          <button
            onClick={() => galleryInputRef.current?.click()}
            disabled={processing}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-700 active:scale-[0.98] disabled:opacity-50"
          >
            <Images size={16} /> Subir desde Galería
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

      {/* Datos principales */}
      <section className="mt-4 rounded-2xl bg-white p-4 shadow-card">
        <p className="text-sm font-bold text-slate-800">1. Datos del anuncio</p>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título (ej. Hamburguesas dobles a domicilio)"
          className="mt-3 w-full rounded-xl bg-slate-100 px-3 py-2.5 text-sm outline-none"
        />
        <p className="mt-3 text-xs font-semibold text-slate-500">Categoría</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                category === c ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs font-semibold text-slate-500">Estado</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {CONDITIONS.map((c) => (
            <button
              key={c}
              onClick={() => setCondition(c)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                condition === c ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-100 px-3">
          <span className="text-sm font-semibold text-slate-500">Bs</span>
          <input
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ''))}
            placeholder="Precio"
            inputMode="decimal"
            className="w-full bg-transparent py-2.5 text-sm outline-none"
          />
        </div>
      </section>

      {/* Alcance y pagos */}
      <section className="mt-4 rounded-2xl bg-white p-4 shadow-card">
        <p className="text-sm font-bold text-slate-800">2. Alcance y pagos</p>
        <div className="mt-3 flex rounded-full bg-slate-100 p-1">
          <button
            onClick={() => setScope('local')}
            className={`flex-1 rounded-full py-2 text-xs font-bold ${scope === 'local' ? 'bg-brand-500 text-white' : 'text-slate-500'}`}
          >
            Local (San Sebastián)
          </button>
          <button
            onClick={() => setScope('nacional')}
            className={`flex-1 rounded-full py-2 text-xs font-bold ${scope === 'nacional' ? 'bg-brand-500 text-white' : 'text-slate-500'}`}
          >
            Nacional
          </button>
        </div>
        <p className="mt-3 text-xs font-semibold text-slate-500">Métodos de pago aceptados</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {PAYMENT_METHODS.map((m) => (
            <button
              key={m}
              onClick={() => togglePayment(m)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                payments.includes(m) ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <input
          value={schedule}
          onChange={(e) => setSchedule(e.target.value)}
          placeholder="Horario de atención (ej. Lun a Dom 9:00 - 18:00)"
          className="mt-3 w-full rounded-xl bg-slate-100 px-3 py-2.5 text-sm outline-none"
        />
      </section>

      {/* Delivery y comisión */}
      <section className="mt-4 rounded-2xl bg-white p-4 shadow-card">
        <p className="text-sm font-bold text-slate-800">3. Delivery y comisión</p>
        <p className="mt-3 text-xs font-semibold text-slate-500">Tipo de delivery</p>
        <div className="mt-2 space-y-2">
          {DELIVERY_OPTIONS.map((option) => (
            <button
              key={option.id}
              onClick={() => setDeliveryType(option.id)}
              className={`w-full rounded-2xl border p-3 text-left transition-colors ${
                deliveryType === option.id ? 'border-brand-500 bg-orange-50' : 'border-slate-200 bg-white'
              }`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className={`text-xs font-extrabold ${deliveryType === option.id ? 'text-brand-700' : 'text-slate-700'}`}>
                  {option.label}
                </span>
                <span className={`h-3 w-3 rounded-full border-2 ${deliveryType === option.id ? 'border-brand-500 bg-brand-500' : 'border-slate-300'}`} />
              </span>
              <span className="mt-1 block text-[11px] leading-5 text-slate-500">{option.detail}</span>
            </button>
          ))}
        </div>
        {deliveryType !== 'sin_delivery' && (
          <input
            value={deliveryCost}
            onChange={(e) => setDeliveryCost(e.target.value.replace(/[^0-9.]/g, ''))}
            placeholder={deliveryType === 'propio' ? 'Costo de delivery propio (Bs)' : 'Costo estimado de mototaxi (Bs)'}
            inputMode="decimal"
            className="mt-3 w-full rounded-xl bg-slate-100 px-3 py-2.5 text-sm outline-none"
          />
        )}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="text-xs font-semibold text-slate-500">Comisión para afiliados</p>
          <p className="mt-1 text-[11px] leading-5 text-slate-400">Ofrece un porcentaje o un bono fijo por cada venta confirmada.</p>
          <div className="mt-2 flex rounded-full bg-slate-100 p-1">
            {([['porcentaje', 'Porcentaje'], ['bono', 'Bono fijo']] as const).map(([type, label]) => (
              <button
                key={type}
                onClick={() => setCommissionType(type)}
                className={`flex-1 rounded-full py-2 text-xs font-bold transition-colors ${commissionType === type ? 'bg-amber-500 text-white' : 'text-slate-500'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2 rounded-xl bg-slate-100 px-3">
            <span className="text-sm font-semibold text-slate-500">{commissionType === 'porcentaje' ? '%' : 'Bs'}</span>
            <input
              value={commissionValue}
              onChange={(e) => setCommissionValue(e.target.value.replace(/[^0-9.]/g, ''))}
              placeholder={commissionType === 'porcentaje' ? 'Ej. 15' : 'Ej. 100'}
              inputMode="decimal"
              className="w-full bg-transparent py-2.5 text-sm outline-none"
            />
          </div>
          <p className="mt-2 text-xs font-bold text-amber-700">
            {Number(commissionValue) > 0
              ? commissionType === 'porcentaje'
                ? `${commissionValue}% por venta`
                : `${formatCommissionBonus(commissionValue)} por venta`
              : 'Sin comisión para afiliados'}
          </p>
        </div>

        <label className="mt-4 flex items-center justify-between">
          <span className="text-sm text-slate-700">
            Meta de Clientes (reto)
            <span className="block text-[11px] text-slate-400">Premio cuando compren 3 o 5 clientes</span>
          </span>
          <button
            onClick={() => setChallengeOn(!challengeOn)}
            className={`h-6 w-11 rounded-full transition-colors ${challengeOn ? 'bg-amber-500' : 'bg-slate-300'}`}
            aria-label="Meta de clientes"
          >
            <span className={`block h-5 w-5 rounded-full bg-white transition-transform ${challengeOn ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </label>
        {challengeOn && (
          <div className="mt-2 animate-pop-in">
            <div className="flex gap-2">
              {([3, 5] as const).map((g) => (
                <button
                  key={g}
                  onClick={() => setChallengeGoal(g)}
                  className={`flex-1 rounded-full py-2 text-xs font-bold transition-colors ${
                    challengeGoal === g ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {g} clientes compren
                </button>
              ))}
            </div>
            <input
              value={challengePrize}
              onChange={(e) => setChallengePrize(e.target.value)}
              placeholder="Premio (ej. Bs 200 de bono o 1 combo gratis)"
              className="mt-2 w-full rounded-xl bg-slate-100 px-3 py-2.5 text-sm outline-none"
            />
          </div>
        )}
      </section>

      {/* Aviso de caducidad */}
      <div className="mt-4 flex items-start gap-2 rounded-2xl bg-amber-50 p-4 text-xs text-amber-800">
        <Clock size={16} className="mt-0.5 shrink-0" />
        <p>
          Tu anuncio caducará automáticamente: <b>24 horas</b> para comida del día,{' '}
          <b>15 días</b> para artículos y servicios. Las comisiones y premios de retos se pagan
          solo con compras confirmadas por ti al entregar.
        </p>
      </div>

      {error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      <button
        onClick={submit}
        disabled={saving}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 py-4 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-60"
      >
        {saving ? 'Publicando…' : <><CheckCircle2 size={18} /> Publicar anuncio</>}
      </button>
    </div>
  );
}

function formatCommissionBonus(value: string): string {
  return `Bs ${Number(value).toLocaleString('es-VE', { maximumFractionDigits: 2 })}`;
}
