export type Scope = 'local' | 'nacional';
export type CommissionType = 'porcentaje' | 'bono';
export type DeliveryType = 'sin_delivery' | 'propio' | 'externo_tuzona';

export const CATEGORIES = [
  'Comida Rápida',
  'Usados',
  'Hogar',
  'Tecnología',
  'Repuestos',
  'Servicios',
  'Salud/Belleza',
  'Animales',
  'Fitness',
  'Educación',
] as const;

export const EMPLOYMENT_CATEGORIES = [
  'Comida rápida',
  'Ventas',
  'Motorizado',
  'Mecánica',
  'Belleza',
  'Atención al cliente',
  'Oficios varios',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type EmploymentCategory = (typeof EMPLOYMENT_CATEGORIES)[number];

export const CONDITIONS = ['Nuevo', 'Usado', 'Comida del día', 'Servicio'] as const;
export type Condition = (typeof CONDITIONS)[number];

export const PAYMENT_METHODS = ['Pago Móvil', 'Efectivo', 'Divisas', 'Transferencia'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface Seller {
  id: string;
  name: string;
  avatar_url: string | null;
  verified: boolean;
  online: boolean;
  rating: number;
  reviews_count: number;
  schedule: string | null;
  zone: string | null;
  is_me: boolean;
}

export interface Listing {
  id: string;
  seller_id: string;
  title: string;
  description: string | null;
  category: string;
  condition: string;
  price: number;
  scope: Scope;
  payment_methods: string[];
  schedule: string | null;
  delivery: boolean;
  delivery_cost: number;
  affiliate_commission: number;
  photos: string[];
  video_url: string | null;
  featured: boolean;
  online: boolean;
  distance_km: number | null;
  rating: number;
  reviews_count: number;
  views: number;
  created_at: string;
  expires_at: string;
  challenge_goal: number | null;
  challenge_prize: string | null;
}

export interface ListingWithSeller extends Listing {
  seller: Seller | null;
}

export interface Story {
  id: string;
  seller_id: string | null;
  image_url: string;
  label: string;
}

export interface Review {
  id: string;
  seller_id: string;
  listing_id: string | null;
  author: string;
  rating: number;
  comment: string;
}

export interface Chat {
  id: string;
  seller_id: string;
  last_message: string;
  unread: number;
  created_at: string;
  seller?: Seller | null;
  messages?: Message[];
}

export interface Message {
  id: string;
  chat_id: string;
  sender: 'me' | 'them';
  text: string;
  created_at: string;
}

export interface Courier {
  id: string;
  name: string;
  avatar_url: string | null;
  vehicle: 'moto' | 'bicicleta';
  online: boolean;
  rating: number;
  zone: string | null;
  is_me: boolean;
}

export interface DeliveryRequest {
  id: string;
  title: string;
  pickup: string;
  dropoff: string;
  distance_km: number;
  earning: number;
  status: 'abierta' | 'aceptada' | 'entregada';
  courier_id: string | null;
}

export interface ReferralEarning {
  id: string;
  seller_id: string;
  listing_title: string;
  buyer: string;
  amount: number;
  kind: 'venta' | 'invitacion' | 'premio';
  created_at: string;
}

export interface InviteProgress {
  id: string;
  seller_id: string;
  invited: number;
  goal: number;
  reward_claimed: boolean;
}

export interface ListingChallenge {
  id: string;
  listing_id: string;
  seller_id: string;
  goal: number;
  buyers: number;
  prize: string;
  claimed: boolean;
}

export interface Perfil {
  id: string;
  nombre: string;
  telefono: string;
  foto_url: string | null;
  localidad: string;
  verificado: boolean;
  en_linea: boolean;
  saldo: number;
}

export interface Producto {
  id: string;
  vendedor_id: string;
  titulo: string;
  descripcion: string | null;
  categoria: string;
  estado: string;
  precio: number;
  alcance: 'local' | 'nacional';
  metodos_pago: string[];
  horario: string | null;
  delivery: boolean;
  delivery_costo: number;
  tipo_delivery: DeliveryType;
  comision: number;
  comision_tipo: CommissionType;
  comision_valor: number;
  reto_meta: number | null;
  reto_premio: string | null;
  fotos: string[];
  video_url: string | null;
  destacado: boolean;
  en_linea: boolean;
  distancia_km: number | null;
  calificacion: number;
  num_resenas: number;
  vistas: number;
  creado_en: string;
  expira_en: string;
}

export interface ProductoConVendedor extends Producto {
  perfiles: Perfil | null;
}

export interface SolicitudDelivery {
  id: string;
  producto_id: string | null;
  comprador_id: string;
  vendedor_id: string;
  titulo: string;
  retiro: string;
  entrega: string;
  distancia_km: number;
  tarifa: number;
  estado: 'pendiente' | 'captada' | 'entregada' | 'cancelada';
  captada_por: string | null;
  localidad: string;
  creado_en: string;
}

export interface Afiliacion {
  id: string;
  usuario_id: string;
  producto_id: string;
  codigo: string;
}

export interface RetoProgreso {
  id: string;
  producto_id: string;
  afiliado_id: string;
  meta: number;
  clientes: number;
  premio: string;
  reclamado: boolean;
}
