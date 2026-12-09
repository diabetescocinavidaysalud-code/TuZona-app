import { useState } from 'react';
import { ArrowLeft, ClipboardList, Star, Send } from 'lucide-react';
import { useChats } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { OnlineDot } from '@/components/Badges';
import type { Chat } from '@/lib/types';

export default function MessagesScreen({
  openChatId,
  setOpenChatId,
}: {
  openChatId: string | null;
  setOpenChatId: (id: string | null) => void;
}) {
  const { chats, loading, refresh } = useChats();
  const [draft, setDraft] = useState('');
  const [rated, setRated] = useState(false);

  const chat = chats.find((c) => c.id === openChatId) ?? null;

  if (chat) {
    const currentChat: Chat = chat;
    const messages = [...(currentChat.messages ?? [])].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );

    async function send() {
      const text = draft.trim();
      if (!text) return;
      setDraft('');
      await supabase.from('messages').insert({ chat_id: currentChat.id, sender: 'me', text });
      await supabase.from('chats').update({ last_message: text }).eq('id', currentChat.id);
      refresh();
    }

    async function quickOrder() {
      await supabase
        .from('messages')
        .insert({ chat_id: currentChat.id, sender: 'me', text: 'Quiero hacer un pedido rápido AlToque' });
      refresh();
    }

    async function rate() {
      if (rated) return;
      setRated(true);
      await supabase.from('reviews').insert({
        seller_id: currentChat.seller_id,
        listing_id: null,
        author: 'Tú',
        rating: 5,
        comment: '¡Excelente vendedor, muy puntual!',
      });
    }

    return (
      <div className="flex h-[calc(100vh-8rem)] flex-col">
        <div className="sticky top-0 z-10 flex items-center gap-3 bg-slate-100/95 px-4 py-3 backdrop-blur">
          <button onClick={() => setOpenChatId(null)} aria-label="Volver">
            <ArrowLeft size={20} />
          </button>
          {chat.seller?.avatar_url && (
            <img src={chat.seller.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" />
          )}
          <div className="flex-1">
            <p className="text-sm font-bold text-slate-900">{chat.seller?.name}</p>
            <OnlineDot online={chat.seller?.online ?? false} />
          </div>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
              <p
                className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                  m.sender === 'me' ? 'rounded-br-md bg-brand-500 text-white' : 'rounded-bl-md bg-white shadow-card text-slate-800'
                }`}
              >
                {m.text}
              </p>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-200 bg-white px-4 py-2">
          <div className="flex gap-2 pb-2">
            <button
              onClick={quickOrder}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-500 py-2 text-xs font-bold text-white active:scale-[0.98]"
            >
              <ClipboardList size={14} /> Hacer pedido rápido
            </button>
            <button
              onClick={rate}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold active:scale-[0.98] ${
                rated ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-400 text-white'
              }`}
            >
              <Star size={14} /> {rated ? '¡Gracias por calificar!' : 'Calificar vendedor'}
            </button>
          </div>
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
              className="rounded-full bg-brand-500 p-2.5 text-white active:scale-95"
              aria-label="Enviar"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pb-4 pt-4">
      <h1 className="text-lg font-extrabold text-slate-900">Mensajes</h1>
      {loading ? (
        <div className="mt-4 space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {chats.map((c: Chat) => (
            <button
              key={c.id}
              onClick={() => setOpenChatId(c.id)}
              className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-card active:scale-[0.99]"
            >
              {c.seller?.avatar_url && (
                <div className="relative">
                  <img src={c.seller.avatar_url} alt="" className="h-12 w-12 rounded-full object-cover" />
                  {c.seller.online && (
                    <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
                  )}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">{c.seller?.name}</p>
                <p className="truncate text-xs text-slate-500">{c.last_message}</p>
              </div>
              {c.unread > 0 && (
                <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[11px] font-bold text-white">
                  {c.unread}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
