import { useState } from 'react';
import { Camera, CheckCircle2, Clock, Info, Trash2, X } from 'lucide-react';
import { CATEGORIES, CONDITIONS, PAYMENT_METHODS, type Scope } from '@/lib/types';
import { supabase } from '@/lib/supabase';

const MAX_PHOTOS = 4;

export default function PublishScreen({ onDone }: { onDone: () => void }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [price, setPrice] = useState('');
  const [scope, setScope] = useState<Scope>('local');
  const [payments, setPayments] = useState<string[]>([]);
  const [schedule, setSchedule] = useState('');
  const [delivery, setDelivery] = useState(false);
  const [deliveryCost, setDeliveryCost] = useState('');
  const [commission, setCommission] = useState<0 | 5 | 10>(0);
  const [challengeOn, setChallengeOn] = useState(false);
  const [challengeGoal, setChallengeGoal] = useState<3 | 5>(3);
  const [challengePrize, setChallengePrize] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoUrl, setPhotoUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFood = condition === 'Comida del día';

  function togglePayment(m: string) {
    setPayments((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]));
  }

  function addPhoto() {
    const url = photoUrl.trim();
    if (!url) return;
    if (photos.length >= MAX_PHOTOS) {
      setError(`Máximo ${MAX_PHOTOS} fotos por anuncio.`);
      return;
    }
    setPhotos((p) => [...p, url]);
    setPhotoUrl('');
    setError(null);
  }

  async function submit() {
    if (!title.trim() || !category || !condition) {
      setError('Completa el título, la categoría y el estado.');
      return;
    }
    setSaving(true);
    setError(null);
    const hours = isFood ? 24 : 15 * 24;
    const { data: newListing, error: err } = await supabase
      .from('listings')
      .insert({
      title: title.trim(),
      description: null,
      category,
      condition,
      price: Number(price) || 0,
      scope,
      payment_methods: payments,
      schedule: schedule.trim() || null,
      delivery,
      delivery_cost: Number(deliveryCost) || 0,
      affiliate_commission: commission,
      challenge_goal: challengeOn ? challengeGoal : null,
      challenge_prize: challengeOn ? challengePrize.trim() || 'Producto gratis' : null,
      photos,
      featured: false,
      online: true,
      distance_km: scope === 'local' ? 1.0 : null,
      expires_at: new Date(Date.now() + hours * 3_600_000).toISOString(),
      seller_id: '11111111-1111-1111-1111-111111111111',
    })
      .select('id')
      .single();
    setSaving(false);
    if (err || !newListing) {
      setError('No se pudo publicar el anuncio. Intenta de nuevo.');
      return;
    }
    if (challengeOn) {
      await supabase.from('listing_challenges').insert({
        listing_id: newListing.id,
        seller_id: '11111111-1111-1111-1111-111111111111',
        goal: challengeGoal,
        buyers: 0,
        prize: challengePrize.trim() || 'Producto gratis',
      });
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
          <Info size={12} /> Máximo {MAX_PHOTOS} fotos y 1 video de 15 segundos
        </p>
        <div className="mt-3 flex gap-2">
          <input
            value={photoUrl}
            onChange={(e) => setPhotoUrl(e.target.value)}
            placeholder="Pega el enlace de una foto…"
            className="flex-1 rounded-xl bg-slate-100 px-3 py-2 text-sm outline-none"
          />
          <button
            onClick={addPhoto}
            className="rounded-xl bg-slate-900 px-3 text-white active:scale-95"
            aria-label="Agregar foto"
          >
            <Camera size={18} />
          </button>
        </div>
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
        <p className="text-sm font-bold text-slate-800">3. Opciones extra</p>
        <label className="mt-3 flex items-center justify-between">
          <span className="text-sm text-slate-700">Ofrezco delivery</span>
          <button
            onClick={() => setDelivery(!delivery)}
            className={`h-6 w-11 rounded-full transition-colors ${delivery ? 'bg-emerald-500' : 'bg-slate-300'}`}
            aria-label="Delivery"
          >
            <span className={`block h-5 w-5 rounded-full bg-white transition-transform ${delivery ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </label>
        {delivery && (
          <input
            value={deliveryCost}
            onChange={(e) => setDeliveryCost(e.target.value.replace(/[^0-9.]/g, ''))}
            placeholder="Costo de delivery (Bs)"
            inputMode="decimal"
            className="mt-2 w-full rounded-xl bg-slate-100 px-3 py-2.5 text-sm outline-none"
          />
        )}
        <label className="mt-3 flex items-center justify-between">
          <span className="text-sm text-slate-700">
            Comisión para recomendadores
            <span className="block text-[11px] text-slate-400">Gana quien comparta tu enlace y concrete una venta</span>
          </span>
        </label>
        <div className="mt-2 flex gap-2">
          {([0, 5, 10] as const).map((p) => (
            <button
              key={p}
              onClick={() => setCommission(p)}
              className={`flex-1 rounded-full py-2 text-xs font-bold transition-colors ${
                commission === p ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {p === 0 ? 'Sin comisión' : `${p}%`}
            </button>
          ))}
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
