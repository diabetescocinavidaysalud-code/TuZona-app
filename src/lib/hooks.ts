import { useEffect, useState, useCallback } from 'react';
import type {
  Afiliacion,
  Perfil,
  Producto,
  ProductoConVendedor,
  RetoProgreso,
  Scope,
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
  const [chats, setChats] = useState<
    { id: string; comprador_id: string; vendedor_id: string; ultimo_mensaje: string; producto_id: string | null }[]
  >([]);
  const [loading, setLoading] = useState(true);

  const fetchChats = useCallback(async () => {
    const { data } = await supabase
      .from('chats')
      .select('*')
      .order('creado_en', { ascending: false });
    setChats(data ?? []);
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
    const channel = supabase
      .channel('solicitudes-delivery')
      .on(
        'postgres_changes',
        { event: '*', table: 'solicitudes_delivery' },
        () => {
          fetchSolicitudes();
        },
      )
      .subscribe();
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

export type { Producto, Perfil };
