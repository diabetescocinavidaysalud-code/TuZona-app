import { useEffect, useState } from 'react';
import { Home, Trophy, Plus, MessageCircle, User, Briefcase, MapPin } from 'lucide-react';
import LocationPicker from '@/components/LocationPicker';
import { useLocalidad } from '@/lib/localidad';
import { useAuth } from '@/lib/auth';
import HomeScreen from '@/screens/HomeScreen';
import TopScreen from '@/screens/TopScreen';
import PublishScreen from '@/screens/PublishScreen';
import MessagesScreen from '@/screens/MessagesScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import AuthScreen from '@/screens/AuthScreen';
import ListingDetailScreen from '@/screens/ListingDetailScreen';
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
    // La portada volverá a aparecer si el navegador no permite guardar la selección.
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
  const [openChat, setOpenChat] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const { localidad, setLocalidad } = useLocalidad();
  const [showLocationPicker, setShowLocationPicker] = useState(() => localidad === null && !directListingId && hasSeenWelcome());
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    if (directListingId) rememberWelcome();
  }, [directListingId]);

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

  function goChat(sellerId: string) {
    setTab('messages');
    setOpenListing(null);
    // Abrimos el chat del vendedor si existe en la lista; si no, el primero.
    setTimeout(() => {
      // El chat se resuelve dentro de MessagesScreen vía openChatId; si no
      // existe un chat con ese vendedor, se muestra la lista.
      setOpenChat(sellerIdToChatHint(sellerId));
    }, 0);
  }

  function sellerIdToChatHint(sellerId: string): string | null {
    // Los chats demo usan estos ids fijos de vendedor.
    const map: Record<string, string> = {
      '22222222-2222-2222-2222-222222222222': 'd0000001-0000-0000-0000-000000000001',
      '11111111-1111-1111-1111-111111111111': 'd0000001-0000-0000-0000-000000000002',
      '33333333-3333-3333-3333-333333333333': 'd0000001-0000-0000-0000-000000000003',
    };
    return map[sellerId] ?? null;
  }

  const showDetail = openListing !== null;

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-slate-100">
      {showWelcome ? (
        <WelcomeScreen onExplore={enterCatalog} onCreateAccount={openAccountFromWelcome} />
      ) : (
        <>
          {/* Encabezado */}
          {!showDetail && tab !== 'messages' && (
        <header className="sticky top-0 z-30 flex items-center justify-between bg-slate-100/95 px-4 pt-4 pb-1 backdrop-blur">
          <div className="flex items-center gap-2">
            <img src="/logo_tuzona.png" alt="TuZona" className="h-16 w-16 rounded-2xl bg-white object-cover shadow-card" />
            <span className="text-2xl font-extrabold tracking-tight text-slate-900">Tu<span className="text-brand-600">Zona</span></span>
          </div>
          <button
            onClick={() => setShowLocationPicker(true)}
            className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-card active:scale-95"
          >
            <MapPin size={13} className="text-brand-600" />
            {localidad ?? 'Elegir zona'}
          </button>
        </header>
          )}

          <main className="flex-1 pb-20">
            {showDetail ? (
              <ListingDetailScreen
                listingId={openListing}
                onBack={() => {
                  setOpenListing(null);
                  if (!localidad) setShowLocationPicker(true);
                }}
                onChat={goChat}
                onNeedAuth={() => setShowAuth(true)}
              />
            ) : tab === 'home' ? (
              <HomeScreen onOpenListing={openListingFrom} localidad={localidad ?? 'Todo el País (Nacional)'} />
            ) : tab === 'top' ? (
              <TopScreen onOpenListing={openListingFrom} />
            ) : tab === 'publish' ? (
              <PublishScreen
                onDone={() => {
                  setTab('profile');
                  showToast('¡Anuncio publicado! Ya aparece en tu perfil.');
                }}
              />
            ) : tab === 'messages' ? (
              <MessagesScreen openChatId={openChat} setOpenChatId={setOpenChat} />
            ) : tab === 'employment' ? (
              <EmploymentScreen localidad={localidad ?? 'Todo el País (Nacional)'} onNeedAuth={() => setShowAuth(true)} />
            ) : (
              <ProfileScreen onOpenListing={openListingFrom} />
            )}
          </main>

          {/* Barra inferior */}
          <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="flex items-center justify-around px-2 py-1.5">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = tab === id && !showDetail;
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
                    setTab('publish');
                  }}
                  className="flex flex-col items-center"
                  aria-label={label}
                >
                  <span className={`-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-brand-500 text-white shadow-lg shadow-brand-500/40 transition-transform active:scale-90 ${active ? 'ring-4 ring-brand-200' : ''}`}>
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

      {/* Login / crear cuenta (solo cuando una acción lo exige) */}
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

      {/* Selector de localidad */}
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

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg animate-pop-in">
          {toast}
        </div>
      )}
    </div>
  );
}
