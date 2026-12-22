// Cuándo se comió una comida: día, hora y tipo. Se propone «ahora» y se puede cambiar antes
// de guardar o después, desde el detalle. `creada` y `dia` salen siempre de la misma fecha
// local, para que una comida cuente en el día que se ve y las listas queden ordenadas.
import type { Comida } from '../datos/almacen.ts'
import { claveDia } from '../datos/fechas.ts'
import { momentoPorHora, type Momento } from '../nutricion/momentos.ts'

export interface Cuando {
  /** Día y hora a la que se comió. */
  fecha: Date
  momento: Momento
  /** El tipo se ha elegido a mano: cambiar la hora ya no propone otro. */
  momentoElegido: boolean
}

const MINUTOS_DIA = 24 * 60

/** Lo que se propone al registrar: ahora, con el tipo que toca por la hora. */
export function cuandoAhora(ahora: Date): Cuando {
  return { fecha: ahora, momento: momentoPorHora(ahora), momentoElegido: false }
}

/** La misma hora (con segundos) en otro día local `AAAA-MM-DD`. */
function enDia(dia: string, hora: Date): Date {
  const [anio = 1970, mes = 1, numero = 1] = dia.split('-').map(Number)
  return new Date(
    anio,
    mes - 1,
    numero,
    hora.getHours(),
    hora.getMinutes(),
    hora.getSeconds(),
    hora.getMilliseconds(),
  )
}

/**
 * Cuándo se comió una comida guardada. Si su tipo no es el que toca por la hora, es que se
 * eligió a mano. Manda `dia`: tras un viaje, la hora local de `creada` puede caer en otro.
 */
export function cuandoDe(comida: Pick<Comida, 'creada' | 'dia' | 'momento'>): Cuando {
  const creada = new Date(comida.creada)
  const fecha = claveDia(creada) === comida.dia ? creada : enDia(comida.dia, creada)
  return {
    fecha,
    momento: comida.momento,
    momentoElegido: comida.momento !== momentoPorHora(fecha),
  }
}

/** Cambia la hora sin cambiar de día y propone el tipo, salvo que se haya elegido a mano. */
export function conHora(cuando: Cuando, horas: number, minutos: number): Cuando {
  const { fecha } = cuando
  if (fecha.getHours() === horas && fecha.getMinutes() === minutos) return cuando
  const nueva = new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate(),
    ((horas % 24) + 24) % 24,
    minutos,
  )
  return {
    ...cuando,
    fecha: nueva,
    momento: cuando.momentoElegido ? cuando.momento : momentoPorHora(nueva),
  }
}

/** Suma o resta minutos sin salirse del día: después de las 23:59 vuelven las 00:00. */
export function sumarMinutos(cuando: Cuando, minutos: number): Cuando {
  const actual = cuando.fecha.getHours() * 60 + cuando.fecha.getMinutes()
  const total = (((actual + minutos) % MINUTOS_DIA) + MINUTOS_DIA) % MINUTOS_DIA
  return conHora(cuando, Math.floor(total / 60), total % 60)
}

/** El múltiplo de `paso` siguiente (`1`) o anterior (`-1`): de 14:07 a 14:10 o a 14:05. */
export function saltarMinutos(cuando: Cuando, sentido: 1 | -1, paso = 5): Cuando {
  const sobra = cuando.fecha.getMinutes() % paso
  return sumarMinutos(cuando, sentido === 1 ? paso - sobra : -(sobra || paso))
}

/** Cambia el día (`AAAA-MM-DD`) y conserva la hora y el tipo. */
export function conDia(cuando: Cuando, dia: string): Cuando {
  return { ...cuando, fecha: enDia(dia, cuando.fecha) }
}

export function conMomento(cuando: Cuando, momento: Momento): Cuando {
  return { ...cuando, momento, momentoElegido: true }
}

/** Aún no ha llegado: no se puede registrar una comida en el futuro. */
export function esFutura(fecha: Date, ahora: Date): boolean {
  return fecha.getTime() > ahora.getTime()
}

/** Los campos de una comida que dicen cuándo fue, siempre coherentes entre sí. */
export function camposCuando({
  fecha,
  momento,
}: Cuando): Pick<Comida, 'creada' | 'dia' | 'momento'> {
  return { creada: fecha.toISOString(), dia: claveDia(fecha), momento }
}

/** La comida en otro día, hora o tipo. Si solo cambia el tipo, la fecha queda como estaba. */
export function moverComida(comida: Comida, cuando: Cuando): Comida {
  const mismaFecha = cuandoDe(comida).fecha.getTime() === cuando.fecha.getTime()
  return mismaFecha
    ? { ...comida, momento: cuando.momento }
    : { ...comida, ...camposCuando(cuando) }
}
