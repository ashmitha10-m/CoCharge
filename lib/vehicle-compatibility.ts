
interface VehicleConnectorInfo {
  connector_types: string[]
  vehicle_type: string
}

interface StationConnectorInfo {
  connector_types: string[]
}

export type CompatibilityResult = {
  status: "compatible" | "incompatible" | "unknown"
  reason: string
}

export function checkVehicleCompatibility(
  vehicle: VehicleConnectorInfo,
  station: StationConnectorInfo
): CompatibilityResult {
  const vehicleConnectors = vehicle.connector_types ?? []
  const stationConnectors = station.connector_types ?? []

  // Model-specific charging: connector information is not available.
  if (vehicleConnectors.length === 0) {
    return {
      status: "unknown",
      reason: "Model-specific charging. Compatibility needs verification.",
    }
  }

  if (stationConnectors.length === 0) {
    return {
      status: "unknown",
      reason: "Station connector information is unavailable.",
    }
  }

  // Check whether at least one connector matches.
  const matchingConnector = vehicleConnectors.find((connector) =>
    stationConnectors.includes(connector)
  )

  if (matchingConnector) {
    return {
      status: "compatible",
      reason: `Supports ${matchingConnector} charging.`,
    }
  }

  return {
    status: "incompatible",
    reason: `Your vehicle requires ${vehicleConnectors.join(" or ")}.`,
  }
}
