import { useState } from 'react';
import { Eye, EyeOff, Loader2, Store, KeyRound } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import ZoneSearchInput from '@/components/ZoneSearchInput';

export default function AuthScreen({ onDone }: { onDone?: () => void }) {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [nombre, setNombre] = useState('');
  const [nombreTienda, setNombreTienda] = useState('');
  const [telefono, setTelefono] = useState('');
  const [localidad, setLocalidad] = useState('San Sebastián');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const digitsPhone = telefono.replace(/\D/g, '').replace(/^58/, '').replace(/^0+/, '');
  const fullPhone = digitsPhone ? `+58${digitsPhone}` : '';

  const canSubmit =
    mode === 'reset'
      ? !!email.trim()
      : !!email.trim() &&
        password.length >= 6 &&
        (mode === 'login' || (!!nombre.trim() && digitsPhone.length >= 10 && password === confirmPassword));

  async function submit() {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === 'reset') {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        });
        if (err) {
          setError('No se pudo enviar el correo de recuperación.');
          return;
        }
        setInfo('¡Listo! Revisa tu correo: te enviamos el enlace para restablecer tu contraseña.');
        return;
      }

      if (mode === 'signup') {
        if (password !== confirmPassword) {
          setError('Las contraseñas no coinciden.');
          return;
        }
        if (digitsPhone.length < 10) {
          setError('Ingresa los 10 dígitos de tu WhatsApp después del +58.');
          return;
        }
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              nombre: nombre.trim(),
              nombre_tienda: nombreTienda.trim() || null,
              telefono: fullPhone,
              localidad,
            },
          },
        });
        if (err) {
          setError(err.message.includes('already registered') ? 'Ese correo ya existe. Inicia sesión.' : 'Error al crear cuenta.');
          return;
        }
        if (data.user?.id) {
          await supabase
            .from('perfiles')
            .update({ nombre: nombre.trim(), nombre_tienda: nombreTienda.trim() || null, telefono: fullPhone, localidad })
            .eq('id', data.user.id);
        }
        onDone?.();
        return;
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) {
          setError('Correo o contraseña incorrectos.');
          return;
        }
        onDone?.();
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-100 px-6 py-8">
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 h-20 w-20 overflow-hidden rounded-3xl bg-white shadow-lg">
            <img src="/logo_tuzona.png" alt="TuZona" className="h-full w-full scale-125 object-cover" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Tu<span className="text-brand-600">Zona</span>
          </h1>
          <p className="text-sm text-slate-500">Compra, vende y entrega en tu zona</p>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-card">
          {mode !== 'reset' ? (
            <div className="mb-4 flex rounded-full bg-slate-100 p-1">
              {(['login', 'signup'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => { setMode(m); setError(null); setInfo(null); }}
                  className={`flex-1 rounded-full py-2 text-xs font-bold transition-colors ${mode === m ? 'bg-brand-500 text-white' : 'text-slate-500'}`}
                >
                  {m === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
                </button>
              ))}
            </div>
          ) : (
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="flex items-center gap-1.5 text-sm font-extrabold text-slate-800">
                <KeyRound size={16} className="text-brand-600" /> Recuperar contraseña
              </span>
              <button onClick={() => { setMode('login'); setError(null); setInfo(null); }} className="text-xs font-bold text-brand-600">
                Volver
              </button>
            </div>
          )}

          {mode === 'signup' && (
            <>
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre y apellido" className="mt-2 w-full rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none" />
              <div className="relative mt-2">
                <Store size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={nombreTienda} onChange={(e) => setNombreTienda(e.target.value)} placeholder="Nombre de tu tienda (opcional)" className="w-full rounded-xl bg-slate-100 py-2.5 pl-10 pr-3.5 text-sm outline-none" />
              </div>
              <div className="mt-2 flex items-center overflow-hidden rounded-xl bg-slate-100">
                <span className="border-r border-slate-200 bg-slate-200/70 px-3 py-2.5 text-xs font-extrabold text-slate-700">🇻🇪 +58</span>
                <input value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="4121234567 (WhatsApp)" inputMode="tel" className="w-full bg-transparent px-3 py-2.5 text-sm outline-none" />
              </div>
              <div className="mt-2">
                <ZoneSearchInput value={localidad} onChange={setLocalidad} placeholder="Tu zona (ej. San Sebastián, Aragua)" />
              </div>
            </>
          )}

          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo electrónico" type="email" autoComplete="email" className="mt-2 w-full rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none" />

          {mode !== 'reset' && (
            <div className="relative mt-2">
              <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Contraseña (mínimo 6 caracteres)" type={showPassword ? 'text' : 'password'} className="w-full rounded-xl bg-slate-100 px-3.5 py-2.5 pr-11 text-sm outline-none" />
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          )}

          {mode === 'login' && (
            <div className="mt-2 text-right">
              <button type="button" onClick={() => { setMode('reset'); setError(null); setInfo(null); }} className="text-xs font-semibold text-brand-600 hover:underline">
                ¿Olvidaste tu contraseña?
              </button>
            </div>
          )}

          {mode === 'signup' && (
            <div className="relative mt-2">
              <input value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirmar contraseña" type={showConfirm ? 'text' : 'password'} className="w-full rounded-xl bg-slate-100 px-3.5 py-2.5 pr-11 text-sm outline-none" />
              <button type="button" onClick={() => setShowConfirm((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
              {confirmPassword.length > 0 && confirmPassword !== password && (
                <p className="mt-1 px-1 text-[11px] font-semibold text-red-500">Las contraseñas no coinciden</p>
              )}
            </div>
          )}

          {error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-600">{error}</p>}
          {info && <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">{info}</p>}

          <button onClick={submit} disabled={busy || !canSubmit} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 py-3.5 text-sm font-bold text-white active:scale-[0.99] disabled:opacity-50">
            {busy && <Loader2 size={16} className="animate-spin" />}
            {mode === 'login' ? 'Entrar' : mode === 'signup' ? 'Crear mi cuenta' : 'Enviar enlace de recuperación'}
          </button>
        </div>
      </div>
    </div>
  );
}
