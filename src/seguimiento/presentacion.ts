// Textos del historial que dependen de la fecha o del resumen del día.
import { claveDia } from '../datos/fechas.ts'
import {
  formatoDiaMes,
  formatoDiaSemana,
  formatoKcal,
  formatoMes,
  mayuscula,
} from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { fechaDeClave, sumarDias, type EstadoDia } from './dias.ts'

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

/** «Buenos días» de 6 a 13:59, «Buenas tardes» de 14 a 20:59 y «Buenas noches» el resto. */
export function saludo(fecha: Date, apodo?: string): string {
  const hora = fecha.getHours()
  const s = textos.hoy.saludos
  const base = hora >= 6 && hora < 14 ? s.manana : hora >= 14 && hora < 21 ? s.tarde : s.noche
  const nombre = apodo?.trim()
  return nombre ? textos.hoy.saludoConNombre(base, nombre) : base
}
