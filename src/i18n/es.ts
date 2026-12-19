// Textos de la interfaz en español. Para añadir otro idioma: un archivo con la misma forma.
import type { Confianza } from '../../worker/src/analisis/contrato.ts'
import type { CodigoErrorCliente } from '../analisis/cliente.ts'

export const es = {
  prueba: {
    titulo: 'Miga · prueba de análisis',
    aviso: 'Pantalla de prueba de la Fase 0. Los valores son aproximados.',
    etiqueta: 'Describe tu comida',
    ejemplo: 'Por ejemplo: arroz con pollo casero',
    analizar: 'Analizar',
    analizando: 'Analizando…',
    conectando: 'Conectando…',
    sinAlimentos: 'No he reconocido ningún alimento en la descripción.',
    total: 'Total',
    usosRestantes: (restantes: number, limite: number) =>
      `Te quedan ${String(restantes)} de ${String(limite)} análisis hoy.`,
    confianza: {
      alta: 'Confianza alta',
      media: 'Confianza media',
      baja: 'Confianza baja',
    } satisfies Record<Confianza, string>,
    columnas: {
      alimento: 'Alimento',
      kcal: 'kcal',
      proteinas: 'Prot. (g)',
      carbohidratos: 'Carb. (g)',
      grasas: 'Grasas (g)',
      fibra: 'Fibra (g)',
      azucares: 'Azúc. (g)',
    },
  },
  errores: {
    configuracion:
      'Falta configurar Firebase o la URL del Worker (variables VITE_ del archivo .env.local).',
    sesion: 'No se ha podido iniciar sesión. Revisa la conexión e inténtalo de nuevo.',
    red: 'No hay conexión con el servidor. Revisa tu conexión a internet.',
    no_autorizado: 'La sesión no es válida. Cierra y vuelve a abrir la app.',
    peticion_no_valida: 'Escribe una descripción de entre 2 y 500 caracteres.',
    limite_diario: 'Has llegado al límite de análisis de hoy. Vuelve a intentarlo mañana.',
    ia_saturada: 'El servicio de análisis está saturado. Inténtalo dentro de un rato.',
    ia_no_disponible: 'El análisis ha fallado. Inténtalo de nuevo.',
    origen_no_permitido: 'Esta versión de la app no puede usar el servidor.',
    respuesta_no_valida: 'El servidor ha respondido algo inesperado.',
    desconocido: 'Algo ha fallado. Inténtalo de nuevo.',
  } satisfies Record<CodigoErrorCliente | 'configuracion', string>,
} as const

export const textos = es
