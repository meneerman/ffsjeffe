import { motion } from 'motion/react'
import { useRef, type ReactNode } from 'react'
import { snel, veegtWeg } from './beweging'

/** Naar links vegen haalt de kaart weg; te kort of naar rechts veert terug. Verticaal scrollen blijft werken. */
export function Veegbaar({ weg, children }: { weg: () => void; children: ReactNode }) {
  // na een veeg mag het loslaten niet ook nog de link in de kaart openen
  const geveegd = useRef(false)
  return (
    <motion.div
      className="veegbaar"
      drag="x"
      dragDirectionLock
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 1, right: 0 }}
      dragTransition={{ bounceStiffness: snel.stiffness as number, bounceDamping: snel.damping as number }}
      onPointerDownCapture={() => { geveegd.current = false }}
      onDragStart={() => { geveegd.current = true }}
      onDragEnd={(_, info) => { if (veegtWeg(info.offset.x, info.velocity.x)) weg() }}
      onClickCapture={(e) => {
        if (!geveegd.current) return
        e.preventDefault()
        e.stopPropagation()
        geveegd.current = false
      }}
    >
      {children}
    </motion.div>
  )
}
