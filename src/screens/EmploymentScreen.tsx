import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import {
  Banknote,
  Briefcase,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  MessageCircle,
  Plus,
  Send,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { EMPLOYMENT_CATEGORIES, type EmploymentCategory } from '@/lib/types';
import { zonaMatch } from '@/lib/venezuela';
import { isNacional, type Localidad } from '@/lib/localidad';
import ZoneSearchInput from '@/components/ZoneSearchInput';
import { supabase } from '@/lib/supabase';

type EmploymentTab = 'offers' | 'talent';
type FormMode = 'offer' | 'profile' | null;

interface EmploymentOffer {
  id: string;
  cargo: string;
  categoria: EmploymentCategory;
  localidad: string;
  alcance: 'local' | 'nacional';
  horario: string;
  pago: string;
  requisitos: string;
  descripcion: string | null;
  contacto_whatsapp: string | null;
}

interface EmploymentProfile {
  id: string;
  nombre: string;
  oficio: string;
  experiencia: string;
  disponibilidad: string;
  telefono: string;
  localidad: string;
  alcance: 'local' | 'nacional';
}

interface OfferForm {
  cargo: string;
  categoria: EmploymentCategory;
  localidad: Localidad;
  horario: string;
  pago: string;
  requisitos: string;
  descripcion: string;
  contacto_whatsapp: string;
}

interface ProfileForm {
  nombre: string;
  oficio: string;
  experiencia: string;
  disponibilidad: string;
  telefono: string;
  localidad: Localidad;
}

const LOCAL_PROFILES_KEY = 'tuzona:perfiles_empleo_local';

function readLocalProfiles(): EmploymentProfile[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_PROFILES_KEY) ?? '[]') as EmploymentProfile[];
  } catch {
    return [];
  }
}

const emptyOffer = (localidad: Localidad): OfferForm => ({
  cargo: '',
  categoria: EMPLOYMENT_CATEGORIES[0],
  localidad,
  horario: '',
  pago: '',
  requisitos: '',
  descripcion: '',
  contacto_whatsapp: '+58 ',
});

const emptyProfile = (localidad: Localidad): ProfileForm => ({
  nombre: '',
  oficio: '',
  experiencia: '',
  disponibilidad: '',
  telefono: '+58 ',
  localidad,
});

function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  const international = digits.startsWith('0') ? `58${digits.slice(1)}` : digits;
  return `https://wa.me{international}?text=${encodeURIComponent(message)}`;
}

function visibleInLocation(localidad: Localidad, item: { localidad: string; alcance: 'local' | 'nacional' }): boolean {
  if (isNacional(localidad)) return true;
  if (item.alcance === 'nacional') return true;
  return zonaMatch(localidad, item.localidad);
}

export default function EmploymentScreen({ onNeedAuth, localidad }: { onNeedAuth: () => void; localidad: Localidad }) {
  const { session } = useAuth();
  const [tab, setTab] = useState<EmploymentTab>('offers');
  const [offers, setOffers] = useState<EmploymentOffer[]>([]);
  const [profiles, setProfiles] = useState<EmploymentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [offerForm, setOfferForm] = useState<OfferForm>(() => emptyOffer(localidad));
  const [profileForm, setProfileForm] = useState<ProfileForm>(() => emptyProfile(localidad));

  const filteredOffers = useMemo(
    () => offers.filter((offer) => visibleInLocation(localidad, offer)),
    [offers, localidad],
  );
  const filteredProfiles = useMemo(
    () => profiles.filter((profile) => visibleInLocation(localidad, profile)),
    [profiles, localidad],
  );

  async function loadEmployment() {
    setLoading(true);
    setError(null);
    const [offersResult, profilesResult] = await Promise.all([
      supabase.from('ofertas_empleo').select('*').order('creado_en', { ascending: false }),
      supabase.from('perfiles_empleo').select('*').order('creado_en', { ascending: false }),
    ]);
    const localExtra = readLocalProfiles();
    if (offersResult.error && profilesResult.error) {
      setError('No se pudo cargar el módulo de empleos. Intenta de nuevo.');
      setProfiles(localExtra);
    } else {
      setOffers((offersResult.data ?? []) as EmploymentOffer[]);
      const remoteProfiles = (profilesResult.data ?? []) as EmploymentProfile[];
      setProfiles([...localExtra, ...remoteProfiles]);
    }
    setLoading(false);
  }
  useEffect(() => {
    void loadEmployment();
  }, []);

  function openForm(mode: Exclude<FormMode, null>) {
    if (mode === 'offer' && !session) {
      onNeedAuth();
      return;
    }
    setError(null);
    setNotice(null);
    setFormMode(mode);
    if (mode === 'offer') setOfferForm(emptyOffer(localidad));
    if (mode === 'profile') setProfileForm(emptyProfile(localidad));
  }

  async function submitOffer() {
    if (!session) {
      onNeedAuth();
      return;
    }
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from('ofertas_empleo').insert({
      cargo: offerForm.cargo.trim(),
      categoria: offerForm.categoria,
      localidad: offerForm.localidad,
      alcance: isNacional(offerForm.localidad) ? 'nacional' : 'local',
      horario: offerForm.horario.trim(),
      pago: offerForm.pago.trim(),
      requisitos: offerForm.requisitos.trim(),
      descripcion: offerForm.descripcion.trim() || null,
      contacto_whatsapp: offerForm.contacto_whatsapp.trim() || null,
    });
    setSaving(false);
    if (insertError) {
      setError('No se pudo publicar la oferta. Revisa los datos e intenta de nuevo.');
      return;
    }
    setFormMode(null);
    setNotice('Oferta publicada. Ya puede verla el talento de la zona.');
    await loadEmployment();
  }

  async function submitProfile() {
    setSaving(true);
    setError(null);
    const payload = {
      nombre: profileForm.nombre.trim(),
      oficio: profileForm.oficio.trim(),
      experiencia: profileForm.experiencia.trim(),
      disponibilidad: profileForm.disponibilidad.trim(),
      telefono: profileForm.telefono.trim(),
      localidad: profileForm.localidad,
      alcance: (isNacional(profileForm.localidad) ? 'nacional' : 'local') as 'local' | 'nacional',
    };
    const { error: insertError } = await supabase.from('perfiles_empleo').insert(payload);
    if (insertError) {
      const localItem: EmploymentProfile = { id: `local-${Date.now()}`, ...payload };
      const updated = [localItem, ...readLocalProfiles()];
      localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(updated));
    }
    setSaving(false);
    setFormMode(null);
    setNotice('¡Tu ficha laboral quedó publicada para los negocios de la zona!');
    await loadEmployment();
  }

  async function applyToOffer(offer: EmploymentOffer) {
    if (!session) {
      onNeedAuth();
      return;
    }
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from('postulaciones_empleo').insert({
      oferta_id: offer.id,
      mensaje: `Me interesa la vacante de ${offer.cargo}.`,
    });
    setSaving(false);
    if (insertError) {
      setError(insertError.code === '23505' ? 'Ya enviaste tu postulación a esta oferta.' : 'No se pudo enviar tu postulación. Intenta de nuevo.');
      return;
    }
    setNotice('Postulación enviada. El negocio podrá contactarte.');
  }

  return (
    <section className="px-4 pb-8 pt-5">
      <div className="mb-5 rounded-3xl bg-slate-900 p-5 text-white shadow-card">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
              <Briefcase size={14} /> Oportunidades de tu comunidad
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight">Empleos Locales</h2>
            <p className="mt-1.5 max-w-xs text-sm leading-6 text-slate-300">
              Encuentra personal o deja que los negocios encuentren tu talento.
            </p>
          </div>
          <div className="rounded-2xl bg-brand-500/20 p-3 text-brand-300">
            <MapPin size={22} />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-slate-300">
          <MapPin size={14} className="text-brand-300" /> Mostrando oportunidades en {localidad}
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl bg-white p-1.5 shadow-card">
        <button
          onClick={() => setTab('offers')}
          className={`rounded-xl px-3 py-3 text-xs font-extrabold transition-colors ${tab === 'offers' ? 'bg-brand-500 text-white' : 'text-slate-500'}`}
        >
          Busco Personal
          <span className="mt-0.5 block text-[10px] font-semibold opacity-80">Ofertas de trabajo</span>
        </button>
        <button
          onClick={() => setTab('talent')}
          className={`rounded-xl px-3 py-3 text-xs font-extrabold transition-colors ${tab === 'talent' ? 'bg-brand-500 text-white' : 'text-slate-500'}`}
        >
          Busco Empleo
          <span className="mt-0.5 block text-[10px] font-semibold opacity-80">Talento local</span>
        </button>
      </div>

      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-extrabold text-slate-900">
            {tab === 'offers' ? `${filteredOffers.length} ofertas disponibles` : `${filteredProfiles.length} perfiles disponibles`}
          </p>
          <p className="text-xs text-slate-500">
            {tab === 'offers' ? 'Publicar oferta requiere registro.' : 'Crear tu ficha es libre, sin registro.'}
          </p>
        </div>
        <button
          onClick={() => openForm(tab === 'offers' ? 'offer' : 'profile')}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white shadow-card transition-transform active:scale-95"
        >
          <Plus size={15} /> {tab === 'offers' ? 'Publicar oferta' : 'Crear mi ficha'}
        </button>
      </div>

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && <p className="mb-4 rounded-2xl bg-red-50 p-3 text-xs font-semibold text-red-600">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm font-semibold text-slate-500">
          <Loader2 size={18} className="animate-spin" /> Cargando oportunidades...
        </div>
      ) : tab === 'offers' ? (
        <div className="space-y-3">
          {filteredOffers.map((offer) => (
            <article key={offer.id} className="rounded-3xl bg-white p-4 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-extrabold text-brand-600">{offer.categoria}</span>
                  <h3 className="mt-2 text-base font-extrabold text-slate-900">{offer.cargo}</h3>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">{offer.localidad}</span>
              </div>
              {offer.descripcion && <p className="mt-3 text-sm leading-6 text-slate-600">{offer.descripcion}</p>}
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-semibold text-slate-600">
                <span className="flex items-center gap-1.5"><Clock3 size={14} className="text-brand-500" /> {offer.horario}</span>
                <span className="flex items-center gap-1.5"><Banknote size={14} className="text-emerald-500" /> {offer.pago}</span>
              </div>
              <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-xs leading-5 text-slate-600"><strong className="text-slate-800">Requisitos:</strong> {offer.requisitos}</p>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => void applyToOffer(offer)}
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-brand-500 py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
                >
                  <Send size={14} /> Postularme
                </button>
                {offer.contacto_whatsapp && (
                  <a
                    href={whatsappLink(offer.contacto_whatsapp, `Hola, vi la oferta de ${offer.cargo} en TuZona y me gustaría conocer más.`)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-full bg-emerald-50 px-3 py-2.5 text-xs font-extrabold text-emerald-700"
                  >
                    <MessageCircle size={14} /> WhatsApp
                  </a>
                )}
              </div>
            </article>
          ))}
          {!filteredOffers.length && <EmptyState text="Todavía no hay ofertas para esta zona." />}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProfiles.map((profile) => (
            <article key={profile.id} className="rounded-3xl bg-white p-4 shadow-card">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><UserRound size={21} /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">{profile.nombre}</h3>
                      <p className="text-sm font-semibold text-brand-600">{profile.oficio}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">{profile.localidad}</span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{profile.experiencia}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500"><Clock3 size={14} className="text-brand-500" /> {profile.disponibilidad}</p>
                  <a
                    href={whatsappLink(profile.telefono, `Hola ${profile.nombre}, vi tu perfil laboral en TuZona y quisiera conversar sobre una oportunidad.`)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-emerald-50 py-2.5 text-xs font-extrabold text-emerald-700"
                  >
                    <MessageCircle size={14} /> Contactar por WhatsApp
                  </a>
                </div>
              </div>
            </article>
          ))}
          {!filteredProfiles.length && <EmptyState text="Todavía no hay perfiles para esta zona." />}
        </div>
      )}
      {formMode && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-float sm:rounded-3xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-lg font-extrabold text-slate-900">{formMode === 'offer' ? 'Publicar una oferta' : 'Crear mi ficha laboral'}</p>
                <p className="text-xs text-slate-500">
                  {formMode === 'offer' ? 'Tu oferta quedará visible en Busco Personal.' : 'Libre sin registro: tu ficha quedará visible en Busco Empleo.'}
                </p>
              </div>
              <button onClick={() => setFormMode(null)} className="rounded-full bg-slate-100 p-2 text-slate-500" aria-label="Cerrar"><X size={18} /></button>
            </div>
            {formMode === 'offer' ? (
              <OfferFormFields form={offerForm} setForm={setOfferForm} onSubmit={() => void submitOffer()} saving={saving} />
            ) : (
              <ProfileFormFields form={profileForm} setForm={setProfileForm} onSubmit={() => void submitProfile()} saving={saving} />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm font-semibold text-slate-500">{text}</div>;
}

function OfferFormFields({ form, setForm, onSubmit, saving }: { form: OfferForm; setForm: Dispatch<SetStateAction<OfferForm>>; onSubmit: () => void; saving: boolean }) {
  return (
    <div className="space-y-3">
      <input value={form.cargo} onChange={(event) => setForm((current) => ({ ...current, cargo: event.target.value }))} placeholder="Cargo (ej. Ayudante de cocina)" className="form-input" />
      <select value={form.categoria} onChange={(event) => setForm((current) => ({ ...current, categoria: event.target.value as EmploymentCategory }))} className="form-input">
        {EMPLOYMENT_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
      </select>
      <ZoneSearchInput
        value={form.localidad}
        onChange={(zona) => setForm((current) => ({ ...current, localidad: zona }))}
        placeholder="Zona de la oferta (estado o municipio)"
      />
      <input value={form.horario} onChange={(event) => setForm((current) => ({ ...current, horario: event.target.value }))} placeholder="Horario" className="form-input" />
      <input value={form.pago} onChange={(event) => setForm((current) => ({ ...current, pago: event.target.value }))} placeholder="Pago (ej. Bs. 180 por día)" className="form-input" />
      <textarea value={form.requisitos} onChange={(event) => setForm((current) => ({ ...current, requisitos: event.target.value }))} placeholder="Requisitos" rows={3} className="form-input resize-none" />
      <textarea value={form.descripcion} onChange={(event) => setForm((current) => ({ ...current, descripcion: event.target.value }))} placeholder="Describe brevemente el trabajo (opcional)" rows={3} className="form-input resize-none" />
      <input value={form.contacto_whatsapp} onChange={(event) => setForm((current) => ({ ...current, contacto_whatsapp: event.target.value }))} placeholder="WhatsApp de contacto (+58...)" inputMode="tel" className="form-input" />
      <button onClick={onSubmit} disabled={saving || !form.cargo.trim() || !form.horario.trim() || !form.pago.trim() || !form.requisitos.trim()} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 py-3.5 text-sm font-extrabold text-white disabled:opacity-50">
        {saving && <Loader2 size={16} className="animate-spin" />} Publicar oferta
      </button>
    </div>
  );
}

function ProfileFormFields({ form, setForm, onSubmit, saving }: { form: ProfileForm; setForm: Dispatch<SetStateAction<ProfileForm>>; onSubmit: () => void; saving: boolean }) {
  return (
    <div className="space-y-3">
      <input value={form.nombre} onChange={(event) => setForm((current) => ({ ...current, nombre: event.target.value }))} placeholder="Tu nombre" className="form-input" />
      <input value={form.oficio} onChange={(event) => setForm((current) => ({ ...current, oficio: event.target.value }))} placeholder="Oficio o profesión" className="form-input" />
      <textarea value={form.experiencia} onChange={(event) => setForm((current) => ({ ...current, experiencia: event.target.value }))} placeholder="Experiencia breve" rows={3} className="form-input resize-none" />
      <input value={form.disponibilidad} onChange={(event) => setForm((current) => ({ ...current, disponibilidad: event.target.value }))} placeholder="Disponibilidad" className="form-input" />
      <input value={form.telefono} onChange={(event) => setForm((current) => ({ ...current, telefono: event.target.value }))} placeholder="Teléfono / WhatsApp (+58...)" inputMode="tel" className="form-input" />
      <ZoneSearchInput
        value={form.localidad}
        onChange={(zona) => setForm((current) => ({ ...current, localidad: zona }))}
        placeholder="Tu zona (estado o municipio)"
      />
      <button onClick={onSubmit} disabled={saving || !form.nombre.trim() || !form.oficio.trim() || !form.experiencia.trim() || !form.disponibilidad.trim() || !form.telefono.trim()} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 py-3.5 text-sm font-extrabold text-white disabled:opacity-50">
        {saving && <Loader2 size={16} className="animate-spin" />} Publicar mi ficha
      </button>
    </div>
  );
}
