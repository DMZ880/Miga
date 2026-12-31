// Iconos de Miga: trazos sobre una cuadrícula de 24 × 24, sin relleno, con el
// color del texto (currentColor). Estilo y uso: docs/diseno.md
// Cada icono es una lista de trazados `d` para <path>; los círculos se expresan como arcos.

const circulo = (cx: number, cy: number, r: number) =>
  `M${String(cx - r)} ${String(cy)}a${String(r)} ${String(r)} 0 1 0 ${String(2 * r)} 0a${String(r)} ${String(r)} 0 1 0 ${String(-2 * r)} 0`

export const ICONOS = {
  // Navegación principal
  hoy: ['M4 11l8-7 8 7v9H4z', 'M10 20v-5h4v5'],
  historial: [circulo(12, 12, 8), 'M12 8v4l3 2'],
  favoritos: ['M12 4l2.5 5 5.5.8-4 3.9.9 5.5L12 16.6 7.1 19.2 8 13.7 4 9.8 9.5 9z'],
  /** Un recetario abierto. */
  recetas: ['M12 7c-2-1.4-5-2-8-2v13c3 0 6 .6 8 2 2-1.4 5-2 8-2V5c-3 0-6 .6-8 2z', 'M12 7v13'],
  perfil: [circulo(12, 8, 3.5), 'M5 20c1-4 4-6 7-6s6 2 7 6'],
  progreso: ['M5 20V11M10 20V5M15 20v-6M20 20H3', 'M20 9v11'],
  /** Pestaña del menú lateral: tirar hacia la izquierda. */
  tirar: ['M12 5l-7 7 7 7M19 5l-7 7 7 7'],

  // Añadir comida
  camara: ['M4 8h3l2-3h6l2 3h3v11H4z', circulo(12, 13, 3.5)],
  escribir: ['M4 20l1-4L16 5l3 3L8 19z', 'M14 7l3 3'],
  galeria: [
    'M7 5h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z',
    circulo(9, 10, 1.6),
    'M20 16l-5-5-8 8',
  ],
  flash: ['M13 3L5 14h6l-1 7 8-11h-6z'],
  analisis: [
    'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
  ],
  comida: ['M4 12h16a8 8 0 0 1-16 0z', 'M9 8c0-1.5 1-2 1-3.5M13 8c0-1.5 1-2 1-3.5'],
  repetir: ['M4 12a8 8 0 0 1 14-5.3M20 4v4h-4', 'M20 12a8 8 0 0 1-14 5.3M4 20v-4h4'],
  anadir: ['M12 5v14M5 12h14'],
  quitar: ['M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12'],

  // Objetivos
  perder: ['M12 5v14M6 13l6 6 6-6'],
  mantener: ['M5 9h14M5 15h14'],
  ganar: ['M12 19V5M6 11l6-6 6 6'],

  // Interfaz
  volver: ['M15 5l-7 7 7 7'],
  avanzar: ['M9 5l7 7-7 7'],
  desplegar: ['M6 9l6 6 6-6'],
  /** Se abre fuera de la app. */
  externo: ['M14 4h6v6M20 4l-9 9', 'M18 14v6H4V6h6'],
  cerrar: ['M6 6l12 12M18 6L6 18'],
  hecho: ['M5 12.5l4.5 4.5L19 7.5'],
  info: [circulo(12, 12, 9), 'M12 11v5M12 7.5v.5'],
} as const satisfies Record<string, readonly string[]>

export type NombreIcono = keyof typeof ICONOS
