export type Scope = 'local' | 'nacional';
export type CommissionType = 'porcentaje' | 'bono';
export type DeliveryType = 'sin_delivery' | 'propio' | 'externo_tuzona';
export type Moneda = 'Bs' | '$';
export type ModalidadPedido = 'retiro_tienda' | 'mototaxi_tuzona';
export type EstadoPedido =
  | 'en_preparacion'
  | 'listo_para_retirar'
  | 'mototaxi_solicitado'
  | 'en_camino'
  | 'entregado'
  | 'cancelado';
export type EstadoVerificacion = 'ninguno' | 'pendiente' | 'aprobado' | 'rechazado';

export const CATEGORIES = [
  'Comida Rápida',
  'Vehículos',
  'Inmuebles',
  'Accesorios para Vehículos',
  'Repuestos',
  'Tecnología',
  'Computación',
  'Gaming',
  'Electrodomésticos',
  'Hogar',
  'Moda',
  'Ropa',
  'Salud/Belleza',
  'Supermercado',
  'Herramientas y Construcción',
  'Agro',
  'Oficina',
  'Papelería',
  'Bebés',
  'Instrumentos Musicales',
  'Servicios',
  'Usados',
  'Animales',
  'Fitness',
  'Educación',
  'Otras Categorías',
] as const;

export const EMPLOYMENT_CATEGORIES = [
  'Categoría Libre (Con o sin experiencia)',
  'Comida Rápida',
  'Ventas',
  'Motorizado',
  'Repuestos',
  'Mecánica',
  'Salud/Belleza',
  'Tecnología',
  'Computación',
  'Supermercado',
  'Herramientas y Construcción',
  'Agro',
  'Oficina',
  'Atención al cliente',
  'Servicios',
  'Otras Categorías',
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
  nombre_tienda?: string | null;
  telefono: string;
  foto_url: string | null;
  localidad: string;
  verificado: boolean;
  en_linea: boolean;
  ultimo_acceso?: string | null;
  saldo: number;
  doc_cedula_url: string | null;
  selfie_url: string | null;
  estado_verificacion: EstadoVerificacion;
  banco: string | null;
  cedula_rif: string | null;
  telefono_pago_movil: string | null;
  zelle_email: string | null;
  binance_id: string | null;
  direccion_tienda: string | null;
}

export interface Producto {
  id: string;
  vendedor_id: string;
  titulo: string;
  descripcion: string | null;
  categoria: string;
  estado: string;
  precio: number;
  moneda: Moneda;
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
  publicado?: boolean;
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
  pedido_id: string | null;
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

export interface Conversacion {
  id: string;
  producto_id: string;
  comprador_id: string;
  vendedor_id: string;
  ultimo_mensaje: string;
  ultimo_mensaje_en: string;
  creado_en: string;
  producto: Pick<Producto, 'id' | 'titulo' | 'fotos' | 'precio' | 'moneda'> | null;
  comprador: Perfil | null;
  vendedor: Perfil | null;
}

export interface MensajeChat {
  id: string;
  conversacion_id: string;
  autor_id: string;
  texto: string;
  creado_en: string;
}

export interface Pedido {
  id: string;
  producto_id: string;
  comprador_id: string | null;
  afiliado_id?: string | null;
  nombre: string;
  whatsapp: string;
  direccion_entrega: string | null;
  modalidad: ModalidadPedido;
  estado: EstadoPedido;
  tarifa: number;
  total: number;
  moneda: Moneda;
  pago_confirmado?: boolean;
  tienda_direccion: string | null;
  listo_en: string | null;
  creado_en: string;
  producto?: Pick<Producto, 'id' | 'titulo' | 'fotos' | 'moneda' | 'vendedor_id' | 'comision' | 'comision_tipo' | 'comision_valor'> | null;
}

export type TipoNotificacion =
  | 'nueva_compra'
  | 'pregunta'
  | 'mensaje'
  | 'pedido_listo'
  | 'mototaxi_en_camino'
  | 'venta_afiliada'
  | 'empleo_rubro'
  | 'postulante_vacante';

export interface Notificacion {
  id: string;
  usuario_id: string;
  tipo: TipoNotificacion;
  titulo: string;
  cuerpo: string;
  leida: boolean;
  referencia_id: string | null;
  creado_en: string;
}

export interface VentaConfirmada {
  id: string;
  producto_id: string;
  vendedor_id: string;
  afiliado_id: string | null;
  monto: number;
  comision: number;
  creado_en: string;
  producto?: { titulo: string; moneda: Moneda } | null;
}
