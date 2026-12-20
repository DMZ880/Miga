// Tokens de diseño de Miga, dirección «Hogaza» (aprobada en la Fase 1).
// Es la fuente de verdad: tokens.css repite estos valores como variables CSS y
// tokens.test.ts comprueba que ambos coinciden y que el contraste cumple WCAG AA.
// Documentación: docs/diseno.md

export type NombreTema = 'claro' | 'oscuro'

export interface ColoresTema {
  /** Fondo de la pantalla (harina en claro, corteza tostada en oscuro). */
  fondo: string
  /** Tarjetas, listas y barra de navegación. */
  superficie: string
  /** Pistas de barras, chips, avisos y estados vacíos. */
  superficie2: string
  borde: string
  texto: string
  /** Texto secundario: fechas, unidades, ayudas. */
  texto2: string
  /** Botón principal, enlaces y progreso del anillo. */
  primario: string
  /** Texto e iconos sobre el color primario. */
  sobrePrimario: string
  /** Fondo de una opción seleccionada. */
  primarioSuave: string
  /** Detalles decorativos (migas del icono). Nunca para texto. */
  miel: string
  exito: string
  /** Solo para puntos y gráficos (no llega a 4,5:1 como texto en claro). */
  aviso: string
  error: string
  macros: ColoresMacros
}

export interface ColoresMacros {
  proteinas: string
  carbohidratos: string
  grasas: string
  fibra: string
  azucares: string
}

export const colores = {
  claro: {
    fondo: '#FBF6EE',
    superficie: '#FFFFFF',
    superficie2: '#F3E8D8',
    borde: '#E6D8C4',
    texto: '#2B1D14',
    texto2: '#6B5443',
    primario: '#A8401B',
    sobrePrimario: '#FFFFFF',
    primarioSuave: '#F7E4D9',
    miel: '#E9B44C',
    exito: '#5C6B2A',
    aviso: '#B37800',
    error: '#B3261E',
    macros: {
      proteinas: '#A8401B',
      carbohidratos: '#B37800',
      grasas: '#6E7F33',
      fibra: '#3F7A6A',
      azucares: '#C0577A',
    },
  },
  oscuro: {
    fondo: '#1A130E',
    superficie: '#251B14',
    superficie2: '#33271E',
    borde: '#3D3026',
    texto: '#F6EDE2',
    texto2: '#C9B4A0',
    primario: '#F2905F',
    sobrePrimario: '#1A130E',
    primarioSuave: '#3F2519',
    miel: '#E9B44C',
    exito: '#A9BC63',
    aviso: '#E9B44C',
    error: '#FFB4AB',
    macros: {
      proteinas: '#F2905F',
      carbohidratos: '#E9B44C',
      grasas: '#A9BC63',
      fibra: '#6FC2A8',
      azucares: '#EE8FAE',
    },
  },
} as const satisfies Record<NombreTema, ColoresTema>

/** La cámara es siempre oscura, también en modo claro, para no deslumbrar ni teñir la foto. */
export const colorCamara = '#14100D'

/** Resto de colores de la cámara: los mismos en claro y en oscuro (variables --miga-camara-*). */
export const coloresCamara = {
  /** Visor, selector de modo y botones de galería. */
  superficie: '#2A1F17',
  borde: '#4A3A2E',
  texto: '#F6EDE2',
  texto2: '#C9B4A0',
  /** Centro del botón de disparar. */
  disparador: '#F2905F',
} as const

export const fuentes = {
  /** Titulares: Fraunces con el eje SOFT al máximo (OFL, se empaqueta con la app). */
  titulares: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  /** Texto y números: Inter, con cifras tabulares en los valores nutricionales (OFL). */
  texto: "'Inter Variable', 'Inter', system-ui, sans-serif",
} as const

export const ajustesTitulares = "'SOFT' 100"

export interface EstiloTexto {
  familia: keyof typeof fuentes
  /** Tamaño en px de referencia; en CSS se expresa en rem para respetar el tamaño de letra del sistema. */
  tamano: number
  interlineado: number
  peso: number
  /** Cifras de ancho fijo para que las columnas de números no bailen. */
  tabular?: true
}

export const tipografia = {
  titulo1: { familia: 'titulares', tamano: 30, interlineado: 36, peso: 650 },
  titulo2: { familia: 'titulares', tamano: 24, interlineado: 30, peso: 650 },
  titulo3: { familia: 'titulares', tamano: 19, interlineado: 24, peso: 650 },
  cifraGrande: { familia: 'texto', tamano: 40, interlineado: 44, peso: 700, tabular: true },
  cifra: { familia: 'texto', tamano: 26, interlineado: 32, peso: 700, tabular: true },
  boton: { familia: 'texto', tamano: 17, interlineado: 24, peso: 700 },
  cuerpo: { familia: 'texto', tamano: 16, interlineado: 24, peso: 400 },
  cuerpoCompacto: { familia: 'texto', tamano: 15, interlineado: 20, peso: 400 },
  pequeno: { familia: 'texto', tamano: 13, interlineado: 18, peso: 400 },
  /** Tamaño mínimo de la app (etiquetas de la barra inferior). */
  mini: { familia: 'texto', tamano: 12, interlineado: 16, peso: 500 },
} as const satisfies Record<string, EstiloTexto>

/** Escala de espacios en px (múltiplos de 4). */
export const espacios = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const

/** Radios de esquina en px. */
export const radios = {
  xs: 8,
  s: 14,
  campo: 16,
  m: 18,
  boton: 20,
  l: 24,
  pastilla: 9999,
} as const

export const tamanos = {
  /** Lado mínimo de cualquier zona táctil (Android recomienda 48 dp). */
  tactilMinimo: 48,
  /** Alto del botón principal. */
  botonPrincipal: 56,
  icono: 24,
} as const

export const iconos = {
  viewBox: '0 0 24 24',
  trazo: 1.75,
  extremos: 'round',
  uniones: 'round',
} as const

export const movimiento = {
  /** Duraciones en ms; con «reducir movimiento» activado se usa 0. */
  rapido: 150,
  normal: 250,
  curva: 'cubic-bezier(0.2, 0, 0, 1)',
} as const
