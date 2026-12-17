import { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Camera,
  Clock,
  Copy,
  Flame,
  Loader2,
  Pencil,
  RefreshCw,
  Share2,
  ShieldCheck,
  Star,
  Trash2,
  TrendingUp,
  UserX,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { daysUntil } from '@/lib/format';
import { compressImage } from '@/lib/image';
import ConfirmDialog from '@/components/ConfirmDialog';
import CourierPanel from '@/components/CourierPanel';
import EarningsPanel from '@/components/EarningsPanel';
import OrdersPanel from '@/components/OrdersPanel';
import type { ProductoConVendedor, Seller } from '@/lib/types';

export default function ProfileScreen({
  onOpenListing,
  onEditListing,
}: {
  onOpenListing: (id: string) => void;
  onEditListing: (listing: ProductoConVendedor) => void;
}) {
  const { session, perfil, refreshPerfil } = useAuth();
  const [mine, setMine] = useState<ProductoConVendedor[]>([]);
  const [docFile, setDocFile] = useState<string | null>(null);
  const [selfieFile, setSelfieFile] = useState<string | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [uploadingSelfie, setUploadingSelfie] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifError, setVerifError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [renewed, setRenewed] = useState<string | null>(null);
  const [featured, setFeatured] = useState<string | null>(null);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [bankOpen, setBankOpen] = useState(false);
  const [banco, setBanco] = useState(perfil?.banco ?? '');
  const [cedulaRif, setCedulaRif] = useState(perfil?.cedula_rif ?? '');
  const [telefonoPagoMovil, setTelefonoPagoMovil] = useState(perfil?.telefono_pago_movil ?? '');
  const [zelleEmail, setZelleEmail] = useState(perfil?.zelle_email ?? '');
  const [binanceId, setBinanceId] = useState(perfil?.binance_id ?? '');
  const [direccionTienda, setDireccionTienda] = useState(perfil?.direccion_tienda ?? '');
  const [savingBank, setSavingBank] = useState(false);
  const [bankSaved, setBankSaved] = useState(false);
  const docInputRef = useRef<HTMLInputElement>(null);
  const selfieInputRef = useRef<HTMLInputElement>(null);

  async function loadMine() {
    if (!perfil) return;
    const { data } = await supabase
      .from('productos')
      .select('*, perfiles(*)')
      .eq('vendedor_id', perfil.id)
      .order('creado_en', { ascending: false });
    setMine((data ?? []) as unknown as ProductoConVendedor[]);
  }

  useEffect(() => {
    loadMine();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfil?.id]);

  if (!perfil || !session) {
    return (
      <div className="px-4 pt-10 text-center">
        <p className="text-sm font-semibold text-slate-600">Inicia sesión para ver tu perfil de vendedor.</p>
        <p className="mt-1 text-xs text-slate-400">
          Explorar y comprar no requiere cuenta. Con cuenta puedes publicar, vender y afiliarte.
        </p>
        <button
          onClick={() => (window.location.hash = '#auth')}
          className="mt-4 rounded-full bg-brand-500 px-5 py-2.5 text-xs font-bold text-white"
        >
          Iniciar sesión / Crear cuenta
        </button>
      </div>
    );
  }

  const me: Seller = {
    id: perfil.id,
    name: perfil.nombre,
    avatar_url: perfil.foto_url,
    verified: perfil.verificado,
    online: perfil.en_linea,
    rating: 5,
    reviews_count: 0,
    schedule: null,
    zone: perfil.localidad,
    is_me: true,
  };

  async function renew(id: string) {
    setRenewed(id);
    const expires = new Date(Date.now() + 15 * 86_400_000).toISOString();
    await supabase.from('productos').update({ expira_en: expires }).eq('id', id);
    loadMine();
  }

  async function feature(id: string) {
    setFeatured(id);
    await supabase.from('productos').update({ destacado: true }).eq('id', id);
    loadMine();
  }

  async function submitVerification() {
    if (!docFile || !selfieFile) return;
    setVerifying(true);
    setVerifError(null);
    const { error: err } = await supabase.rpc('solicitar_verificacion', {
      p_doc: docFile,
      p_selfie: selfieFile,
    });
    setVerifying(false);
    if (err) {
      setVerifError('No se pudo enviar la solicitud. Intenta de nuevo.');
      return;
    }
    await refreshPerfil();
  }

  async function deleteListing() {
    if (!deleteId || deleting) return;
    setDeleting(true);
    const { error: err } = await supabase.from('productos').delete().eq('id', deleteId);
    setDeleting(false);
    if (err) return;
    setDeleteId(null);
    loadMine();
  }

  async function deleteAccount() {
    if (deletingAccount) return;
    setDeletingAccount(true);
    setAccountError(null);
    const { error: err } = await supabase.rpc('dar_de_baja_cuenta');
    if (err) {
      setDeletingAccount(false);
      setAccountError('No se pudo dar de baja la cuenta. Intenta de nuevo.');
      return;
    }
    await supabase.auth.signOut();
    window.location.hash = '';
    window.location.reload();
  }

  const totalViews = mine.reduce((s, l) => s + l.vistas, 0);

  async function saveBankData() {
    if (!perfil) return;
    setSavingBank(true);
    setBankSaved(false);
    const { error: err } = await supabase
      .from('perfiles')
      .update({
        banco: banco.trim() || null,
        cedula_rif: cedulaRif.trim() || null,
        telefono_pago_movil: telefonoPagoMovil.trim() || null,
        zelle_email: zelleEmail.trim() || null,
        binance_id: binanceId.trim() || null,
        direccion_tienda: direccionTienda.trim() || null,
      })
      .eq('id', perfil.id);
    setSavingBank(false);
    if (!err) {
      setBankSaved(true);
      await refreshPerfil();
      setTimeout(() => setBankSaved(false), 2500);
    }
  }

  const verificationForm = (
    <div className="mt-2">
      <p className="text-xs text-slate-500">
        Sube una foto de tu documento de identidad y una selfie. Un revisor las evaluará antes de otorgar la
        insignia.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => docInputRef.current?.click()}
          disabled={uploadingDoc}
          className="flex flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 active:scale-[0.99] disabled:opacity-60"
        >
          {uploadingDoc ? (
            <Loader2 size={14} className="animate-spin" />
          ) : docFile ? (
            <img src={docFile} alt="Documento" className="h-10 w-full rounded-lg object-cover" />
          ) : (
            <>
              <Camera size={14} /> Documento (cédula)
            </>
          )}
        </button>
        <button
          onClick={() => selfieInputRef.current?.click()}
          disabled={uploadingSelfie}
          className="flex flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 active:scale-[0.99] disabled:opacity-60"
        >
          {uploadingSelfie ? (
            <Loader2 size={14} className="animate-spin" />
          ) : selfieFile ? (
            <img src={selfieFile} alt="Selfie" className="h-10 w-full rounded-lg object-cover" />
          ) : (
            <>
              <Camera size={14} /> Selfie
            </>
          )}
        </button>
      </div>
      <input
        ref={docInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          setUploadingDoc(true);
          try {
            setDocFile(await compressImage(file));
          } catch {
            setVerifError('No se pudo procesar la foto del documento.');
          }
          setUploadingDoc(false);
        }}
      />
      <input
        ref={selfieInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          setUploadingSelfie(true);
          try {
            setSelfieFile(await compressImage(file));
          } catch {
            setVerifError('No se pudo procesar la selfie.');
          }
          setUploadingSelfie(false);
        }}
      />
      {verifError && <p className="mt-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-600">{verifError}</p>}
      <button
        onClick={submitVerification}
        disabled={verifying || !docFile || !selfieFile}
        className="mt-3 w-full rounded-full bg-emerald-500 py-2.5 text-xs font-bold text-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {verifying ? 'Enviando…' : !docFile || !selfieFile ? 'Sube ambas fotos para enviar' : 'Enviar a verificación'}
      </button>
      <p className="mt-2 text-center text-[11px] text-slate-400">
        La verificación la realiza un revisor humano; no es automática.
      </p>
    </div>
  );

  return (
    <div className="px-4 pb-4 pt-4">
      {/* Encabezado del perfil */}
      <div className="rounded-2xl bg-white p-4 shadow-card">
        <div className="flex items-center gap-4">
          {me.avatar_url && (
            <img src={me.avatar_url} alt={me.name} className="h-16 w-16 rounded-full object-cover ring-4 ring-brand-100" />
          )}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
              {me.name}
              {me.verified && <BadgeCheck size={18} className="text-emerald-600" />}
            </p>
            <p className="text-xs text-slate-500">{me.zone} · Miembro de TuZona</p>
            <div className="mt-1 flex items-center gap-1">
              <Star size={13} className="fill-amber-400 text-amber-400" />
              <span className="text-xs font-bold text-slate-700">{me.rating}</span>
              <span className="text-xs text-slate-400">({me.reviews_count} reseñas)</span>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 py-3">
            <p className="text-lg font-extrabold text-slate-900">{mine.length}</p>
            <p className="text-[11px] text-slate-500">Publicaciones</p>
          </div>
          <div className="rounded-xl bg-slate-50 py-3">
            <p className="text-lg font-extrabold text-slate-900">{totalViews}</p>
            <p className="text-[11px] text-slate-500">Vistas totales</p>
          </div>
          <div className="rounded-xl bg-slate-50 py-3">
            <p className="text-lg font-extrabold text-emerald-600">{mine.filter((l) => l.delivery).length}</p>
            <p className="text-[11px] text-slate-500">Con delivery</p>
          </div>
        </div>
      </div>

      {/* Datos de cobro de la tienda */}
      <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
        <button onClick={() => setBankOpen((v) => !v)} className="flex w-full items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Wallet size={16} className="text-emerald-600" /> Datos de cobro de la tienda
          </p>
          <span className="text-[11px] font-bold text-brand-600">{bankOpen ? 'Ocultar' : 'Configurar'}</span>
        </button>
        {!bankOpen ? (
          perfil.direccion_tienda && (
            <p className="mt-2 rounded-xl bg-slate-50 p-3 text-[11px] font-semibold text-slate-600">
              Retiro en: {perfil.direccion_tienda}
            </p>
          )
        ) : (
          <div className="mt-3 space-y-2">
            <p className="text-[11px] leading-4 text-slate-400">
              Estos datos se le muestran al comprador con un botón de copiar al ver tu anuncio.
            </p>
            <input
              value={banco}
              onChange={(e) => setBanco(e.target.value)}
              placeholder="Banco (ej. Banco de Venezuela, Mercantil…)"
              className="w-full rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none"
            />
            <input
              value={cedulaRif}
              onChange={(e) => setCedulaRif(e.target.value)}
              placeholder="Cédula o RIF del titular"
              className="w-full rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none"
            />
            <input
              value={telefonoPagoMovil}
              onChange={(e) => setTelefonoPagoMovil(e.target.value)}
              placeholder="Teléfono de Pago Móvil (ej. 0412-5550000)"
              inputMode="tel"
              className="w-full rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none"
            />
            <input
              value={zelleEmail}
              onChange={(e) => setZelleEmail(e.target.value)}
              placeholder="Correo Zelle (para pagos en $)"
              type="email"
              className="w-full rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none"
            />
            <input
              value={binanceId}
              onChange={(e) => setBinanceId(e.target.value)}
              placeholder="ID de Binance (opcional)"
              className="w-full rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none"
            />
            <textarea
              value={direccionTienda}
              onChange={(e) => setDireccionTienda(e.target.value)}
              placeholder="Dirección exacta de la tienda / retiro (calle, casa, local, referencia…)"
              rows={2}
              className="w-full resize-none rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm outline-none"
            />
            <button
              onClick={saveBankData}
              disabled={savingBank}
              className={`w-full rounded-full py-2.5 text-xs font-bold text-white active:scale-[0.99] disabled:opacity-60 ${
                bankSaved ? 'bg-emerald-500' : 'bg-brand-500'
              }`}
            >
              {savingBank ? 'Guardando…' : bankSaved ? '¡Datos guardados!' : 'Guardar datos de cobro'}
            </button>
          </div>
        )}
      </div>

      {/* Verificación de identidad */}
      <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
        <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <ShieldCheck size={16} className="text-emerald-600" /> Verificación de Identidad
        </p>
        {perfil.estado_verificacion === 'aprobado' || me.verified ? (
          <p className="mt-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
            Tu identidad está verificada. Los compradores confían más en ti.
          </p>
        ) : perfil.estado_verificacion === 'pendiente' ? (
          <p className="mt-2 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-700">
            Tus documentos fueron recibidos y están <b>En revisión (Pendiente)</b>. Te avisaremos cuando un revisor
            los apruebe. Esto no es automático.
          </p>
        ) : perfil.estado_verificacion === 'rechazado' ? (
          <div className="mt-2">
            <p className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-600">
              Tu verificación fue rechazada. Puedes subir tus fotos nuevamente.
            </p>
            {verificationForm}
          </div>
        ) : (
          verificationForm
        )}
      </div>

      {/* Mis publicaciones */}
      <div className="mt-4">
        <h2 className="mb-2 text-sm font-bold text-slate-800">Mis Publicaciones</h2>
        {mine.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-400 shadow-card">
            Aún no tienes publicaciones. ¡Publica tu primer anuncio desde la pestaña +
          </p>
        ) : (
          <div className="space-y-3">
            {mine.map((l) => {
              const dLeft = daysUntil(l.expira_en);
              const urgent = dLeft <= 1;
              return (
                <div key={l.id} className="rounded-2xl bg-white p-3 shadow-card">
                  <div className="flex gap-3">
                    <img
                      src={l.fotos[0]}
                      alt=""
                      className="h-16 w-16 cursor-pointer rounded-xl object-cover"
                      onClick={() => onOpenListing(l.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900">{l.titulo}</p>
                      <p className="text-sm font-extrabold text-brand-600">
                        Bs {l.precio.toLocaleString('es-VE')}
                      </p>
                      <p className={`mt-0.5 flex items-center gap-1 text-[11px] font-semibold ${urgent ? 'text-red-500' : 'text-slate-400'}`}>
                        <Clock size={11} />
                        {dLeft <= 0 ? 'Caduca hoy' : `Caduca en ${dLeft} ${dLeft === 1 ? 'día' : 'días'}`}
                      </p>
                    </div>
                    {l.destacado && (
                      <span className="self-start rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">
                        Destacado
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      onClick={() => onEditListing(l)}
                      className="flex items-center gap-1 rounded-full bg-brand-100 px-3 py-1.5 text-[11px] font-bold text-brand-700 active:scale-95"
                    >
                      <Pencil size={12} /> Editar
                    </button>
                    <button
                      onClick={() => setDeleteId(l.id)}
                      className="flex items-center gap-1 rounded-full bg-red-100 px-3 py-1.5 text-[11px] font-bold text-red-600 active:scale-95"
                    >
                      <Trash2 size={12} /> Eliminar
                    </button>
                    <button
                      onClick={() => renew(l.id)}
                      className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600 active:scale-95"
                    >
                      <RefreshCw size={12} /> {renewed === l.id ? '¡Renovado!' : 'Renovar'}
                    </button>
                    <button
                      onClick={() => feature(l.id)}
                      className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1.5 text-[11px] font-bold text-amber-700 active:scale-95"
                    >
                      <Flame size={12} /> {l.destacado ? 'Ya destacado' : 'Destacar anuncio'}
                    </button>
                    <button
                      onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/?ref=${l.id}&aff=5`).catch(() => {})}
                      className="flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1.5 text-[11px] font-bold text-emerald-700 active:scale-95"
                    >
                      {featured === l.id ? <Copy size={12} /> : <Share2 size={12} />}
                      Compartir como afiliado
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Ganancias y premios */}
      <EarningsPanel me={me} />

      {/* Pedidos: ventas por despachar y mis compras */}
      <OrdersPanel />

      {/* Repartidor local */}
      <CourierPanel />

      {/* Métricas */}
      <div className="mt-4 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 p-4 text-white shadow-card">
        <p className="flex items-center gap-2 text-sm font-bold">
          <TrendingUp size={16} /> Rendimiento de tus anuncios
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-white/15 p-3">
            <p className="text-xl font-extrabold">{totalViews}</p>
            <p className="text-[11px] opacity-80">Visitas este mes</p>
          </div>
          <div className="rounded-xl bg-white/15 p-3">
            <p className="text-xl font-extrabold">{mine.filter((l) => l.destacado).length}</p>
            <p className="text-[11px] opacity-80">Anuncios destacados</p>
          </div>
        </div>
      </div>
      {/* Dar de baja la cuenta */}
      <div className="mt-4 rounded-2xl border border-red-100 bg-white p-4 shadow-card">
        <p className="flex items-center gap-2 text-sm font-bold text-red-600">
          <UserX size={16} /> Zona de cuenta
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Dar de baja tu cuenta elimina permanentemente tu perfil, todas tus publicaciones y tu historial. Esta
          acción no se puede deshacer.
        </p>
        {accountError && <p className="mt-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-600">{accountError}</p>}
        <button
          onClick={() => setShowDeleteAccount(true)}
          className="mt-3 w-full rounded-full border border-red-300 py-2.5 text-xs font-bold text-red-500 active:scale-[0.99]"
        >
          Dar de baja mi cuenta
        </button>
      </div>

      {/* Confirmaciones */}
      {deleteId && (
        <ConfirmDialog
          title="Eliminar publicación"
          message="¿Seguro que quieres eliminar este anuncio? Esta acción no se puede deshacer."
          confirmLabel="Eliminar"
          danger
          busy={deleting}
          onConfirm={deleteListing}
          onCancel={() => setDeleteId(null)}
        />
      )}
      {showDeleteAccount && (
        <ConfirmDialog
          title="Dar de baja mi cuenta"
          message="Se eliminarán tu perfil, tus publicaciones y todo tu historial en TuZona, y perderás acceso a tu cuenta. Esta acción es permanente."
          confirmLabel="Dar de baja definitivamente"
          danger
          busy={deletingAccount}
          onConfirm={deleteAccount}
          onCancel={() => setShowDeleteAccount(false)}
        />
      )}
    </div>
  );
}
