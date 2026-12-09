import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import App from './ui/App'
import { startUpdates } from './updates'
import { herstelPlek, volgPlek } from './ui/plek'

herstelPlek()
volgPlek()
startUpdates()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
)
