import { useEffect, useState } from 'react';
import { Home, Trophy, Plus, MessageCircle, User, Briefcase, MapPin, Settings } from 'lucide-react';
import LocationPicker from '@/components/LocationPicker';
import NotificationBell from '@/components/NotificationBell';
import SettingsModal from '@/components/SettingsModal';
import { useLocalidad } from '@/lib/localidad';
import type { Notificacion, ProductoConVendedor } from '@/lib/types';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import HomeScreen from '@/screens/HomeScreen';
import TopScreen from '@/screens/TopScreen';
import PublishScreen from '@/screens/PublishScreen';
import MessagesScreen from '@/screens/MessagesScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import AuthScreen from '@/screens/AuthScreen';
import ListingDetailScreen from '@/screens/ListingDetailScreen';
import EditListingScreen from '@/screens/EditListingScreen';
import EmploymentScreen from '@/screens/EmploymentScreen';
import WelcomeScreen from '@/screens/WelcomeScreen';

const WELCOME_SEEN_KEY = 'tuzona:welcome-seen';

function directListingIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const pathMatch = window.location.pathname.match(/^\/producto\/([^/]+)$/);
  const id = params.get('producto') ?? params.get('product') ?? params.get('ref') ?? pathMatch?.[1];
  return id?.trim() || null;
}

function hasSeenWelcome(): boolean {
  try {
    return localStorage.getItem(WELCOME_SEEN_KEY) === 'true';
  } catch {
    return false;
  }
}

function rememberWelcome(): void {
  try {
    localStorage.setItem(WELCOME_SEEN_KEY, 'true');
  } catch {
    // ignore
  }
}

type Tab = 'home' | 'top' | 'publish' | 'messages' | 'employment' | 'profile';

const tabs: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'top', label: 'Top', icon: Trophy },
  { id: 'publish', label: 'Publicar', icon: Plus },
  { id: 'messages', label: 'Mensajes', icon: MessageCircle },
  { id: 'employment', label: 'Empleos', icon: Briefcase },
  { id: 'profile', label: 'Perfil', icon: User },
];
export default function App() {
  const { session } = useAuth();
  const directListingId = directListingIdFromUrl();
  const [tab, setTab] = useState<Tab>('home');
  const [showWelcome, setShowWelcome] = useState(() => !directListingId && !hasSeenWelcome());
  const [welcomeAuth, setWelcomeAuth] = useState(false);
  const [openListing, setOpenListing] = useState<string | null>(() => directListingId);
  const [editingListing, setEditingListing] = useState<ProductoConVendedor | null>(null);
  const [openChat, setOpenChat] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const { localidad, setLocalidad } = useLocalidad();
  const [showLocationPicker, setShowLocationPicker] = useState(
    () => localidad === null && !directListingId && hasSeenWelcome()
  );
  const [showAuth, setShowAuth] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (directListingId) rememberWelcome();
  }, [directListingId]);

  useEffect(() => {
    const uid = session?.user.id;
    if (!uid) return;
    supabase.from('perfiles').update({ en_linea: true }).eq('id', uid);
    const interval = setInterval(() => {
      supabase.from('perfiles').update({ en_linea: true }).eq('id', uid);
    }, 30000);
    const handleUnload = () => {
      supabase.from('perfiles').update({ en_linea: false }).eq('id', uid);
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeunload', handleUnload);
      supabase.from('perfiles').update({ en_linea: false }).eq('id', uid);
    };
  }, [session?.user.id]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  function enterCatalog() {
    rememberWelcome();
    setShowWelcome(false);
    if (!localidad) setShowLocationPicker(true);
  }

  function openAccountFromWelcome() {
    setWelcomeAuth(true);
    setShowAuth(true);
  }

  function finishAuth() {
    setShowAuth(false);
    if (welcomeAuth) {
      setWelcomeAuth(false);
      enterCatalog();
    }
  }

  function openListingFrom(id: string) {
    rememberWelcome();
    setShowWelcome(false);
    setOpenListing(id);
  }

  function goChat(_sellerId: string, conversacionId?: string) {
    setTab('messages');
    setOpenListing(null);
    setOpenChat(conversacionId ?? null);
  }

  function handleSelectNotification(n: Notificacion) {
    if (n.tipo === 'mensaje' && n.referencia_id) {
      setOpenListing(null);
      setTab('messages');
      setOpenChat(n.referencia_id);
      return;
    }
    if ((n.tipo === 'pregunta' || n.tipo === 'nueva_compra' || n.tipo === 'venta_afiliada') && n.referencia_id) {
      openListingFrom(n.referencia_id);
      return;
    }
    if (n.tipo === 'empleo_rubro' || n.tipo === 'postulante_vacante') {
      setOpenListing(null);
      setTab('employment');
      return;
    }
    setOpenListing(null);
    setTab('profile');
  }
  const showDetail = openListing !== null;

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-slate-100">
      {showWelcome ? (
        <WelcomeScreen onExplore={enterCatalog} onCreateAccount={openAccountFromWelcome} />
      ) : (
        <>
          {!showDetail && tab !== 'messages' && (
            <header className="sticky top-0 z-30 flex items-center justify-between bg-slate-100/95 px-4 pb-1 pt-3 backdrop-blur">
              <div className="flex items-center gap-2.5">
                <div className="h-14 w-14 overflow-hidden rounded-2xl bg-white shadow-card">
                  <img
                    src="/logo_tuzona.png"
                    alt="TuZona"
                    className="h-full w-full scale-125 object-cover"
                  />
                </div>
                <span className="text-2xl font-extrabold tracking-tight text-slate-900">
                  Tu<span className="text-brand-600">Zona</span>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <NotificationBell onSelectNotification={handleSelectNotification} />
                <button
                  onClick={() => setShowSettings(true)}
                  className="flex items-center justify-center rounded-full bg-white p-2 text-slate-600 shadow-card transition active:scale-95"
                  aria-label="Configuración"
                  title="Configuración"
                >
                  <Settings size={18} />
                </button>
                <button
                  onClick={() => setShowLocationPicker(true)}
                  className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-card active:scale-95"
                >
                  <MapPin size={13} className="text-brand-600" />
                  <span className="max-w-[92px] truncate">{localidad ?? 'Zona'}</span>
                </button>
              </div>
            </header>
          )}

          <main className="flex-1 pb-20">
            {editingListing ? (
              <EditListingScreen
                listing={editingListing}
                onDone={() => {
                  setEditingListing(null);
                  setTab('profile');
                  showToast('Anuncio actualizado.');
                }}
                onCancel={() => setEditingListing(null)}
              />
            ) : showDetail ? (
              <ListingDetailScreen
                listingId={openListing}
                onBack={() => {
                  setOpenListing(null);
                  if (!localidad) setShowLocationPicker(true);
                }}
                onChat={goChat}
                onNeedAuth={() => setShowAuth(true)}
                onEdit={(l) => setEditingListing(l)}
              />
            ) : tab === 'home' ? (
              <HomeScreen onOpenListing={openListingFrom} localidad={localidad ?? 'Todo el País (Nacional)'} />
            ) : tab === 'top' ? (
              <TopScreen onOpenListing={openListingFrom} />
            ) : tab === 'publish' ? (
              <PublishScreen
                onDone={() => {
                  setTab('profile');
                  showToast('¡Anuncio guardado!');
                }}
              />
            ) : tab === 'messages' ? (
              <MessagesScreen openChatId={openChat} setOpenChatId={setOpenChat} />
            ) : tab === 'employment' ? (
              <EmploymentScreen localidad={localidad ?? 'Todo el País (Nacional)'} onNeedAuth={() => setShowAuth(true)} />
            ) : (
              <ProfileScreen
                onOpenListing={openListingFrom}
                onEditListing={setEditingListing}
                onNeedAuth={() => setShowAuth(true)}
              />
            )}
          </main>

          <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
            <div className="flex items-center justify-around px-2 py-1.5">
              {tabs.map(({ id, label, icon: Icon }) => {
                const active = tab === id && !showDetail && !editingListing;
                if (id === 'publish') {
                  return (
                    <button
                      key={id}
                      onClick={() => {
                        if (!session) {
                          setShowAuth(true);
                          return;
                        }
                        setOpenListing(null);
                        setEditingListing(null);
                        setTab('publish');
                      }}
                      className="flex flex-col items-center"
                      aria-label={label}
                    >
                      <span
                        className={`-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-brand-500 text-white shadow-lg shadow-brand-500/40 transition-transform active:scale-90 ${
                          active ? 'ring-4 ring-brand-200' : ''
                        }`}
                      >
                        <Icon size={24} />
                      </span>
                      <span className={`mt-0.5 text-[10px] font-bold ${active ? 'text-brand-600' : 'text-slate-500'}`}>
                        {label}
                      </span>
                    </button>
                  );
                }
                return (
                  <button
                    key={id}
                    onClick={() => {
                      setOpenListing(null);
                      setEditingListing(null);
                      setTab(id);
                    }}
                    className="flex flex-col items-center gap-0.5 px-1.5 py-1 sm:px-3"
                  >
                    <Icon size={19} className={active ? 'text-brand-600' : 'text-slate-400'} />
                    <span className={`text-[9px] font-bold sm:text-[10px] ${active ? 'text-brand-600' : 'text-slate-400'}`}>
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </>
      )}

      {showAuth && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-100">
          <button
            onClick={() => setShowAuth(false)}
            className="fixed right-4 top-4 z-10 rounded-full bg-white p-2 text-slate-500 shadow-card"
            aria-label="Cerrar"
          >
            ✕
          </button>
          <AuthScreen onDone={finishAuth} />
        </div>
      )}

      {showLocationPicker && (
        <LocationPicker
          current={localidad}
          onSelect={(l) => {
            setLocalidad(l);
            setShowLocationPicker(false);
          }}
          onClose={() => setShowLocationPicker(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          onGoProfile={() => setTab('profile')}
          onSignOut={() => showToast('Sesión cerrada.')}
        />
      )}

      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg animate-pop-in">
          {toast}
        </div>
      )}
    </div>
  );
}
