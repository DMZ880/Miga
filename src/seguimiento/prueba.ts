// Comidas de ejemplo para los tests del seguimiento.
import type { Comida } from '../datos/almacen.ts'

export function comidaDePrueba(id: string, creada: string, cambios: Partial<Comida> = {}): Comida {
  return {
    id,
    creada,
    dia: creada.slice(0, 10),
    momento: 'comida',
    plato: 'Arroz con pollo',
    alimentos: [
      {
        nombre: 'Arroz',
        cantidad: '1 plato',
        gramos: 200,
        kcal: 500,
        proteinas: 30,
        carbohidratos: 60,
        grasas: 12.5,
        fibra: 2,
        azucares: 1,
        manual: false,
      },
    ],
    total: { kcal: 500, proteinas: 30, carbohidratos: 60, grasas: 12.5, fibra: 2, azucares: 1 },
    confianza: 'media',
    origen: 'foto',
    ...cambios,
  }
}
