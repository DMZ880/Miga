import type { ReactNode } from 'react'

const LADO = 112
const TRAZO = 14
const RADIO = (LADO - TRAZO) / 2
const CIRCUNFERENCIA = 2 * Math.PI * RADIO

/** Anillo de progreso de 112 px, grueso y con extremos rectos. `proporcion` de 0 a 1 (por encima de 1 se ve lleno). */
export function Anillo({ proporcion, children }: { proporcion: number; children: ReactNode }) {
  const lleno = Math.min(1, Math.max(0, proporcion)) * CIRCUNFERENCIA
  return (
    <div className="anillo">
      <svg
        width={LADO}
        height={LADO}
        viewBox={`0 0 ${String(LADO)} ${String(LADO)}`}
        aria-hidden="true"
      >
        <circle
          className="anillo__pista"
          cx={LADO / 2}
          cy={LADO / 2}
          r={RADIO}
          strokeWidth={TRAZO}
        />
        {lleno > 0 && (
          <circle
            className="anillo__progreso"
            cx={LADO / 2}
            cy={LADO / 2}
            r={RADIO}
            strokeWidth={TRAZO}
            strokeDasharray={`${String(lleno)} ${String(CIRCUNFERENCIA)}`}
            transform={`rotate(-90 ${String(LADO / 2)} ${String(LADO / 2)})`}
          />
        )}
      </svg>
      <div className="anillo__centro">{children}</div>
    </div>
  )
}
