
"use client"

import { motion } from "framer-motion"
import { MapPin, Zap, Gauge } from "lucide-react"
import type { Station } from "@/types"
import { Card } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { ConnectorBadge } from "@/components/ui/ConnectorBadge"
import { cn } from "@/lib/utils"

interface StationCardProps {
  station: Station
  distance?: number
  onClick?: () => void
  className?: string
  compatibility?: {
    status: "compatible" | "incompatible" | "unknown"
    reason?: string
  } | null
}

export function StationCard({
  station,
  distance,
  onClick,
  className,
  compatibility,
}: StationCardProps) {
  const isActive = station.status === "active"

  const powerLabel =
    station.power_kw >= 50
      ? `${station.power_kw} kW DC Fast`
      : `${station.power_kw} kW`

  const compatibilityLabel = {
    compatible: "Compatible",
    incompatible: "Incompatible",
    unknown: "Verify compatibility",
  }

  const compatibilityStyle = {
    compatible:
      "border-accent-green/30 bg-accent-green/10 text-accent-green",
    incompatible:
      "border-red-400/30 bg-red-400/10 text-red-400",
    unknown:
      "border-accent-amber/30 bg-accent-amber/10 text-accent-amber",
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      whileHover={onClick ? { y: -3 } : undefined}
      className={className}
    >
      <Card
        className={cn(
          "group cursor-pointer overflow-hidden border border-border/70",
          "bg-surface transition-all duration-200",
          onClick &&
            "hover:border-accent/50 hover:shadow-lg hover:shadow-accent/5",
          !onClick && "cursor-default"
        )}
        onClick={onClick}
      >
        <div className="space-y-4">
          {/* Station name and price */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "h-2 w-2 shrink-0 rounded-full",
                    isActive ? "bg-accent-green" : "bg-accent-amber"
                  )}
                />

                <h3 className="truncate text-sm font-semibold text-text-primary transition-colors group-hover:text-accent">
                  {station.name}
                </h3>
              </div>

              {distance != null && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-text-muted">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {distance < 1
                    ? `${Math.round(distance * 1000)} m away`
                    : `${distance.toFixed(1)} km away`}
                </p>
              )}
            </div>

            <div className="shrink-0 text-right">
              <p className="text-lg font-bold tracking-tight text-accent">
                ₹{Number(station.price_per_kwh).toFixed(2)}
              </p>
              <p className="text-[11px] text-text-muted">
                per kWh
              </p>
            </div>
          </div>

          {/* Station specifications */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="secondary"
              className="inline-flex items-center gap-1.5 text-xs"
            >
              <Zap className="h-3 w-3" />
              {powerLabel}
            </Badge>

            {(station.connector_types ?? []).map((connector) => (
              <ConnectorBadge
                key={connector}
                type={connector}
              />
            ))}
          </div>

          {/* Bottom status row */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  isActive ? "bg-accent-green" : "bg-accent-amber"
                )}
              />
              <span
                className={cn(
                  "text-xs font-medium",
                  isActive ? "text-accent-green" : "text-accent-amber"
                )}
              >
                {isActive ? "Station active" : "Station inactive"}
              </span>
            </div>

            {compatibility && (
              <Badge
                variant="secondary"
                className={cn(
                  "border text-[11px] font-medium",
                  compatibilityStyle[compatibility.status]
                )}
              >
                {compatibilityLabel[compatibility.status]}
              </Badge>
            )}
          </div>

          {/* Compatibility explanation */}
          {compatibility?.reason && (
            <p className="text-xs leading-relaxed text-text-muted">
              {compatibility.reason}
            </p>
          )}
        </div>
      </Card>
    </motion.div>
  )
}
