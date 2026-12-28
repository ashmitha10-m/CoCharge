
"use client"

import { motion } from "framer-motion"
import { Locate } from "lucide-react"

interface MapControlsProps {
  onLocate?: () => void
  onZoomIn?: () => void
  onZoomOut?: () => void
  isLocating?: boolean
}

export function MapControls({
  onLocate,
  isLocating = false,
}: MapControlsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="absolute bottom-5 left-5 z-10"
    >
      <ControlButton
        onClick={onLocate}
        aria-label="Center on my location"
        disabled={isLocating}
        title="Find my location"
      >
        <Locate
          className={`size-5 ${
            isLocating ? "animate-pulse" : ""
          }`}
        />
      </ControlButton>
    </motion.div>
  )
}

function ControlButton({
  children,
  onClick,
  "aria-label": ariaLabel,
  disabled,
  title,
}: {
  children: React.ReactNode
  onClick?: () => void
  "aria-label": string
  disabled?: boolean
  title?: string
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      title={title}
      whileHover={{ scale: 1.06, y: -1 }}
      whileTap={{ scale: 0.95 }}
      className="flex size-11 items-center justify-center rounded-xl border border-white/10 bg-[#15171b]/95 text-text-primary shadow-xl shadow-black/20 backdrop-blur-xl transition-colors hover:border-accent/40 hover:bg-accent/10 hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </motion.button>
  )
}
