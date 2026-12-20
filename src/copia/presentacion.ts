// Textos de la copia en la nube que dependen de la fecha.
import { claveDia } from '../datos/fechas.ts'
import { formatoDiaMes, formatoHora } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { sumarDias } from '../seguimiento/dias.ts'

/** «hoy a las 14:05», «ayer a las 09:30» o «18 de diciembre a las 21:10». */
export function cuandoFue(iso: string, ahora: Date): string {
  const fecha = new Date(iso)
  const hora = formatoHora(fecha)
  const dia = claveDia(fecha)
  if (dia === claveDia(ahora)) return textos.copia.hoyA(hora)
  if (dia === claveDia(sumarDias(ahora, -1))) return textos.copia.ayerA(hora)
  return textos.copia.diaA(formatoDiaMes(fecha), hora)
}
