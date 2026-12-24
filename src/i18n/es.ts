// Textos de la interfaz en español. Para añadir otro idioma: un archivo con la misma forma.
// Los números van formateados antes de llegar aquí (src/formato/numeros.ts).
import type { Confianza, Nutrientes } from '../../worker/src/analisis/contrato.ts'
import type { CodigoErrorCliente } from '../analisis/cliente.ts'
import type { Momento } from '../nutricion/momentos.ts'
import {
  RANGO_DATOS,
  type Actividad,
  type AvisoObjetivo,
  type CampoNecesario,
  type CampoNumerico,
  type MotivoSinObjetivo,
  type Objetivo,
  type Sexo,
  type Situacion,
} from '../nutricion/objetivos.ts'
import type { AvisoRecetas } from '../recetas/presentacion.ts'
import type { TipoReceta } from '../recetas/recetas.ts'
import type { Periodo } from '../seguimiento/progreso.ts'

export const es = {
  app: {
    nombre: 'Miga',
  },
  comun: {
    volver: 'Volver',
    cancelar: 'Cancelar',
    cerrar: 'Cerrar',
    kcal: 'kcal',
    g: 'g',
    aproximado: {
      destacado: 'Valores aproximados',
      resto: ', estimados con IA. Revísalos si algo no cuadra.',
    },
    usosRestantes: (restantes: string, limite: string) =>
      `Te quedan ${restantes} de ${limite} análisis con IA hoy`,
  },
  nutrientes: {
    kcal: 'Calorías',
    proteinas: 'Proteínas',
    carbohidratos: 'Carbohidratos',
    grasas: 'Grasas',
    fibra: 'Fibra',
    azucares: 'Azúcares',
  } satisfies Record<keyof Nutrientes, string>,
  /** Nombres cortos para las columnas estrechas de «Hoy» y de los totales de un plato. */
  nutrientesCortos: {
    proteinas: 'Proteínas',
    carbohidratos: 'Hidratos',
    grasas: 'Grasas',
    fibra: 'Fibra',
    azucares: 'Azúcares',
  },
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
  /** Elegir a qué hora, qué día y qué comida fue. */
  cuando: {
    titulo: '¿Cuándo lo comiste?',
    resumen: (dia: string, hora: string) => `${dia} · ${hora}`,
    cambiar: 'Cambiar',
    listo: 'Listo',
    guardar: 'Guardar',
    dia: 'Día',
    dias: { hoy: 'Hoy', ayer: 'Ayer', otro: 'Otro día' },
    calendario: 'Elegir el día',
    mesAnterior: 'Mes anterior',
    mesSiguiente: 'Mes siguiente',
    hora: 'Hora',
    horas: 'Horas',
    minutos: 'Minutos',
    unidadHoras: 'h',
    unidadMinutos: 'min',
    menosHoras: 'Una hora menos',
    masHoras: 'Una hora más',
    menosMinutos: 'Cinco minutos menos',
    masMinutos: 'Cinco minutos más',
    futura: (hora: string) => `Hoy aún no han llegado las ${hora}.`,
    fueAyer: 'Fue ayer',
    tipo: 'Tipo',
    momentoDe: (momento: string, dia: string) => `${momento} de ${dia}`,
    momentoDel: (momento: string, dia: string) => `${momento} del ${dia}`,
  },
  bienvenida: {
    titular: 'Haz una foto a tu plato y sabrás lo que comes.',
    descripcion:
      'Calorías y macros estimados al momento. Sin registro: lo que guardas se queda en tu móvil, salvo que actives la copia en la nube.',
    pasos: [
      'Una foto o una frase',
      'Calorías y macros en segundos',
      'Lo corriges si hace falta y lo guardas',
    ],
    empezar: 'Empezar',
    recuperar: 'Ya usaba Miga: recuperar mi copia',
    aviso: 'Los valores son aproximados y no sustituyen el consejo de un profesional sanitario.',
  },
  perfil: {
    titulo: 'Tu perfil',
    subtituloPrimeraVez: 'Todo es opcional y puedes cambiarlo cuando quieras desde Perfil.',
    subtitulo: 'Tus datos, tu objetivo y tus cantidades diarias.',
    apodo: '¿Cómo quieres que te llamemos?',
    apodoAyuda: 'Opcional. Lo usamos para saludarte.',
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
    tusDatos: 'Tus datos',
    datos: {
      sexo: 'Sexo',
      sexos: { mujer: 'Mujer', hombre: 'Hombre' } satisfies Record<Sexo, string>,
      edad: 'Edad (años)',
      pesoKg: 'Peso (kg)',
      alturaCm: 'Altura (cm)',
      falta: 'Falta este dato',
      enCentimetros: (metros: string, cm: string) => `${metros} m son ${cm} cm`,
      /** Debajo de cada campo, en poco espacio. */
      rangos: {
        edad: `Tiene que estar entre ${String(RANGO_DATOS.edad.min)} y ${String(RANGO_DATOS.edad.max)}`,
        pesoKg: `Tiene que estar entre ${String(RANGO_DATOS.pesoKg.min)} y ${String(RANGO_DATOS.pesoKg.max)}`,
        alturaCm: `Tiene que estar entre ${String(RANGO_DATOS.alturaCm.min)} y ${String(RANGO_DATOS.alturaCm.max)}`,
      } satisfies Record<CampoNumerico, string>,
      /** Junto al botón «Guardar». */
      errores: {
        edad: `La edad va de ${String(RANGO_DATOS.edad.min)} a ${String(RANGO_DATOS.edad.max)} años.`,
        pesoKg: `El peso va de ${String(RANGO_DATOS.pesoKg.min)} a ${String(RANGO_DATOS.pesoKg.max)} kg.`,
        alturaCm: `La altura va de ${String(RANGO_DATOS.alturaCm.min)} a ${String(RANGO_DATOS.alturaCm.max)} cm.`,
      } satisfies Record<CampoNumerico, string>,
      actividad: 'Actividad en un día normal',
      actividades: {
        sedentaria: 'Sedentaria',
        ligera: 'Ligera',
        moderada: 'Moderada',
        alta: 'Alta',
        muyAlta: 'Muy alta',
      } satisfies Record<Actividad, string>,
      descripciones: {
        sedentaria: 'Pasas casi todo el día sentado, te desplazas en vehículo y caminas muy poco.',
        ligera:
          'Trabajas sobre todo sentado, pero sueles caminar, hacer recados a pie o moverte en casa.',
        moderada:
          'Caminas bastante a diario o combinas un trabajo de oficina con desplazamientos activos y ejercicio habitual.',
        alta: 'Pasas gran parte del día en movimiento, cargas peso a menudo o entrenas intensamente de forma habitual.',
        muyAlta: 'Haces trabajo físico duro durante horas o entrenas mucho casi a diario.',
      } satisfies Record<Actividad, string>,
      actividadAyuda: 'Piensa en una semana normal, fin de semana incluido.',
      fuerza: 'Entreno fuerza al menos dos días por semana',
      privacidad:
        'Miga guarda estos datos en tu móvil y solo los sube a la nube si activas la copia con Google.',
    },
    situaciones: {
      titulo: '¿Te encuentras en alguna situación especial?',
      cual: '¿En cuál?',
      opciones: {
        embarazo: 'Embarazo o lactancia',
        tca: 'Trastorno de la conducta alimentaria, actual o pasado',
        renal: 'Enfermedad renal',
      } satisfies Record<Situacion, string>,
      ayuda:
        'Marca la que corresponda. Con cualquiera de ellas no calculamos objetivos: debe pautarlos un profesional sanitario. Puedes seguir registrando tus comidas.',
    },
    objetivoDiario: 'Tu objetivo diario',
    kcal: 'Calorías diarias',
    proteina: 'Proteína diaria',
    sugerencia: (para: string, kcal: string) =>
      `Sugerencia para ${para} con tus datos: ${kcal} kcal`,
    sugerenciaProteina: (gramos: string) => `Sugerencia con tus datos: ${gramos} g`,
    restarKcal: 'Restar 50 kcal',
    sumarKcal: 'Sumar 50 kcal',
    restarProteina: 'Restar 5 gramos',
    sumarProteina: 'Sumar 5 gramos',
    sinObjetivo: {
      faltanDatos:
        'Rellena tus datos para calcular tu objetivo. Mientras tanto, puedes registrar tus comidas sin metas.',
      situacion:
        'Sin objetivo diario: con esta situación debe pautarlo un profesional sanitario. Puedes seguir registrando tus comidas.',
      menor:
        'Por debajo de los 18 años no calculamos objetivos. Consulta con tu pediatra o con un dietista-nutricionista.',
      bajoPeso:
        'Tu IMC está por debajo de 18,5, así que no calculamos objetivos. Te recomendamos consultarlo con un profesional sanitario.',
      fueraDeRango:
        'Con tus datos, la cifra se sale de los márgenes prudentes. Consulta con un profesional para que te dé una pauta.',
    } satisfies Record<MotivoSinObjetivo, string>,
    avisos: {
      mayor:
        'A partir de los 65 años, antes de perder peso conviene consultarlo con un profesional: es fácil perder músculo.',
      pesoAjustado:
        'Con tu IMC calculamos la proteína con un peso ajustado, más realista que el peso total.',
      ganarSinFuerza:
        'Sin entrenar fuerza no sumamos calorías: lo que ganarías sería sobre todo grasa. Marca la casilla si entrenas.',
    } satisfies Record<AvisoObjetivo, string>,
    comoSeCalcula: '¿Cómo se calcula?',
    explicacion:
      'Estimamos la energía que gastas en reposo con la ecuación de Mifflin-St Jeor y la multiplicamos según cómo te mueves en el día (FAO/OMS). Para perder restamos un 15 %, sin pasar de 500 kcal; para ganar sumamos un 5 % si entrenas fuerza. La proteína va de 1 a 1,6 g por kilo según tu objetivo, y las grasas son el 30 % de las calorías (EFSA). Es una cifra orientativa, no una pauta médica.',
    noGuardado: 'Aún no se ha guardado: corrige el dato marcado o déjalo vacío.',
    guardarEmpezar: 'Guardar y empezar',
    guardar: 'Guardar',
  },
  apariencia: {
    titulo: 'Modo claro u oscuro',
    opciones: { sistema: 'Automático', claro: 'Claro', oscuro: 'Oscuro' },
    ayuda: 'Se aplica al momento. «Automático» usa el mismo modo que tu móvil.',
  },
  navegacion: {
    etiqueta: 'Principal',
    menu: 'Menú',
    abrir: 'Abrir el menú',
    cerrar: 'Cerrar el menú',
    hoy: 'Hoy',
    historial: 'Historial',
    progreso: 'Progreso',
    favoritos: 'Favoritos',
    recetas: 'Recetas recomendadas',
    perfil: 'Perfil',
  },
  /** Resumen de un día frente al objetivo de kcal (Historial). */
  estadoDia: {
    comidas: (n: number) => (n === 1 ? '1 comida' : `${String(n)} comidas`),
    vacio: 'Sin comidas',
    quedan: (kcal: string) => `quedan ${kcal} kcal`,
    cumplido: 'objetivo cumplido',
    debajo: (kcal: string) => `${kcal} kcal por debajo`,
    encima: (kcal: string) => `${kcal} kcal por encima`,
  },
  historial: {
    titulo: 'Historial',
    semanaAnterior: 'Semana anterior',
    semanaSiguiente: 'Semana siguiente',
    semana: (desde: string, hasta: string) => `Semana del ${desde} al ${hasta}`,
    hoy: (dia: string) => `Hoy, ${dia}`,
    ayer: (dia: string) => `Ayer, ${dia}`,
    kcalDe: (kcal: string, objetivo: string) => `${kcal} / ${objetivo} kcal`,
    verDia: 'Ver el resumen del día',
    repetir: (plato: string) => `Repetir ${plato}`,
    vacio: 'Esta semana no hay comidas guardadas.',
    grafico: 'Calorías de la semana',
    verProgreso: 'Ver progreso',
  },
  progreso: {
    titulo: 'Progreso',
    volver: 'Volver al historial',
    periodo: 'Periodo',
    periodos: { semana: 'Semana', mes: 'Mes' } satisfies Record<Periodo, string>,
    anterior: { semana: 'Semana anterior', mes: 'Mes anterior' } satisfies Record<Periodo, string>,
    siguiente: { semana: 'Semana siguiente', mes: 'Mes siguiente' } satisfies Record<
      Periodo,
      string
    >,
    grafico: 'Calorías por día',
    objetivo: (kcal: string) => `Objetivo ${kcal}`,
    /** Iniciales de lunes a domingo, debajo de las barras de la semana. */
    inicialesDias: ['L', 'M', 'X', 'J', 'V', 'S', 'D'],
    barra: (dia: string, kcal: string) => `${dia}: ${kcal} kcal`,
    barraVacia: (dia: string) => `${dia}: sin comidas`,
    resumenGrafico: (media: string, objetivo: string) =>
      `Media de ${media} kcal al día frente a un objetivo de ${objetivo} kcal`,
    resumenGraficoSinObjetivo: (media: string) => `Media de ${media} kcal al día`,
    mediaKcal: 'Media diaria',
    mediaProteina: 'Proteína media',
    diasObjetivo: 'Días en el objetivo',
    deKcal: (objetivo: string) => `de ${objetivo} kcal`,
    deGramos: (objetivo: string) => `de ${objetivo} g`,
    deDias: (total: string) => `de ${total}`,
    ayuda:
      'Las medias cuentan los días ya terminados con comidas apuntadas. Un día está en el objetivo si queda a menos de un 5 % de tus kcal.',
    ayudaSinObjetivo: 'Las medias cuentan los días ya terminados con comidas apuntadas.',
    macros: 'Macros de media al día',
    vacio: {
      semana: 'Esta semana no hay comidas guardadas.',
      mes: 'Este mes no hay comidas guardadas.',
    } satisfies Record<Periodo, string>,
  },
  dia: {
    anterior: 'Día anterior',
    siguiente: 'Día siguiente',
    volver: 'Volver al historial',
    volverProgreso: 'Volver al progreso',
    resumen: 'Calorías y macros del día',
    comidas: 'Comidas del día',
    vacio: 'Ese día no guardaste ninguna comida.',
  },
  detalle: {
    volver: 'Volver',
    favorita: 'Favorita',
    alimentos: (n: string) => `Alimentos (${n})`,
    corregir: 'Corregir',
    repetir: 'Repetir',
    eliminar: 'Eliminar',
    confirmar: {
      titulo: '¿Eliminar esta comida?',
      texto: (kcal: string, esHoy: boolean) =>
        `Sus ${kcal} kcal y sus nutrientes se restarán de los totales de ${esHoy ? 'hoy' : 'ese día'}.`,
    },
  },
  /** Confirmación antes de volver a añadir una comida o un favorito. */
  repetir: {
    titulo: '¿Añadir esta comida?',
    anadir: 'Añadir',
  },
  favoritos: {
    titulo: 'Favoritos',
    subtitulo: 'Elige uno para volver a añadirlo sin gastar análisis.',
    tuyos: 'Tus favoritos',
    vacio:
      'Aún no tienes favoritos. Abre una comida guardada y pulsa la estrella para tenerla aquí.',
    sugerencias: 'Sugerencias',
    sugerenciasAyuda: 'Las que más repites y las más recientes.',
    sinSugerencias: 'Cuando guardes comidas, aquí aparecerán las que más repites.',
    veces: (n: string) => `${n} veces`,
    anadir: 'Añadir',
    anadirA: (plato: string) => `Añadir ${plato}`,
    marcar: (plato: string) => `Guardar ${plato} en favoritos`,
    quitar: (plato: string) => `Quitar ${plato} de favoritos`,
  },
  recetas: {
    titulo: 'Recetas recomendadas',
    subtitulo: 'Al tocar una, se abre en su web original, fuera de Miga.',
    filtro: 'Objetivo de las recetas',
    lista: (para: string) => `Recetas para ${para}`,
    tipos: {
      desayuno: 'Desayuno',
      comida: 'Comida',
      cena: 'Cena',
      tentempie: 'Tentempié',
    } satisfies Record<TipoReceta, string>,
    kcalPorRacion: (kcal: string) => `${kcal} kcal por ración`,
    enIngles: 'En inglés',
    seAbreFuera: 'Se abre en el navegador',
    avisos: {
      profesional:
        'En tu caso, consulta con un profesional sanitario qué alimentación te conviene antes de seguir estas recetas.',
      tca: 'Consulta con el profesional que te acompaña qué recetas te convienen. Aquí no mostramos calorías, pero las webs de origen pueden mostrarlas.',
    } satisfies Record<AvisoRecetas, string>,
  },
  copia: {
    titulo: 'Copia en la nube',
    explicacion:
      'Guarda en la nube tus comidas, tus favoritos y tu perfil completo, con tus datos y situaciones especiales, para recuperarlos con tu cuenta de Google si cambias de móvil. Las fotos no se copian.',
    activar: 'Activar con Google',
    conectando: 'Conectando…',
    conectada: (email: string) => `Conectada con ${email}`,
    conectadaSinEmail: 'Conectada con tu cuenta de Google',
    ultima: (cuando: string) => `Última copia: ${cuando}`,
    hoyA: (hora: string) => `hoy a las ${hora}`,
    ayerA: (hora: string) => `ayer a las ${hora}`,
    diaA: (dia: string, hora: string) => `${dia} a las ${hora}`,
    sinCopia: 'Aún no se ha hecho ninguna copia.',
    pendiente: 'Hay cambios sin copiar.',
    subiendo: 'Copiando…',
    error: 'No se ha podido hacer la copia. Se volverá a intentar.',
    automatica: 'Se copia sola tras cada cambio y al salir de la app.',
    copiarAhora: 'Hacer copia ahora',
    desconectar: 'Desconectar',
    desconectarAyuda: 'La copia se queda en la nube y lo que hay en este móvil, también.',
    borrar: 'Borrar la copia de la nube',
    confirmarBorrar:
      'Se borrará la copia de la nube y se desconectará tu cuenta de Google. Lo que hay en este móvil se queda.',
    siBorrar: 'Sí, borrar la copia',
    noBorrar: 'Cancelar',
    avisos: {
      recuperada: (n: number) =>
        n === 1 ? 'Copia recuperada: 1 comida' : `Copia recuperada: ${String(n)} comidas`,
      recuperadaSinNuevas: 'Copia recuperada',
      activada: 'Copia en la nube activada',
      sinCopia: 'Esa cuenta no tenía copia. A partir de ahora se guardará en ella.',
      borrada: 'Copia de la nube borrada',
      desconectada: 'Cuenta de Google desconectada',
      red: 'Sin conexión. Inténtalo de nuevo.',
      otro: 'No se ha podido conectar con Google. Inténtalo de nuevo.',
      noBorrada: 'No se ha podido borrar la copia. Inténtalo de nuevo.',
    },
  },
  avisos: {
    anadidoA: (lugar: string) => `Añadido a ${lugar}`,
    eliminada: 'Comida eliminada',
    favorito: 'Guardada en favoritos',
    quitadoFavorito: 'Quitada de favoritos',
    cambios: 'Cambios guardados',
    movidaA: (lugar: string) => `Movida a ${lugar}`,
    deshacer: 'Deshacer',
  },
  hoy: {
    titulo: 'Hoy',
    perfil: 'Perfil y objetivos',
    resumen: 'Calorías y macros de hoy',
    delObjetivo: 'del objetivo',
    restantes: 'kcal restantes',
    porEncima: 'kcal por encima',
    consumidas: (consumidas: string, objetivo: string) =>
      `${consumidas} / ${objetivo} kcal consumidas`,
    consumidasHoy: 'consumidas hoy',
    deMeta: (meta: string) => `/ ${meta} g`,
    macroLector: (nombre: string, valor: string, meta: string | undefined) =>
      meta === undefined ? `${nombre}: ${valor} g` : `${nombre}: ${valor} de ${meta} g`,
    saludos: { manana: 'Buenos días', tarde: 'Buenas tardes', noche: 'Buenas noches' },
    saludoConNombre: (saludo: string, apodo: string) => `${saludo}, ${apodo}`,
    faltanDatos: (datos: string) =>
      `Para calcular tus límites diarios falta completar en tu perfil: ${datos}.`,
    datosPerfil: {
      sexo: 'sexo',
      edad: 'edad',
      pesoKg: 'peso',
      alturaCm: 'altura',
      actividad: 'actividad',
    } satisfies Record<CampoNecesario, string>,
    completarPerfil: 'Completar mi perfil',
    comidas: 'Comidas de hoy',
    comidasAyuda: 'Toca una comida para cambiarla o eliminarla.',
    vacio: 'Aún no has añadido nada hoy. Haz una foto a tu plato para empezar.',
    anadir: 'Añadir comida',
    escribir: 'Escribir',
    escribirEtiqueta: 'Escribir la comida con texto',
    guardadoEn: (lugar: string) => `Guardado en ${lugar}`,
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
    nota: {
      anadir: 'Añadir una nota a la foto',
      cambiar: 'Cambiar la nota de la foto',
      titulo: 'Nota para la foto',
      etiqueta: '¿Qué no se ve en la foto?',
      ejemplo: 'Por ejemplo: con dos cucharadas de aceite',
      ayuda: 'Aceite, salsas, ingredientes o cantidades. Es opcional.',
      listo: 'Listo',
      puesta: (nota: string) => `Nota: ${nota}`,
    },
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
    favoritos: 'Favoritos',
    favoritosAyuda: 'Se añaden sin gastar análisis.',
    anadirFavorito: (plato: string) => `Añadir ${plato} sin analizar`,
  },
  resultado: {
    titulo: 'Resultado',
    descartar: 'Descartar y volver',
    totales: 'Totales',
    alimentos: (n: string) => `Alimentos detectados (${n})`,
    aproximadamente: (gramos: string) => `≈ ${gramos} g`,
    revisar: 'Revísalo: sus cifras no cuadraban',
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
    noBorrado: 'No se ha podido eliminar. Inténtalo de nuevo.',
    noLeido: 'No se han podido leer tus datos guardados. Cierra y vuelve a abrir la app.',
  },
} as const

export const textos = es
