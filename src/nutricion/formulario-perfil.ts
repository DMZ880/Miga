// Los datos corporales mientras se escriben en el perfil: textos que pueden estar vacíos,
// a medias o fuera de rango. Aquí se leen y se revisan; el cálculo está en objetivos.ts.
import {
  CAMPOS_NUMERICOS,
  RANGO_DATOS,
  type Actividad,
  type CampoNumerico,
  type DatosPerfil,
  type Sexo,
} from './objetivos.ts'

export interface BorradorDatos extends Record<CampoNumerico, string> {
  sexo: Sexo
  actividad: Actividad
  fuerza: boolean
}

const aTexto = (valor: number | undefined) =>
  valor === undefined ? '' : String(valor).replace('.', ',')

export function aBorrador(datos: DatosPerfil | undefined): BorradorDatos {
  return {
    sexo: datos?.sexo ?? 'mujer',
    edad: aTexto(datos?.edad),
    pesoKg: aTexto(datos?.pesoKg),
    alturaCm: aTexto(datos?.alturaCm),
    actividad: datos?.actividad ?? 'ligera',
    fuerza: datos?.fuerza ?? false,
  }
}

function aNumero(texto: string): number | undefined {
  const limpio = texto.trim().replace(',', '.')
  return limpio === '' ? undefined : Number(limpio)
}

/**
 * Centímetros de una altura escrita en metros («1,72» o «1.72»), o `undefined` si no lo está.
 * No hay confusión posible: nadie mide entre 1,2 y 2,3 cm.
 */
export function metrosACentimetros(texto: string): number | undefined {
  const cm = Math.round((aNumero(texto) ?? 0) * 100)
  const { min, max } = RANGO_DATOS.alturaCm
  return cm >= min && cm <= max ? cm : undefined
}

function valorDe(borrador: BorradorDatos, campo: CampoNumerico): number | undefined {
  const texto = borrador[campo]
  return (campo === 'alturaCm' ? metrosACentimetros(texto) : undefined) ?? aNumero(texto)
}

/** Lo escrito, dato a dato: un campo vacío o ilegible no se lleva por delante los demás. */
export function aDatos(borrador: BorradorDatos): DatosPerfil {
  const datos: DatosPerfil = {
    sexo: borrador.sexo,
    actividad: borrador.actividad,
    fuerza: borrador.fuerza,
  }
  for (const campo of CAMPOS_NUMERICOS) {
    const valor = valorDe(borrador, campo)
    if (valor !== undefined && Number.isFinite(valor)) datos[campo] = valor
  }
  return datos
}

export type EstadoCampo = 'bien' | 'falta' | 'fueraDeRango'

/** Un campo vacío se puede guardar; uno fuera de rango (o que no es un número), no. */
export function revisarCampo(borrador: BorradorDatos, campo: CampoNumerico): EstadoCampo {
  const valor = valorDe(borrador, campo)
  if (valor === undefined) return 'falta'
  const { min, max } = RANGO_DATOS[campo]
  return valor >= min && valor <= max ? 'bien' : 'fueraDeRango'
}

export function camposFueraDeRango(borrador: BorradorDatos): CampoNumerico[] {
  return CAMPOS_NUMERICOS.filter((campo) => revisarCampo(borrador, campo) === 'fueraDeRango')
}
