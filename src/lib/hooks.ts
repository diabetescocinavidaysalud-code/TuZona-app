import { useEffect, useState, useCallback } from 'react';
import type {
  Afiliacion,
  Chat,
  Conversacion,
  Courier,
  DeliveryRequest as DeliveryRequestRow,
  InviteProgress,
  ListingChallenge,
  MensajeChat,
  Notificacion,
  Pedido,
  Perfil,
  Producto,
  ProductoConVendedor,
  ReferralEarning,
  RetoProgreso,
  Scope,
  Seller,
  SolicitudDelivery,
} from '@/lib/types';
import { supabase } from '@/lib/supabase';

export function useProductos(scope: Scope | 'all', categoria: string | null, search: string) {
  const [productos, setProductos] = useState<ProductoConVendedor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProductos = useCallback(async () => {
    setLoading(true);
    setError(null);
    let query = supabase
      .from('productos')
      .select('*, perfiles(*)')
      .order('destacado', { ascending: false })
      .order('creado_en', { ascending: false });
    if (scope !== 'all') query = query.eq('alcance', scope);
    if (categoria) query = query.eq('categoria', categoria);
    if (search.trim()) query = query.ilike('titulo', `%${search.trim()}%`);
    const { data, error: err } = await query;
    if (err) setError('No se pudieron cargar los productos. Revisa tu conexión.');
    setProductos((data ?? []) as unknown as ProductoConVendedor[]);
    setLoading(false);
  }, [scope, categoria, search]);

  useEffect(() => {
    const t = setTimeout(fetchProductos, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [fetchProductos, search]);

  return { productos, loading, error, refresh: fetchProductos };
}

export function useStories() {
  const [stories, setStories] = useState<{ id: string; image_url: string; label: string }[]>([]);
  useEffect(() => {
    supabase.from('stories').select('*').then(({ data }) => setStories(data ?? []));
  }, []);
  return stories;
}

export function useReviews(sellerId: string | null) {
  const [reviews, setReviews] = useState<
    { id: string; author: string; rating: number; comment: string }[]
  >([]);
  useEffect(() => {
    if (!sellerId) return;
    supabase
      .from('reviews')
      .select('*')
      .eq('seller_id', sellerId)
      .order('created_at', { ascending: false })
      .then(({ data }) => setReviews(data ?? []));
  }, [sellerId]);
  return reviews;
}

export function useChats() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchChats = useCallback(async () => {
    const { data } = await supabase
      .from('chats')
      .select('*, seller:sellers(*), messages(*)')
      .order('created_at', { ascending: false });
    setChats((data ?? []) as unknown as Chat[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  return { chats, loading, refresh: fetchChats };
}

export function useSolicitudesDelivery(localidad: string | null) {
  const [solicitudes, setSolicitudes] = useState<SolicitudDelivery[]>([]);

  const fetchSolicitudes = useCallback(async () => {
    let query = supabase
      .from('solicitudes_delivery')
      .select('*')
      .order('creado_en', { ascending: false });
    if (localidad) query = query.eq('localidad', localidad);
    const { data } = await query;
    setSolicitudes(data ?? []);
  }, [localidad]);

  useEffect(() => {
    fetchSolicitudes();
    const channel = supabase.channel('solicitudes-delivery');
    channel.on(
      'postgres_changes' as never,
      { event: '*', table: 'solicitudes_delivery' } as never,
      () => {
        fetchSolicitudes();
      },
    );
    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchSolicitudes]);

  return { solicitudes, refresh: fetchSolicitudes };
}

export function useMisAfiliaciones(userId: string | null) {
  const [afiliaciones, setAfiliaciones] = useState<Afiliacion[]>([]);
  const fetchAfiliaciones = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from('afiliaciones')
      .select('*')
      .eq('usuario_id', userId);
    setAfiliaciones(data ?? []);
  }, [userId]);
  useEffect(() => {
    fetchAfiliaciones();
  }, [fetchAfiliaciones]);
  return { afiliaciones, refresh: fetchAfiliaciones };
}

export function useRetosProgreso(afiliadoId: string | null) {
  const [retos, setRetos] = useState<(RetoProgreso & { titulo: string })[]>([]);
  const fetchRetos = useCallback(async () => {
    if (!afiliadoId) return;
    const { data } = await supabase
      .from('retos_progreso')
      .select('*, productos(titulo)')
      .eq('afiliado_id', afiliadoId);
    setRetos(
      (data ?? []).map((r: { productos?: { titulo?: string } }) => ({
        ...(r as unknown as RetoProgreso),
        titulo: r.productos?.titulo ?? 'Producto',
      })),
    );
  }, [afiliadoId]);
  useEffect(() => {
    fetchRetos();
  }, [fetchRetos]);
  return { retos, refresh: fetchRetos };
}

export function useNotificaciones(userId: string | null) {
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);

  const fetchNotificaciones = useCallback(async () => {
    if (!userId) {
      setNotificaciones([]);
      return;
    }
    const { data } = await supabase
      .from('notificaciones')
      .select('*')
      .eq('usuario_id', userId)
      .order('creado_en', { ascending: false })
      .limit(30);
    setNotificaciones((data ?? []) as Notificacion[]);
  }, [userId]);

  useEffect(() => {
    fetchNotificaciones();
    if (!userId) return;
    const channel = supabase.channel(`notificaciones-${userId}`);
    channel.on(
      'postgres_changes' as never,
      { event: '*', table: 'notificaciones', filter: `usuario_id=eq.${userId}` } as never,
      () => {
        fetchNotificaciones();
      },
    );
    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchNotificaciones, userId]);

  const unread = notificaciones.filter((n) => !n.leida).length;

  async function markAllRead() {
    if (!userId) return;
    await supabase
      .from('notificaciones')
      .update({ leida: true })
      .eq('usuario_id', userId)
      .eq('leida', false);
    fetchNotificaciones();
  }

  return { notificaciones, unread, refresh: fetchNotificaciones, markAllRead };
}

export function useMisPedidos(compradorId: string | null) {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);

  const fetchPedidos = useCallback(async () => {
    if (!compradorId) {
      setPedidos([]);
      return;
    }
    const { data } = await supabase
      .from('pedidos')
      .select('*, producto:productos(id, titulo, fotos, moneda, vendedor_id)')
      .eq('comprador_id', compradorId)
      .order('creado_en', { ascending: false });
    setPedidos((data ?? []) as unknown as Pedido[]);
  }, [compradorId]);

  useEffect(() => {
    fetchPedidos();
    if (!compradorId) return;
    const channel = supabase.channel(`pedidos-comprador-${compradorId}`);
    channel.on(
      'postgres_changes' as never,
      { event: '*', table: 'pedidos' } as never,
      () => {
        fetchPedidos();
      },
    );
    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchPedidos, compradorId]);

  return { pedidos, refresh: fetchPedidos };
}

export function usePedidosRecibidos(vendedorId: string | null) {
  const [pedidos, setPedidos] = useState<(Pedido & { producto: { titulo: string } | null })[]>([]);

  const fetchPedidos = useCallback(async () => {
    if (!vendedorId) {
      setPedidos([]);
      return;
    }
    const { data: mios } = await supabase
      .from('productos')
      .select('id')
      .eq('vendedor_id', vendedorId);
    const ids = (mios ?? []).map((p: { id: string }) => p.id);
    if (ids.length === 0) {
      setPedidos([]);
      return;
    }
    const { data } = await supabase
      .from('pedidos')
      .select('*, producto:productos(titulo)')
      .in('producto_id', ids)
      .order('creado_en', { ascending: false });
    setPedidos((data ?? []) as unknown as (Pedido & { producto: { titulo: string } | null })[]);
  }, [vendedorId]);

  useEffect(() => {
    fetchPedidos();
    if (!vendedorId) return;
    const channel = supabase.channel(`pedidos-vendedor-${vendedorId}`);
    channel.on(
      'postgres_changes' as never,
      { event: '*', table: 'pedidos' } as never,
      () => {
        fetchPedidos();
      },
    );
    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchPedidos, vendedorId]);

  return { pedidos, refresh: fetchPedidos };
}

export function useConversaciones(userId: string | null) {
  const [conversaciones, setConversaciones] = useState<Conversacion[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConversaciones = useCallback(async () => {
    if (!userId) {
      setConversaciones([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('conversaciones')
      .select(`
        *,
        producto:productos(id, titulo, fotos, precio, moneda),
        comprador:perfiles!conversaciones_comprador_id_fkey(*),
        vendedor:perfiles!conversaciones_vendedor_id_fkey(*)
      `)
      .or(`comprador_id.eq.${userId},vendedor_id.eq.${userId}`)
      .order('ultimo_mensaje_en', { ascending: false });
    setConversaciones((data ?? []) as unknown as Conversacion[]);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchConversaciones();
    if (!userId) return;
    const channel = supabase.channel(`conversaciones-${userId}`);
    channel.on(
      'postgres_changes' as never,
      { event: '*', table: 'conversaciones' } as never,
      () => {
        fetchConversaciones();
      },
    );
    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchConversaciones, userId]);

  return { conversaciones, loading, refresh: fetchConversaciones };
}

export function useMensajes(conversacionId: string | null) {
  const [mensajes, setMensajes] = useState<MensajeChat[]>([]);

  const fetchMensajes = useCallback(async () => {
    if (!conversacionId) {
      setMensajes([]);
      return;
    }
    const { data } = await supabase
      .from('mensajes_chat')
      .select('*')
      .eq('conversacion_id', conversacionId)
      .order('creado_en', { ascending: true });
    setMensajes((data ?? []) as MensajeChat[]);
  }, [conversacionId]);

  useEffect(() => {
    fetchMensajes();
    if (!conversacionId) return;
    const channel = supabase.channel(`mensajes-${conversacionId}`);
    channel.on(
      'postgres_changes' as never,
      { event: 'INSERT', table: 'mensajes_chat', filter: `conversacion_id=eq.${conversacionId}` } as never,
      () => {
        fetchMensajes();
      },
    );
    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchMensajes, conversacionId]);

  return { mensajes, refresh: fetchMensajes };
}

export async function fetchProducto(id: string): Promise<ProductoConVendedor | null> {
  const { data } = await supabase
    .from('productos')
    .select('*, perfiles(*)')
    .eq('id', id)
    .maybeSingle();
  return (data as unknown as ProductoConVendedor) ?? null;
}

export function courierFee(distanciaKm: number | null): number {
  return Math.round(30 + (distanciaKm ?? 1) * 12);
}

export function useMyProfile(): Seller | null {
  const [me, setMe] = useState<Seller | null>(null);
  useEffect(() => {
    supabase
      .from('sellers')
      .select('*')
      .eq('is_me', true)
      .maybeSingle()
      .then(({ data }) => setMe((data as unknown as Seller) ?? null));
  }, []);
  return me;
}

export function useMyCourier(): Courier | null {
  const [me, setMe] = useState<Courier | null>(null);
  useEffect(() => {
    supabase
      .from('couriers')
      .select('*')
      .eq('is_me', true)
      .maybeSingle()
      .then(({ data }) => setMe((data as unknown as Courier) ?? null));
  }, []);
  return me;
}

export function useDeliveryRequests() {
  const [requests, setRequests] = useState<DeliveryRequestRow[]>([]);

  const refresh = useCallback(async () => {
    const { data } = await supabase
      .from('delivery_requests')
      .select('*')
      .order('created_at', { ascending: false });
    setRequests((data ?? []) as unknown as DeliveryRequestRow[]);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { requests, refresh };
}

export function useReferralEarnings(sellerId: string | null): ReferralEarning[] {
  const [earnings, setEarnings] = useState<ReferralEarning[]>([]);
  useEffect(() => {
    if (!sellerId) return;
    supabase
      .from('referral_earnings')
      .select('*')
      .eq('seller_id', sellerId)
      .order('created_at', { ascending: false })
      .then(({ data }) => setEarnings((data ?? []) as unknown as ReferralEarning[]));
  }, [sellerId]);
  return earnings;
}

export function useInviteProgress(sellerId: string | null): InviteProgress | null {
  const [progress, setProgress] = useState<InviteProgress | null>(null);
  useEffect(() => {
    if (!sellerId) return;
    supabase
      .from('invite_progress')
      .select('*')
      .eq('seller_id', sellerId)
      .maybeSingle()
      .then(({ data }) => setProgress((data as unknown as InviteProgress) ?? null));
  }, [sellerId]);
  return progress;
}

export function useChallenges(sellerId: string | null) {
  const [challenges, setChallenges] = useState<(ListingChallenge & { listing_title: string })[]>([]);
  useEffect(() => {
    if (!sellerId) return;
    supabase
      .from('listing_challenges')
      .select('*, listings(title)')
      .eq('seller_id', sellerId)
      .then(({ data }) =>
        setChallenges(
          (data ?? []).map((c: { listings?: { title?: string } }) => ({
            ...(c as unknown as ListingChallenge),
            listing_title: c.listings?.title ?? 'Producto',
          })),
        ),
      );
  }, [sellerId]);
  return { challenges };
}

export type { Producto, Perfil, Conversacion, MensajeChat, Pedido, Notificacion };
