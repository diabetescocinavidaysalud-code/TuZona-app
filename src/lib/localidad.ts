import { useCallback, useState } from 'react';
import { NACIONAL } from './venezuela';

export type Localidad = string;

const STORAGE_KEY = 'tuzona:localidad';

export function readStoredLocalidad(): Localidad | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return raw;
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
  return l === NACIONAL;
}
