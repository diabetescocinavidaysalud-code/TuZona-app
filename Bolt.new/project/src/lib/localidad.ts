import { useCallback, useState } from 'react';

export const LOCALIDADES = [
  'San Sebastián',
  'San Juan',
  'Maracay',
  'Todo el País (Nacional)',
] as const;

export type Localidad = (typeof LOCALIDADES)[number];

const STORAGE_KEY = 'tuzona:localidad';

export function readStoredLocalidad(): Localidad | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw && (LOCALIDADES as readonly string[]).includes(raw)) return raw as Localidad;
  } catch {
    // localStorage no disponible (navegador privado): se pedirá cada vez.
  }
  return null;
}

export function storeLocalidad(l: Localidad) {
  try {
    localStorage.setItem(STORAGE_KEY, l);
  } catch {
    // sin persistencia disponible; la selección vive solo en memoria
  }
}

export function useLocalidad() {
  const [localidad, setLocalidadState] = useState<Localidad | null>(readStoredLocalidad);

  const setLocalidad = useCallback((l: Localidad) => {
    setLocalidadState(l);
    storeLocalidad(l);
  }, []);

  return { localidad, setLocalidad };
}

export function isNacional(l: Localidad): boolean {
  return l === 'Todo el País (Nacional)';
}
