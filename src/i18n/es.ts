// Textos de la interfaz en español. Para añadir otro idioma: un archivo con la misma forma.
// Los números van formateados antes de llegar aquí (src/formato/numeros.ts).
import type { Confianza, Nutrientes } from '../../worker/src/analisis/contrato.ts'
import type { CodigoErrorCliente } from '../analisis/cliente.ts'
import type { Momento } from '../nutricion/momentos.ts'
import type { Actividad, Objetivo, Sexo } from '../nutricion/objetivos.ts'

export const es = {
  app: {
    nombre: 'Miga',
  },
  comun: {
    volver: 'Volver',
    cancelar: 'Cancelar',
    kcal: 'kcal',
    g: 'g',
    aproximado: {
      destacado: 'Valores aproximados',
      resto: ', estimados con IA. Revísalos si algo no cuadra.',
    },
    usosRestantes: (restantes: string, limite: string) =>
      `Te quedan ${restantes} de ${limite} análisis hoy`,
  },
  nutrientes: {
    kcal: 'Calorías',
    proteinas: 'Proteínas',
    carbohidratos: 'Carbohidratos',
    grasas: 'Grasas',
    fibra: 'Fibra',
    azucares: 'Azúcares',
  } satisfies Record<keyof Nutrientes, string>,
  /** Iniciales para el resumen compacto de la corrección: «P 40 · C 80 · G 12 g». */
  iniciales: {
    proteinas: 'P',
    carbohidratos: 'C',
    grasas: 'G',
  },
  confianza: {
    alta: 'Confianza alta',
    media: 'Confianza media',
    baja: 'Confianza baja',
  } satisfies Record<Confianza, string>,
  momentos: {
    desayuno: 'Desayuno',
    comida: 'Comida',
    merienda: 'Merienda',
    cena: 'Cena',
    picoteo: 'Picoteo',
  } satisfies Record<Momento, string>,
  bienvenida: {
    titular: 'Haz una foto a tu plato y sabrás lo que comes.',
    descripcion:
      'Calorías y macros estimados al momento. Sin registro: tus datos se quedan en tu móvil.',
    pasos: [
      'Una foto o una frase',
      'Calorías y macros en segundos',
      'Lo corriges si hace falta y lo guardas',
    ],
    empezar: 'Empezar',
    aviso: 'Los valores son aproximados y no sustituyen el consejo de un profesional sanitario.',
  },
  perfil: {
    titulo: 'Tu objetivo',
    subtituloPrimeraVez: 'Puedes cambiarlo cuando quieras desde Perfil.',
    subtitulo: 'Ajusta tu objetivo y tus cantidades diarias.',
    pregunta: '¿Qué quieres conseguir?',
    objetivos: {
      perder: 'Perder peso',
      mantener: 'Mantener',
      ganar: 'Ganar peso',
    } satisfies Record<Objetivo, string>,
    paraObjetivo: {
      perder: 'perder peso',
      mantener: 'mantener tu peso',
      ganar: 'ganar peso',
    } satisfies Record<Objetivo, string>,
    kcal: 'Calorías diarias',
    proteina: 'Proteína diaria',
    sugerencia: (para: string, kcal: string) => `Sugerencia para ${para}: ${kcal} kcal`,
    sugerenciaCalculada: (para: string, kcal: string) =>
      `Sugerencia para ${para} con tus datos: ${kcal} kcal`,
    recomendacionProteina: 'Recomendado: entre 1,6 y 2 g por kilo de peso.',
    restarKcal: 'Restar 50 kcal',
    sumarKcal: 'Sumar 50 kcal',
    restarProteina: 'Restar 5 gramos',
    sumarProteina: 'Sumar 5 gramos',
    calcular: 'Calcular con mi peso, altura y actividad',
    ocultarCalculo: 'Ocultar el cálculo',
    datos: {
      sexo: 'Sexo',
      sexos: { mujer: 'Mujer', hombre: 'Hombre' } satisfies Record<Sexo, string>,
      edad: 'Edad (años)',
      peso: 'Peso (kg)',
      altura: 'Altura (cm)',
      actividad: 'Actividad física',
      actividades: {
        sedentaria: 'Poca o ninguna',
        ligera: 'Ligera: 1 a 3 días por semana',
        moderada: 'Moderada: 3 a 5 días por semana',
        alta: 'Alta: 6 o 7 días por semana',
        muyAlta: 'Muy alta: trabajo físico o dos sesiones al día',
      } satisfies Record<Actividad, string>,
      privacidad: 'Estos datos solo se guardan en tu móvil y sirven para afinar la sugerencia.',
      incompletos: 'Rellena edad, peso y altura para calcular la sugerencia.',
    },
    guardarEmpezar: 'Guardar y empezar',
    guardar: 'Guardar',
  },
  hoy: {
    titulo: 'Hoy',
    perfil: 'Perfil y objetivos',
    resumen: 'Calorías y macros de hoy',
    delObjetivo: 'del objetivo',
    restantes: 'kcal restantes',
    porEncima: 'kcal por encima',
    consumidas: (consumidas: string, objetivo: string) => `${consumidas} de ${objetivo} consumidas`,
    comidas: 'Comidas de hoy',
    vacio: 'Aún no has añadido nada hoy. Haz una foto a tu plato para empezar.',
    anadir: 'Añadir comida',
    escribir: 'Describir la comida con texto',
    guardadoEn: (momento: string) => `Guardado en ${momento}`,
    deshacer: 'Deshacer',
  },
  camara: {
    cerrar: 'Cerrar la cámara',
    guia: 'Encuadra el plato entero',
    linterna: 'Linterna',
    modo: 'Modo',
    foto: 'Foto',
    escribir: 'Escribir',
    galeria: 'Elegir una foto de la galería',
    disparar: 'Hacer la foto y analizar',
    abriendo: 'Abriendo la cámara…',
    sinPermiso: {
      titulo: 'Miga no puede usar la cámara',
      texto:
        'Da permiso para usar la cámara en los ajustes del móvil (Aplicaciones › Miga › Permisos) o elige una foto de la galería.',
    },
    noDisponible: {
      titulo: 'No se ha podido abrir la cámara',
      texto: 'Prueba con la cámara del sistema o elige una foto de la galería.',
    },
    camaraSistema: 'Usar la cámara del sistema',
    reintentar: 'Volver a intentarlo',
    fotoNoValida: 'No se ha podido leer esa foto. Prueba con otra.',
  },
  analizando: {
    tituloFoto: 'Analizando tu plato…',
    tituloTexto: 'Analizando tu comida…',
    texto: 'Suele tardar unos segundos. El resultado aparece solo, sin tocar nada.',
    cancelar: 'Cancelar el análisis',
  },
  texto: {
    etiqueta: 'Describe tu comida',
    ejemplo: 'Por ejemplo: un plato de arroz con pollo casero, con pimiento',
    ayuda: 'Con cantidades y cómo está cocinado sale mejor.',
    analizar: 'Analizar',
    recientes: 'Recientes',
  },
  resultado: {
    titulo: 'Resultado',
    descartar: 'Descartar y volver',
    momento: 'Momento del día',
    totales: 'Totales',
    alimentos: (n: string) => `Alimentos detectados (${n})`,
    aproximadamente: (gramos: string) => `≈ ${gramos} g`,
    platoSinNombre: 'Comida',
    fotoDelPlato: 'Foto del plato',
    sinAlimentos: {
      titulo: 'No he encontrado comida',
      texto: 'Prueba con otra foto, con buena luz y el plato entero, o descríbela con texto.',
    },
    corregir: 'Corregir',
    guardar: 'Guardar',
    guardando: 'Guardando…',
  },
  correccion: {
    titulo: 'Corregir comida',
    volver: 'Volver al resultado',
    restablecer: 'Restablecer',
    quitar: (nombre: string) => `Quitar ${nombre}`,
    menos: (nombre: string) => `Menos ${nombre}`,
    mas: (nombre: string) => `Más ${nombre}`,
    gramosDe: (nombre: string) => `Gramos de ${nombre}`,
    manual: 'Añadido a mano',
    vacio: 'No queda ningún alimento. Añade uno o pulsa «Restablecer».',
    guardar: 'Guardar cambios',
    anadir: {
      titulo: 'Añadir ingrediente',
      nombre: 'Nombre',
      ejemplo: 'Por ejemplo: tomate',
      gramos: 'Cantidad (g)',
      valores: 'Valores de esa cantidad',
      estimar: 'Estimar con IA',
      estimando: 'Estimando…',
      estimarAyuda: 'Rellena los valores por ti. Gasta un análisis de hoy.',
      anadir: 'Añadir',
      noValido: 'Escribe un nombre y una cantidad entre 1 y 5000 g.',
      sinEstimacion: 'No he reconocido ese ingrediente. Escribe sus valores a mano.',
      peticion: (gramos: string, nombre: string) => `${gramos} g de ${nombre}`,
    },
  },
  errorAnalisis: {
    sinConexion: {
      titulo: 'Sin conexión',
      texto: 'Para analizar hace falta internet. Revisa la conexión y vuelve a intentarlo.',
    },
    limite: {
      titulo: 'Has llegado al límite de hoy',
      texto:
        'Ya has hecho todos los análisis de hoy. Mañana podrás seguir. Lo que has guardado sigue aquí.',
    },
    ia: {
      titulo: 'El análisis no está disponible',
      texto: 'El servicio de IA no responde ahora mismo. Inténtalo de nuevo dentro de un rato.',
    },
    otro: {
      titulo: 'Algo ha fallado',
      texto: 'No se ha podido analizar la comida. Inténtalo de nuevo.',
    },
    reintentar: 'Reintentar',
    volverHoy: 'Volver a Hoy',
    escribir: 'Describirla con texto',
  },
  errores: {
    configuracion:
      'Falta configurar Firebase o la URL del Worker (variables VITE_ del archivo .env.local).',
    sesion: 'No se ha podido iniciar sesión. Revisa la conexión e inténtalo de nuevo.',
    red: 'No hay conexión con el servidor. Revisa tu conexión a internet.',
    no_autorizado: 'La sesión no es válida. Cierra y vuelve a abrir la app.',
    peticion_no_valida:
      'El servidor no ha aceptado la petición. Si era una foto, prueba con otra; si era texto, escribe entre 2 y 500 caracteres.',
    limite_diario: 'Has llegado al límite de análisis de hoy. Vuelve a intentarlo mañana.',
    ia_saturada: 'El servicio de análisis está saturado. Inténtalo dentro de un rato.',
    ia_no_disponible: 'El análisis ha fallado. Inténtalo de nuevo.',
    origen_no_permitido: 'Esta versión de la app no puede usar el servidor.',
    respuesta_no_valida: 'El servidor ha respondido algo inesperado.',
    desconocido: 'Algo ha fallado. Inténtalo de nuevo.',
  } satisfies Record<CodigoErrorCliente | 'configuracion', string>,
  datos: {
    noGuardado: 'No se ha podido guardar. Inténtalo de nuevo.',
    noLeido: 'No se han podido leer tus datos guardados. Cierra y vuelve a abrir la app.',
  },
} as const

export const textos = es
