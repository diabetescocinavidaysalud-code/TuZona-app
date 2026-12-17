# Project memory

## Product intent & audience

- TuZona: marketplace app (Vite + React) where users publish listings, browse/detail them, and manage a profile with identity verification.
- Purchase flow: buyer orders a listing without needing an account; checkout form collects buyer name + WhatsApp and a delivery modality: "Retirar en tienda" (free) or "Mototaxi TuZona" (shows estimated trip fare).
- Deliveries are handled by connected mototaxi drivers who see ride alerts in their own driver panel.
- Orders are split-viewed in a profile "Pedidos" panel: sellers see sales to dispatch, buyers see their purchases.

## Brand personality & voice

- Spanish-language UI; friendly, direct tone with confirmation dialogs for destructive actions.

## Visual design & UX direction

- Shared image picker utility handles camera/gallery upload with compression (publish and edit).
- Reusable confirmation dialog component for destructive actions (delete listing, delete account).
- Registration UX: eye toggle for password visibility, live "passwords don't match" hint, submit disabled until valid.
- Verification UX: thumbnails of documento/selfie, submit disabled until both loaded; status badge "En revisión (Pendiente)".
- Listing detail replaced the old delivery card with an informative card for the new purchase flow; buy button opens the checkout form.

## Decisions, constraints & rationale

- Verification never auto-approves: DB migration stores document/selfie photos and review status; only a reviewer can approve/reject (column-level security on `verificado`). Rejected users can re-upload.
- Listing edit is a dedicated screen routed in App.tsx, reusing publish form patterns.
- Listing detail reuses `isOwner` to show owner-only edit/delete alongside "Confirmar venta".
- Account deletion requires a server-side RPC that deletes app data (listings, history, profile) and permanently logs out; profile row deletion alone does not remove the auth account.
- Auth context exposes `perfil` / `refreshPerfil` to reflect verification state after submission.
- DB uses RPCs for profile updates; perfiles has column-level permissions preventing users from editing `verificado`/`saldo`.
- Orders start as "En preparación" without notifying anyone; seller marks "Pedido Listo para Retirar" (notifies buyer); only then can buyer trigger "Llamar Mototaxi TuZona Ahora", which alerts mototaxis in real time.
- Bell notifications: seller on purchases and questions; buyer on order ready and mototaxi en route; affiliate on each commission earned.
- Checkout works with or without an account (buyer identified by name + WhatsApp).

## Open questions & assumptions

- Verification approval/rejection still needs a reviewer UI; photos sit pending until then.
- Account deletion is permanent; confirm dialog is the only safeguard.
- Mototaxi availability depends on drivers being online in their driver panel.
- Estimated trip fare shown at checkout is an estimate; actual handling may need validation.