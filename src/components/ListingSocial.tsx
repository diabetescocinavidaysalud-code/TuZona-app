import { ThumbsUp, ThumbsDown, Send, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

interface Comentario {
  id: string;
  autor_nombre: string;
  cuerpo: string;
  creado_en: string;
}

function visitanteId(): string {
  const KEY = 'tuzona:vid';
  let v = localStorage.getItem(KEY);
  if (!v) {
    v = crypto.randomUUID();
    localStorage.setItem(KEY, v);
  }
  return v;
}

export default function ListingSocial({ productoId, justBought = false }: { productoId: string; justBought?: boolean }) {
  const { perfil } = useAuth();
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
  const [nombre, setNombre] = useState('');
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [up, setUp] = useState(0);
  const [down, setDown] = useState(0);
  const [miVoto, setMiVoto] = useState<1 | -1 | null>(null);
  const [puedeVotar, setPuedeVotar] = useState(false);

  useEffect(() => {
    const localComprado = localStorage.getItem(`tuzona:comprado:${productoId}`) === '1';
    if (justBought) {
      localStorage.setItem(`tuzona:comprado:${productoId}`, '1');
      setPuedeVotar(true);
      return;
    }
    if (localComprado) {
      setPuedeVotar(true);
      return;
    }
    if (perfil?.id) {
      supabase
        .from('pedidos')
        .select('id')
        .eq('producto_id', productoId)
        .eq('comprador_id', perfil.id)
        .limit(1)
        .then(({ data }) => {
          if (data && data.length > 0) setPuedeVotar(true);
        });
    }
  }, [productoId, perfil?.id, justBought]);

  useEffect(() => {
    let alive = true;
    const vid = visitanteId();

    supabase
      .from('comentarios_producto')
      .select('id, autor_nombre, cuerpo, creado_en')
      .eq('producto_id', productoId)
      .order('creado_en', { ascending: false })
      .then(({ data }) => {
        if (alive) setComentarios((data ?? []) as Comentario[]);
      });

    supabase
      .from('votos_producto')
      .select('voto, visitante_id')
      .eq('producto_id', productoId)
      .then(({ data }) => {
        if (!alive || !data) return;
        setUp(data.filter((v) => v.voto === 1).length);
        setDown(data.filter((v) => v.voto === -1).length);
        const mio = data.find((v) => v.visitante_id === vid);
        setMiVoto(mio ? (mio.voto as 1 | -1) : null);
      });

    return () => {
      alive = false;
    };
  }, [productoId]);
  async function refreshVotos() {
    const vid = visitanteId();
    const { data } = await supabase
      .from('votos_producto')
      .select('voto, visitante_id')
      .eq('producto_id', productoId);
    if (!data) return;
    setUp(data.filter((v) => v.voto === 1).length);
    setDown(data.filter((v) => v.voto === -1).length);
    const mio = data.find((v) => v.visitante_id === vid);
    setMiVoto(mio ? (mio.voto as 1 | -1) : null);
  }

  async function votar(voto: 1 | -1) {
    if (!puedeVotar) return;
    setMiVoto(voto);
    const { error: err } = await supabase.from('votos_producto').upsert(
      { producto_id: productoId, visitante_id: visitanteId(), voto },
      { onConflict: 'producto_id,visitante_id' },
    );
    if (err) {
      setMiVoto(null);
      return;
    }
    refreshVotos();
  }

  async function comentar() {
    const cuerpo = texto.trim();
    if (!cuerpo) return;
    setEnviando(true);
    setError(null);
    const autor = nombre.trim() || perfil?.nombre || 'Visitante';
    const { data, error: err } = await supabase
      .from('comentarios_producto')
      .insert({ producto_id: productoId, autor_nombre: autor, cuerpo })
      .select('id, autor_nombre, cuerpo, creado_en')
      .single();
    setEnviando(false);
    if (err || !data) {
      setError('No se pudo publicar el comentario. Intenta de nuevo.');
      return;
    }
    setComentarios((c) => [data as Comentario, ...c]);
    setTexto('');
  }

  return (
    <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
      {/* Reputación y calificación post-compra */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-slate-800">Confiabilidad de compradores</p>
          <p className="text-[11px] text-slate-400">
            {puedeVotar
              ? 'Ya compraste aquí: califica la rapidez, atención y el producto'
              : 'Se habilita para calificar después de comprar este producto'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {puedeVotar ? (
            <>
              <button
                onClick={() => votar(1)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors active:scale-95 ${
                  miVoto === 1 ? 'bg-emerald-500 text-white' : 'bg-emerald-50 text-emerald-700'
                }`}
                aria-label="Manito arriba"
              >
                <ThumbsUp size={14} /> {up}
              </button>
              <button
                onClick={() => votar(-1)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors active:scale-95 ${
                  miVoto === -1 ? 'bg-red-500 text-white' : 'bg-red-50 text-red-600'
                }`}
                aria-label="Manito abajo"
              >
                <ThumbsDown size={14} /> {down}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
              <ShoppingBag size={12} className="text-slate-400" />
              <span className="text-emerald-700">👍 {up}</span>
              <span className="text-slate-300">·</span>
              <span className="text-red-600">👎 {down}</span>
            </div>
          )}
        </div>
      </div>

      {/* Caja de comentarios */}
      <div className="mt-3 border-t border-slate-100 pt-3">
        <p className="text-sm font-bold text-slate-800">Comentarios ({comentarios.length})</p>
        <div className="mt-2 space-y-2">
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Tu nombre (opcional)"
            className="w-full rounded-xl bg-slate-100 px-3 py-2 text-sm outline-none"
          />
          <div className="flex items-end gap-2">
            <textarea
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Escribe un comentario o consulta…"
              rows={2}
              className="flex-1 resize-none rounded-xl bg-slate-100 px-3 py-2 text-sm outline-none"
            />
            <button
              onClick={comentar}
              disabled={enviando || !texto.trim()}
              className="rounded-full bg-brand-500 p-2.5 text-white active:scale-95 disabled:opacity-50"
              aria-label="Enviar comentario"
            >
              <Send size={16} />
            </button>
          </div>
          {error && <p className="rounded-xl bg-red-50 p-2.5 text-xs font-semibold text-red-600">{error}</p>}
        </div>

        <div className="mt-3 space-y-3">
          {comentarios.map((c) => (
            <div key={c.id} className="rounded-xl bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-800">{c.autor_nombre}</p>
                <p className="text-[10px] text-slate-400">
                  {new Date(c.creado_en).toLocaleDateString('es-VE', { day: 'numeric', month: 'short' })}
                </p>
              </div>
              <p className="mt-1 text-sm text-slate-600">{c.cuerpo}</p>
            </div>
          ))}
          {comentarios.length === 0 && (
            <p className="text-center text-xs text-slate-400">Sé el primero en comentar.</p>
          )}
        </div>
      </div>
    </div>
  );
}
