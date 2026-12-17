import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bike,
  MessageCircle,
  HelpCircle,
  ShoppingBag,
  TrendingUp,
  PackageCheck,
  Briefcase,
  UserCheck,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useNotificaciones } from '@/lib/hooks';
import { timeAgo } from '@/lib/format';
import { playNotificationSound } from '@/lib/sounds';
import type { Notificacion } from '@/lib/types';

const ICONOS: Record<string, typeof Bell> = {
  nueva_compra: ShoppingBag,
  pregunta: HelpCircle,
  mensaje: MessageCircle,
  pedido_listo: PackageCheck,
  mototaxi_en_camino: Bike,
  venta_afiliada: TrendingUp,
  empleo_rubro: Briefcase,
  postulante_vacante: UserCheck,
};

export default function NotificationBell({
  onSelectNotification,
}: {
  onSelectNotification?: (n: Notificacion) => void;
}) {
  const { session } = useAuth();
  const { notificaciones, unread, markAllRead } = useNotificaciones(session?.user.id ?? null);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const prevUnreadRef = useRef<number | null>(null);

  useEffect(() => {
    if (prevUnreadRef.current !== null && unread > prevUnreadRef.current) {
      playNotificationSound();
    }
    prevUnreadRef.current = unread;
  }, [unread]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  if (!session) return null;

  return (
    <div className="relative" ref={wrapRef}>
      <button
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next && unread > 0) markAllRead();
        }}
        className="relative flex items-center justify-center rounded-full bg-white p-2 text-slate-600 shadow-card transition active:scale-95"
        aria-label="Notificaciones"
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-extrabold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-20 z-50 mx-auto max-w-md overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl animate-pop-in">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-extrabold text-slate-900">Notificaciones</p>
            <button
              onClick={() => setOpen(false)}
              className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-500 hover:bg-slate-200"
            >
              Cerrar
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notificaciones.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-slate-400">No tienes notificaciones aún.</p>
            ) : (
              notificaciones.map((n: Notificacion) => {
                const Icon = ICONOS[n.tipo] ?? Bell;
                return (
                  <button
                    key={n.id}
                    onClick={() => {
                      setOpen(false);
                      onSelectNotification?.(n);
                    }}
                    className={`flex w-full items-start gap-2.5 border-b border-slate-50 px-4 py-3 text-left transition hover:bg-slate-50 active:bg-slate-100 ${
                      n.leida ? '' : 'bg-brand-50/60'
                    }`}
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-600">
                      <Icon size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800">{n.titulo}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-4 text-slate-500">{n.cuerpo}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">{timeAgo(n.creado_en)}</p>
                    </div>
                    <ChevronRight size={15} className="mt-2 shrink-0 text-slate-300" />
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
