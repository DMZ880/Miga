// Textos del historial que dependen de la fecha o del resumen del día.
import type { Comida } from '../datos/almacen.ts'
import { claveDia } from '../datos/fechas.ts'
import {
  formatoDiaMes,
  formatoDiaSemana,
  formatoFechaConAnio,
  formatoFechaLarga,
  formatoKcal,
  formatoMes,
  mayuscula,
} from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { fechaDeClave, sumarDias, type EstadoDia } from './dias.ts'
import { periodoDeClave } from './progreso.ts'

/** «Semana del 14 al 20 de diciembre» o «Semana del 28 de diciembre al 3 de enero». */
export function nombreSemana(lunes: Date): string {
  const domingo = sumarDias(lunes, 6)
  const desde =
    lunes.getMonth() === domingo.getMonth() ? String(lunes.getDate()) : formatoDiaMes(lunes)
  return textos.historial.semana(desde, formatoDiaMes(domingo))
}

/** «Hoy, sábado 19», «Ayer, viernes 18» o «Jueves 17». */
export function nombreDia(dia: string, hoy: Date): string {
  const fecha = fechaDeClave(dia)
  if (dia === claveDia(hoy)) return textos.historial.hoy(formatoDiaSemana(fecha))
  if (dia === claveDia(sumarDias(hoy, -1))) return textos.historial.ayer(formatoDiaSemana(fecha))
  return mayuscula(formatoDiaSemana(fecha))
}

/** «Hoy», «Ayer», «Jueves, 17 de diciembre» o, de otro año, «Viernes, 19 de diciembre de 2025». */
export function nombreDiaCompleto(dia: string, hoy: Date): string {
  if (dia === claveDia(hoy)) return textos.cuando.dias.hoy
  if (dia === claveDia(sumarDias(hoy, -1))) return textos.cuando.dias.ayer
  const fecha = fechaDeClave(dia)
  return fecha.getFullYear() === hoy.getFullYear()
    ? formatoFechaLarga(fecha)
    : formatoFechaConAnio(fecha)
}

/** Dónde ha quedado una comida: «Comida de hoy», «Comida de ayer», «Cena del jueves, 17 de…». */
export function lugarDe(comida: Pick<Comida, 'dia' | 'momento'>, hoy: Date): string {
  const momento = textos.momentos[comida.momento]
  const dia = nombreDiaCompleto(comida.dia, hoy).toLocaleLowerCase('es-ES')
  const esCercano = comida.dia >= claveDia(sumarDias(hoy, -1))
  return esCercano ? textos.cuando.momentoDe(momento, dia) : textos.cuando.momentoDel(momento, dia)
}

/** Lo mismo al guardar: el día solo se dice si no es hoy, que es lo normal. */
export function lugarAlGuardar(comida: Pick<Comida, 'dia' | 'momento'>, hoy: Date): string {
  return comida.dia === claveDia(hoy) ? textos.momentos[comida.momento] : lugarDe(comida, hoy)
}

/** «quedan 1135 kcal», «objetivo cumplido», «210 kcal por debajo»… */
export function textoEstado(estado: EstadoDia): string {
  const e = textos.estadoDia
  switch (estado.tipo) {
    case 'vacio':
      return e.vacio
    case 'sinObjetivo':
      return ''
    case 'quedan':
      return e.quedan(formatoKcal(estado.kcal))
    case 'cumplido':
      return e.cumplido
    case 'debajo':
      return e.debajo(formatoKcal(estado.kcal))
    case 'encima':
      return e.encima(formatoKcal(estado.kcal))
  }
}

/** «Diciembre de 2026». */
export function nombreMes(fecha: Date): string {
  return mayuscula(formatoMes(fecha))
}

/** Nombre de la semana o del mes de una clave («semana:2026-12-14»). */
export function nombrePeriodo(clave: string): string {
  const { periodo, rango } = periodoDeClave(clave)
  const inicio = fechaDeClave(rango.desde)
  return periodo === 'semana' ? nombreSemana(inicio) : nombreMes(inicio)
}

/** «Buenos días» de 6 a 13:59, «Buenas tardes» de 14 a 20:59 y «Buenas noches» el resto. */
export function saludo(fecha: Date, apodo?: string): string {
  const hora = fecha.getHours()
  const s = textos.hoy.saludos
  const base = hora >= 6 && hora < 14 ? s.manana : hora >= 14 && hora < 21 ? s.tarde : s.noche
  const nombre = apodo?.trim()
  return nombre ? textos.hoy.saludoConNombre(base, nombre) : base
}
