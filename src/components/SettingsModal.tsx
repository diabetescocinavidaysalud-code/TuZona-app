import { useState } from 'react';
import { Volume2, Palette, User, LogOut, X, Check } from 'lucide-react';
import {
  getSavedSoundTheme,
  setSavedSoundTheme,
  playNotificationSound,
  getSavedAccentTheme,
  setSavedAccentTheme,
  type SoundTheme,
  type AccentTheme,
} from '@/lib/sounds';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

const SOUNDS: { id: SoundTheme; label: string; desc: string }[] = [
  { id: 'campana_tuzona', label: 'Campana TuZona', desc: 'Tono cristalino distintivo' },
  { id: 'pulso_ejecutivo', label: 'Pulso Ejecutivo', desc: 'Doble toque moderno' },
  { id: 'rayo_express', label: 'Rayo Express', desc: 'Arpegio rápido de alerta' },
  { id: 'silencio', label: 'Silencio', desc: 'Sin sonido de alerta' },
];

const COLORS: { id: AccentTheme; label: string; swatch: string }[] = [
  { id: 'naranja_verde', label: 'Original TuZona', swatch: 'bg-brand-500' },
  { id: 'azul_oceano', label: 'Azul Océano', swatch: 'bg-sky-500' },
  { id: 'morado_pro', label: 'Morado Pro', swatch: 'bg-violet-600' },
  { id: 'esmeralda', label: 'Verde Esmeralda', swatch: 'bg-emerald-500' },
];

export default function SettingsModal({
  onClose,
  onGoProfile,
  onSignOut,
}: {
  onClose: () => void;
  onGoProfile: () => void;
  onSignOut?: () => void;
}) {
  const { session } = useAuth();
  const [sound, setSound] = useState<SoundTheme>(() => getSavedSoundTheme());
  const [accent, setAccent] = useState<AccentTheme>(() => getSavedAccentTheme());

  function selectSound(s: SoundTheme) {
    setSound(s);
    setSavedSoundTheme(s);
    if (s !== 'silencio') playNotificationSound(s);
  }

  function selectAccent(c: AccentTheme) {
    setAccent(c);
    setSavedAccentTheme(c);
  }

  async function handleLogout() {
    if (session?.user.id) {
      await supabase.from('perfiles').update({ en_linea: false }).eq('id', session.user.id);
    }
    await supabase.auth.signOut();
    onSignOut?.();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:items-center">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl animate-pop-in">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-extrabold text-slate-900">Configuración de TuZona</h3>
          <button
            onClick={onClose}
            className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-500">
              <Volume2 size={14} className="text-brand-600" /> Sonido de notificaciones
            </p>
            <div className="space-y-2">
              {SOUNDS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => selectSound(s.id)}
                  className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition ${
                    sound === s.id
                      ? 'border-brand-500 bg-brand-50/70'
                      : 'border-slate-100 bg-slate-50/60 hover:bg-slate-100'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-slate-800">{s.label}</p>
                    <p className="text-[11px] text-slate-500">{s.desc}</p>
                  </div>
                  {sound === s.id && <Check size={16} className="text-brand-600" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-500">
              <Palette size={14} className="text-brand-600" /> Estilo visual
            </p>
            <div className="grid grid-cols-2 gap-2">
              {COLORS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => selectAccent(c.id)}
                  className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-bold transition ${
                    accent === c.id
                      ? 'border-brand-500 bg-brand-50/70 text-slate-900'
                      : 'border-slate-100 bg-slate-50/60 text-slate-600'
                  }`}
                >
                  <span className={`h-4 w-4 rounded-full ${c.swatch}`} />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <button
              onClick={() => {
                onClose();
                onGoProfile();
              }}
              className="flex w-full items-center gap-2.5 rounded-2xl bg-slate-100 px-4 py-3 text-xs font-bold text-slate-800 hover:bg-slate-200"
            >
              <User size={16} className="text-brand-600" /> Editar foto de perfil, tienda y datos
            </button>

            {session && (
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-2xl bg-red-50 px-4 py-3 text-xs font-bold text-red-600 hover:bg-red-100"
              >
                <LogOut size={16} /> Cerrar sesión
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
