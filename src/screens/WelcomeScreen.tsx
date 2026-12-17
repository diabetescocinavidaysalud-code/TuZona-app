import { ArrowRight, Bike, ShoppingBag, Store, UserPlus } from 'lucide-react';

const benefits = [
  {
    title: 'Compradores',
    description: 'Compra rápido en tu zona sin registro obligatorio, con delivery al instante y vendedores verificados.',
    icon: ShoppingBag,
    tone: 'bg-orange-50 text-brand-600',
  },
  {
    title: 'Vendedores y Negocios',
    description: 'Publica tus productos, comida o vacantes de empleo sin llenar de basura los grupos de WhatsApp.',
    icon: Store,
    tone: 'bg-emerald-50 text-emerald-600',
  },
  {
    title: 'Afiliados y Repartidores',
    description: 'Gana comisiones recomendando productos locales o toma carreras de delivery en tu moto.',
    icon: Bike,
    tone: 'bg-sky-50 text-sky-600',
  },
];

export default function WelcomeScreen({ onExplore, onCreateAccount }: { onExplore: () => void; onCreateAccount: () => void }) {
  return (
    <main className="min-h-screen bg-slate-100 px-4 pb-8 pt-5">
      <div className="mx-auto max-w-lg">
        <header className="flex items-center justify-between">
          <img src="/logo_tuzona.png" alt="TuZona" className="h-24 w-24 rounded-3xl bg-white object-cover shadow-float" />
          <span className="rounded-full bg-white px-3 py-2 text-[11px] font-extrabold text-slate-600 shadow-card">Tu Comunidad Local</span>
        </header>

        <section className="mt-8">
          <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-brand-600">Todo cerca de ti</p>
          <h1 className="mt-2 text-[2.35rem] font-extrabold leading-[1.08] tracking-tight text-slate-900">
            Compra, vende y conecta en tu zona.
          </h1>
          <p className="mt-4 max-w-md text-base leading-7 text-slate-600">
            Descubre productos, servicios, empleos y oportunidades de tu comunidad en un solo lugar.
          </p>
        </section>

        <section className="mt-7 space-y-3" aria-label="Beneficios de TuZona">
          {benefits.map(({ title, description, icon: Icon, tone }) => (
            <article key={title} className="flex gap-3 rounded-3xl bg-white p-4 shadow-card transition-transform hover:-translate-y-0.5">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tone}`}>
                <Icon size={21} />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">{title}</h2>
                <p className="mt-1 text-xs leading-5 text-slate-600">{description}</p>
              </div>
            </article>
          ))}
        </section>

        <section className="mt-7 rounded-3xl bg-slate-900 p-4 shadow-float">
          <button
            onClick={onExplore}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 px-4 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-brand-500/20 transition-transform active:scale-[0.98]"
          >
            Explorar TuZona Ahora (Sin registro)
            <ArrowRight size={17} />
          </button>
          <button
            onClick={onCreateAccount}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-full bg-white/10 px-4 py-3.5 text-sm font-extrabold text-white transition-colors hover:bg-white/15 active:scale-[0.98]"
          >
            <UserPlus size={17} /> Crear Cuenta / Publicar
          </button>
          <p className="mt-3 text-center text-[11px] font-medium text-slate-400">Puedes explorar primero y registrarte solo cuando quieras publicar.</p>
        </section>
      </div>
    </main>
  );
}
