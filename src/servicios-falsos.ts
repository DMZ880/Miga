// Solo para desarrollo en el navegador (VITE_IA_FALSA=1 en .env.local): análisis inventados
// para probar las pantallas sin Firebase ni Worker. No entra en el APK (import.meta.env.DEV).
import type { Alimento, PeticionAnalisis } from '../worker/src/analisis/contrato.ts'
import { sumarNutrientes } from '../worker/src/analisis/validacion.ts'
import type { ResultadoAnalisis } from './analisis/cliente.ts'
import type { Cuenta } from './auth/sesion.ts'
import type { CopiaBajada } from './copia/cliente.ts'
import type { ServiciosCopia } from './copia/servicio.ts'
import type { Servicios } from './servicios.ts'

const ARROZ: Alimento = {
  nombre: 'Arroz blanco cocido',
  cantidad: '1 plato',
  gramos: 180,
  kcal: 234,
  proteinas: 4.9,
  carbohidratos: 50.4,
  grasas: 0.5,
  fibra: 0.7,
  azucares: 0.2,
}
const POLLO: Alimento = {
  nombre: 'Pollo a la plancha',
  cantidad: '1 filete',
  gramos: 120,
  kcal: 198,
  proteinas: 37.2,
  carbohidratos: 0,
  grasas: 4.3,
  fibra: 0,
  azucares: 0,
}
const ACEITE: Alimento = {
  nombre: 'Aceite de oliva',
  cantidad: '1 cucharada',
  gramos: 10,
  kcal: 88,
  proteinas: 0,
  carbohidratos: 0,
  grasas: 10,
  fibra: 0,
  azucares: 0,
}
const PIMIENTO: Alimento = {
  nombre: 'Pimiento y cebolla',
  cantidad: 'un puñado',
  gramos: 60,
  kcal: 20,
  proteinas: 0.7,
  carbohidratos: 4,
  grasas: 0.1,
  fibra: 1.3,
  azucares: 2.6,
}

const esperar = (ms: number) =>
  new Promise<void>((resolver) => {
    setTimeout(resolver, ms)
  })

/**
 * Copia en la nube en memoria (se pierde al recargar). Para probar «Recuperar» con datos,
 * guarda antes una copia en sessionStorage con la clave `miga-copia-falsa`.
 */
function copiaFalsa(): ServiciosCopia {
  let cuenta: Cuenta | null = null
  let guardada: CopiaBajada | null = null
  const previa = sessionStorage.getItem('miga-copia-falsa')
  if (previa) guardada = JSON.parse(previa) as CopiaBajada
  return {
    cuenta: () => Promise.resolve(cuenta),
    async entrar() {
      await esperar(600)
      cuenta = { email: 'prueba@ejemplo.com', nombre: 'Prueba' }
      return { ok: true, entrada: { cuenta, cambioDeCuenta: guardada !== null } }
    },
    salir() {
      cuenta = null
      return Promise.resolve()
    },
    async subir(datos) {
      await esperar(800)
      const json = JSON.stringify(datos)
      guardada = { datos, actualizada: new Date().toISOString(), bytes: json.length }
      sessionStorage.setItem('miga-copia-falsa', JSON.stringify(guardada))
      return { ok: true, valor: { actualizada: guardada.actualizada, bytes: guardada.bytes } }
    },
    async bajar() {
      await esperar(600)
      return { ok: true, valor: guardada }
    },
    async borrar() {
      await esperar(400)
      guardada = null
      sessionStorage.removeItem('miga-copia-falsa')
      return { ok: true, valor: null }
    },
  }
}

export function serviciosFalsos(): Servicios {
  let usados = 0
  const limite = 20
  return {
    precalentar: () => undefined,
    copia: copiaFalsa(),
    consultarUso: () => Promise.resolve({ usados, limite, restantes: limite - usados }),
    analizar: (peticion: PeticionAnalisis, signal?: AbortSignal) =>
      new Promise<ResultadoAnalisis>((resolver) => {
        const temporizador = setTimeout(() => {
          const texto = 'texto' in peticion ? peticion.texto.toLowerCase() : ''
          if (texto.includes('error')) {
            resolver({ ok: false, error: texto.includes('limite') ? 'limite_diario' : 'red' })
            return
          }
          usados += 1
          const alimentos = texto.includes(' g de ')
            ? [{ ...PIMIENTO, nombre: texto, gramos: 100 }]
            : texto.includes('nada')
              ? []
              : texto.includes('dudoso')
                ? [ARROZ, { ...POLLO, revisar: true as const }]
                : [ARROZ, POLLO, ACEITE, PIMIENTO]
          resolver({
            ok: true,
            datos: {
              analisis: {
                plato: 'Arroz con pollo casero',
                alimentos,
                confianza: texto.includes('dudoso') ? 'baja' : 'media',
              },
              total: sumarNutrientes(alimentos),
              uso: { usados, limite, restantes: limite - usados },
            },
          })
        }, 1500)
        signal?.addEventListener('abort', () => {
          clearTimeout(temporizador)
          resolver({ ok: false, error: 'red' })
        })
      }),
  }
}
