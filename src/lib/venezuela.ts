export type EstadoZona = { estado: string; municipios: string[] };

export const NACIONAL = 'Todo el País (Nacional)';

export const VENEZUELA: EstadoZona[] = [
  {
    estado: 'Distrito Capital',
    municipios: ['Libertador'],
  },
  {
    estado: 'Amazonas',
    municipios: ['Alto Orinoco', 'Atabapo', 'Atures', 'Autana', 'Manapiare', 'Maroa', 'Río Negro'],
  },
  {
    estado: 'Anzoátegui',
    municipios: [
      'Anaco', 'Aragua de Barcelona', 'Bolívar', 'Cajigal', 'Diego Bautista Urbaneja',
      'Fernando de Peñalver', 'Francisco de Miranda', 'Guanipa', 'Independencia', 'Juan Antonio Sotillo',
      'Libertad', 'Manuel Ezequiel Bruzual', 'Pedro María Freites', 'Píritu', 'Sir Arthur McGregor', 'Simón Rodríguez',
    ],
  },
  {
    estado: 'Apure',
    municipios: ['Achaguas', 'Biruaca', 'Muñoz', 'Páez', 'Pedro Camejo', 'Rómulo Gallegos', 'San Fernando'],
  },
  {
    estado: 'Aragua',
    municipios: [
      'Bolívar', 'Camatagua', 'Francisco Linares Alcántara', 'Girardot', 'José Ángel Lamas',
      'José Félix Ribas', 'José Rafael Revenga', 'Libertador', 'Maracay', 'Mario Briceño Iragorry',
      'Ocumare de la Costa de Oro', 'San Casimiro', 'San Sebastián', 'Santiago Mariño', 'Santos Michelena',
      'Sucre', 'Turmero', 'Urdaneta', 'Villa de Cura', 'Zamora',
    ],
  },
  {
    estado: 'Barinas',
    municipios: [
      'Alberto Arvelo Llovera', 'Andrés Eloy Blanco', 'Antonio José de Sucre', 'Arismendi', 'Barinas',
      'Bolívar', 'Cruz Paredes Larrazábal', 'Ezequiel Zamora', 'Obispos', 'Pedro Briceño Méndez', 'Sosa',
    ],
  },
  {
    estado: 'Bolívar',
    municipios: [
      'Angostura', 'Caroní', 'Cedeño', 'El Callao', 'Gran Sabana', 'Heres', 'Páez', 'Piar',
      'Puerto Ordaz', 'Raúl Leoni', 'Roscio', 'San Félix', 'Sifontes', 'Sucre',
    ],
  },
  {
    estado: 'Carabobo',
    municipios: [
      'Bejuma', 'Carlos Arvelo', 'Diego Ibarra', 'Guacara', 'Juan José Mora', 'Libertador', 'Los Guayos',
      'Montalbán', 'Naguanagua', 'Puerto Cabello', 'San Diego', 'San Joaquín', 'Valencia',
    ],
  },
  {
    estado: 'Cojedes',
    municipios: ['Anzoátegui', 'El Baúl', 'El Pao de San Juan Bautista', 'Falcón', 'Girardot', 'Lima Blanco', 'Rómulo Gallegos', 'San Carlos', 'Tinaco'],
  },
  {
    estado: 'Falcón',
    municipios: [
      'Acosta', 'Bolívar', 'Buchivacoa', 'Cacique Manaure', 'Carirubana', 'Colina', 'Dabajuro', 'Democracia',
      'Falcón', 'Federación', 'Jacura', 'Los Taques', 'Mauroa', 'Miranda', 'Monseñor Iturriza', 'Palmasola',
      'Petit', 'Píritu', 'Punta Fijo', 'San Antonio', 'San Francisco', 'Silva', 'Sucre', 'Tocópero', 'Unión', 'Zamora',
    ],
  },
  {
    estado: 'Guárico',
    municipios: [
      'Camaguán', 'Chaguaramas', 'El Socorro', 'Esteller', 'Francisco de Miranda', 'José Tadeo Monagas',
      'Juan Germán Roscio', 'Las Mercedes', 'Leonardo Infante', 'Ortiz', 'Pedro Zaraza',
      'San Juan de los Morros', 'Santa María de Ipire', 'Zaraza',
    ],
  },
  {
    estado: 'La Guaira',
    municipios: ['Caraballeda', 'La Guaira', 'Macuto', 'Maiquetía'],
  },
  {
    estado: 'Lara',
    municipios: [
      'Andrés Eloy Blanco', 'Barquisimeto', 'Crespo', 'Demetrio López', 'Iribarren', 'Jiménez',
      'Morán', 'Palavecino', 'Simón Planas', 'Torres', 'Urdaneta',
    ],
  },
  {
    estado: 'Mérida',
    municipios: [
      'Alberto Adriani', 'Andrés Bello', 'Antonio Pinto Salinas', 'Aricagua', 'Arzobispo Chacón',
      'Campo Elías', 'Caracciolo Parra Olmedo', 'Cardenal Quintero', 'El Vigía', 'Guaraque', 'Julio César Salas',
      'Justo Briceño', 'Libertador', 'Mérida', 'Miranda', 'Obispo Ramos de Lora', 'Padre Noguera', 'Pueblo Llano',
      'Rangel', 'Rivas Dávila', 'Santos Marquina', 'Sucre', 'Tovar', 'Tulio Febres Cordero', 'Zea',
    ],
  },
  {
    estado: 'Miranda',
    municipios: [
      'Acevedo', 'Andrés Bello', 'Baruta', 'Brión', 'Buroz', 'Carrizal', 'Chacao', 'Charallave',
      'Cristóbal Rojas', 'El Hatillo', 'Guaicaipuro', 'Higuerote', 'Independencia', 'Lander', 'Los Salias',
      'Los Teques', 'Mamporal', 'Ocumare del Tuy', 'Páez', 'Paz Castillo', 'Pedro Gual', 'Plaza',
      'San Antonio de Los Altos', 'San Francisco de Yare', 'Santa Lucía', 'Santa Teresa del Tuy', 'Simón Bolívar',
      'Sucre', 'Urdaneta', 'Zamora',
    ],
  },
  {
    estado: 'Monagas',
    municipios: ['Acosta', 'Aguasay', 'Bolívar', 'Caripe', 'Caripito', 'Ezequiel Zamora', 'Libertador', 'Maturín', 'Piar', 'Punceres', 'Santa Bárbara', 'Sifontes', 'Uracoa'],
  },
  {
    estado: 'Nueva Esparta',
    municipios: ['Antolín del Campo', 'Arismendi', 'Díaz', 'Juan Griego', 'La Asunción', 'Marcano', 'Mariño', 'Península de Macanao', 'Porlamar', 'San Juan Bautista'],
  },
  {
    estado: 'Portuguesa',
    municipios: [
      'Agua Blanca', 'Araure', 'Aparecida', 'Guanare', 'Guanarito', 'José Vicente de Unda', 'Ospino',
      'Páez', 'Papelón', 'Portuguesa', 'San Rafael de Onito', 'Turén',
    ],
  },
  {
    estado: 'Sucre',
    municipios: [
      'Andrés Eloy Blanco', 'Andrés Mata', 'Arismendi', 'Benítez', 'Bermúdez', 'Bolívar', 'Cajigal',
      'Carúpano', 'Cruz Salmerón Acosta', 'Cumaná', 'Gómez', 'Libertador', 'Mariño', 'Montes', 'Ribero', 'Valdez',
    ],
  },
  {
    estado: 'Táchira',
    municipios: [
      'Andrés Bello', 'Antonio Rómulo Costa', 'Ayacucho', 'Bolívar', 'Cárdenas', 'Córdoba', 'Fernández Feo',
      'Francisco de Miranda', 'García de Hevia', 'Guásimos', 'Independencia', 'Jáuregui', 'Junín', 'La Fría',
      'Libertador', 'Michelena', 'Palmira', 'Panamericano', 'Pedro María Ureña', 'Rafael Urdaneta', 'Rubio',
      'San Cristóbal', 'San Judas Tadeo', 'San Juan de Colón', 'Samuel Darío Maldonado', 'Seboruco',
      'Simón Rodríguez', 'Sucre', 'Táriba', 'Torbes', 'Ureña',
    ],
  },
  {
    estado: 'Trujillo',
    municipios: [
      'Andrés Bello', 'Boconó', 'Bolívar', 'Candelaria', 'Carache', 'José Felipe Márquez Cañizales',
      'La Ceiba', 'Miranda', 'Monseñor Carrasquero', 'Monte Carmelo', 'Motatán', 'Pampán', 'Pampanito',
      'San Rafael de Carvajal', 'Santa Rita', 'Sucre', 'Trujillo', 'Urdaneta', 'Valera',
    ],
  },
  {
    estado: 'Yaracuy',
    municipios: [
      'Arístides Bastidas', 'Bruzual', 'Cocorote', 'Independencia', 'José Antonio Páez', 'La Trinidad',
      'Manuel Monge', 'Nirgua', 'Peña', 'San Felipe', 'Sucre', 'Urachiche', 'Veroes',
    ],
  },
  {
    estado: 'Zulia',
    municipios: [
      'Almirante Padilla', 'Baralt', 'Cabimas', 'Catatumbo', 'Ciudad Ojeda', 'Colón', 'Francisco Javier Pulgar',
      'Guajira', 'Jesús Enrique Lossada', 'Jesús María Semprum', 'La Cañada de Urdaneta', 'Lagunillas',
      'Machiques de Perijá', 'Mara', 'Maracaibo', 'Miranda', 'Páez', 'Rosario de Perijá', 'San Francisco',
      'Santa Rita', 'Sucre', 'Valmore Rodríguez',
    ],
  },
];

export const ESTADOS = VENEZUELA.map((e) => e.estado);

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function zoneLabel(estado: string, municipio: string | null): string {
  return municipio ? `${municipio}, ${estado}` : estado;
}

export type ZoneResult = { estado: string; municipio: string | null; label: string };

export function searchZones(query: string): ZoneResult[] {
  const q = normalize(query.trim());
  if (!q) return VENEZUELA.map((e) => ({ estado: e.estado, municipio: null, label: e.estado }));
  const results: ZoneResult[] = [];
  for (const { estado, municipios } of VENEZUELA) {
    const estadoMatch = normalize(estado).includes(q);
    if (estadoMatch) results.push({ estado, municipio: null, label: estado });
    for (const municipio of municipios) {
      if (normalize(municipio).includes(q)) results.push({ estado, municipio, label: zoneLabel(estado, municipio) });
    }
    if (results.length >= 40) break;
  }
  return results;
}

function resolveZone(zone: string): { muni: string | null; estado: string | null } {
  if (zone.includes(', ')) {
    const [muni, estado] = zone.split(', ').map((p) => p.trim());
    return { muni, estado };
  }
  if (ESTADOS.includes(zone)) return { muni: null, estado: zone };
  const found = VENEZUELA.find((e) => e.municipios.includes(zone));
  return { muni: zone, estado: found?.estado ?? null };
}

export function zonaMatch(selected: string, item: string): boolean {
  if (selected === item) return true;
  const a = resolveZone(selected);
  const b = resolveZone(item);
  if (a.estado && b.estado && a.estado !== b.estado) return false;
  if (a.muni && b.muni) return a.muni === b.muni;
  return true;
}
