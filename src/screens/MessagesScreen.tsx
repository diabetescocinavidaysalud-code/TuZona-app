import { useEffect, useState } from 'react';
import { ArrowLeft, Package, Send, ShoppingBag } from 'lucide-react';
import { useConversaciones, useMensajes } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { formatPrice, timeAgo } from '@/lib/format';
import { OnlineDot } from '@/components/Badges';
import type { Conversacion } from '@/lib/types';

export default function MessagesScreen({
  openChatId,
  setOpenChatId,
}: {
  openChatId: string | null;
  setOpenChatId: (id: string | null) => void;
}) {
  const { session, perfil } = useAuth();
  const { conversaciones, loading, refresh } = useConversaciones(perfil?.id ?? null);
  const [draft, setDraft] = useState('');

  const chat = conversaciones.find((c) => c.id === openChatId) ?? null;

  return (
    <div>
      {chat ? (
        <ChatView chat={chat} onBack={() => setOpenChatId(null)} onSent={refresh} draft={draft} setDraft={setDraft} />
      ) : (
        <div className="px-4 pb-4 pt-4">
          <h1 className="text-lg font-extrabold text-slate-900">Mensajes</h1>
          {!session ? (
            <p className="mt-4 rounded-2xl bg-white p-6 text-center text-sm text-slate-400 shadow-card">
              Inicia sesión para chatear con los vendedores.
            </p>
          ) : loading ? (
            <div className="mt-4 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-2xl bg-slate-200" />
              ))}
            </div>
          ) : conversaciones.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-white p-6 text-center text-sm text-slate-400 shadow-card">
              Aún no tienes conversaciones. Escríbele al vendedor desde cualquier producto.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {conversaciones.map((c) => {
                const other = c.comprador?.id === perfil?.id ? c.vendedor : c.comprador;
                return (
                  <button
                    key={c.id}
                    onClick={() => setOpenChatId(c.id)}
                    className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-card active:scale-[0.99]"
                  >
                    {c.producto?.fotos?.[0] ? (
                      <img src={c.producto.fotos[0]} alt="" className="h-12 w-12 rounded-xl object-cover" />
                    ) : (
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                        <Package size={20} />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {other?.nombre ?? 'Vendedor'}
                        {other?.verificado && <span className="ml-1 text-emerald-600">✓</span>}
                      </p>
                      <p className="truncate text-[11px] font-semibold text-brand-600">
                        {c.producto?.titulo ?? 'Producto'}
                        {c.producto && ` · ${formatPrice(c.producto.precio, c.producto.moneda)}`}
                      </p>
                      <p className="truncate text-xs text-slate-500">{c.ultimo_mensaje || 'Nueva conversación'}</p>
                    </div>
                    <span className="shrink-0 text-[10px] text-slate-400">{timeAgo(c.ultimo_mensaje_en)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ChatView({
  chat,
  onBack,
  onSent,
  draft,
  setDraft,
}: {
  chat: Conversacion;
  onBack: () => void;
  onSent: () => void;
  draft: string;
  setDraft: (v: string) => void;
}) {
  const { perfil } = useAuth();
  const { mensajes } = useMensajes(chat.id);

  const other = chat.comprador?.id === perfil?.id ? chat.vendedor : chat.comprador;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function send() {
    const texto = draft.trim();
    if (!texto || !perfil) return;
    setDraft('');
    await supabase.from('mensajes_chat').insert({
      conversacion_id: chat.id,
      autor_id: perfil.id,
      texto,
    });
    onSent();
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <div className="sticky top-0 z-10 flex items-center gap-3 bg-slate-100/95 px-4 py-3 backdrop-blur">
        <button onClick={onBack} aria-label="Volver">
          <ArrowLeft size={20} />
        </button>
        {other?.foto_url && (
          <img src={other.foto_url} alt="" className="h-9 w-9 rounded-full object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 truncate text-sm font-bold text-slate-900">
            {other?.nombre ?? 'Conversación'}
            {other?.verificado && <span className="text-emerald-600">✓</span>}
          </p>
          <OnlineDot online={other?.en_linea ?? false} />
        </div>
      </div>

      {/* Producto consultado */}
      <div className="mx-4 mt-2 flex items-center gap-2.5 rounded-2xl bg-white p-2.5 shadow-card">
        {chat.producto?.fotos?.[0] && (
          <img src={chat.producto.fotos[0]} alt="" className="h-10 w-10 rounded-lg object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-slate-800">{chat.producto?.titulo ?? 'Producto'}</p>
          <p className="text-[11px] font-semibold text-brand-600">
            {chat.producto && formatPrice(chat.producto.precio, chat.producto.moneda)}
          </p>
        </div>
        <ShoppingBag size={16} className="shrink-0 text-slate-300" />
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
        {mensajes.map((m) => {
          const mineMsg = m.autor_id === perfil?.id;
          return (
            <div key={m.id} className={`flex ${mineMsg ? 'justify-end' : 'justify-start'}`}>
              <p
                className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                  mineMsg ? 'rounded-br-md bg-brand-500 text-white' : 'rounded-bl-md bg-white text-slate-800 shadow-card'
                }`}
              >
                {m.texto}
              </p>
            </div>
          );
        })}
        {mensajes.length === 0 && (
          <p className="py-6 text-center text-xs text-slate-400">
            Saludale al vendedor y pregunta lo que quieras sobre el producto.
          </p>
        )}
      </div>

      <div className="border-t border-slate-200 bg-white px-4 py-2">
        <div className="flex items-center gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder="Escribe un mensaje…"
            className="flex-1 rounded-full bg-slate-100 px-4 py-2.5 text-sm outline-none"
          />
          <button
            onClick={send}
            disabled={!draft.trim()}
            className="rounded-full bg-brand-500 p-2.5 text-white active:scale-95 disabled:opacity-50"
            aria-label="Enviar"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
