// Solo para desarrollo en el navegador (VITE_IA_FALSA=1 en .env.local): análisis inventados
// para probar las pantallas sin Firebase ni Worker. No entra en el APK (import.meta.env.DEV).
import type { Alimento, PeticionAnalisis } from '../worker/src/analisis/contrato.ts'
import { sumarNutrientes } from '../worker/src/analisis/validacion.ts'
import type { ResultadoAnalisis } from './analisis/cliente.ts'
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

export function serviciosFalsos(): Servicios {
  let usados = 0
  const limite = 20
  return {
    precalentar: () => undefined,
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
              : [ARROZ, POLLO, ACEITE, PIMIENTO]
          resolver({
            ok: true,
            datos: {
              analisis: { plato: 'Arroz con pollo casero', alimentos, confianza: 'media' },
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
