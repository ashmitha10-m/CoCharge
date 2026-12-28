
"use client"

import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"

export interface DefaultVehicle {
  id: string
  manufacturer: string
  model: string
  variant: string | null
  vehicle_type: string
  battery_capacity_kwh: number | null
  connector_types: string[]
  is_default: boolean
}

export function useDefaultVehicle() {
  const supabase = createClient()

  return useQuery({
    queryKey: ["default-vehicle"],

    queryFn: async (): Promise<DefaultVehicle[]> => {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError) throw authError
      if (!user) return []

      const { data, error } = await supabase
        .from("vehicles")
        .select(
          "id, manufacturer, model, variant, vehicle_type, battery_capacity_kwh, connector_types, is_default"
        )
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })

      if (error) throw error

      return (data ?? []) as DefaultVehicle[]
    },

    staleTime: 5 * 60 * 1000,
  })
}
