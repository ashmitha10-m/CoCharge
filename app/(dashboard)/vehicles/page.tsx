"use client"

import { useState, type FormEvent } from "react"
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import {
  CarFront,
  Plus,
  Pencil,
  Trash2,
  X,
  BatteryCharging,
  Plug,
  Star,
  Loader2,
  ArrowRight,
  Zap,
} from "lucide-react"

const supabase = createClient()

type VehicleModel = {
  model: string
  variants: {
    name: string
    battery: number
    connectors: string[]
  }[]
}

const VEHICLE_CATALOGUE: Record<string, Record<string, VehicleModel[]>> = {
  Car: {
    Tata: [
      {
        model: "Nexon EV",
        variants: [
          { name: "Medium Range", battery: 30, connectors: ["CCS2", "Type 2"] },
          { name: "Long Range", battery: 45, connectors: ["CCS2", "Type 2"] },
        ],
      },
      {
        model: "Punch EV",
        variants: [
          { name: "Medium Range", battery: 25, connectors: ["CCS2", "Type 2"] },
          { name: "Long Range", battery: 35, connectors: ["CCS2", "Type 2"] },
        ],
      },
      {
        model: "Tiago EV",
        variants: [
          { name: "Medium Range", battery: 19.2, connectors: ["CCS2", "Type 2"] },
          { name: "Long Range", battery: 24, connectors: ["CCS2", "Type 2"] },
        ],
      },
    ],
    MG: [
      {
        model: "Comet EV",
        variants: [{ name: "Standard", battery: 17.3, connectors: ["Type 2"] }],
      },
      {
        model: "ZS EV",
        variants: [
          { name: "Excite", battery: 50.3, connectors: ["CCS2", "Type 2"] },
          { name: "Exclusive", battery: 50.3, connectors: ["CCS2", "Type 2"] },
        ],
      },
    ],
    Mahindra: [
      {
        model: "XUV400",
        variants: [
          { name: "EC", battery: 34.5, connectors: ["CCS2", "Type 2"] },
          { name: "EL", battery: 39.4, connectors: ["CCS2", "Type 2"] },
        ],
      },
    ],
    Hyundai: [
      {
        model: "Kona Electric",
        variants: [{ name: "Premium", battery: 39.2, connectors: ["CCS2", "Type 2"] }],
      },
      {
        model: "IONIQ 5",
        variants: [{ name: "Standard", battery: 72.6, connectors: ["CCS2", "Type 2"] }],
      },
    ],
    BYD: [
      {
        model: "Atto 3",
        variants: [
          { name: "Dynamic", battery: 49.9, connectors: ["CCS2", "Type 2"] },
          { name: "Premium", battery: 60.5, connectors: ["CCS2", "Type 2"] },
        ],
      },
      {
        model: "e6",
        variants: [{ name: "Standard", battery: 71.7, connectors: ["CCS2", "Type 2"] }],
      },
    ],
  },
  Scooter: {
    Ather: [
      {
        model: "450X",
        variants: [
          { name: "Standard", battery: 2.9, connectors: [] },
          { name: "Extended Range", battery: 3.7, connectors: [] },
        ],
      },
      {
        model: "Rizta",
        variants: [
          { name: "S", battery: 2.9, connectors: [] },
          { name: "Z", battery: 3.7, connectors: [] },
        ],
      },
    ],
    "Ola Electric": [
      {
        model: "S1 Pro",
        variants: [
          { name: "Standard", battery: 4, connectors: [] },
          { name: "Long Range", battery: 5.2, connectors: [] },
        ],
      },
      {
        model: "S1 X",
        variants: [
          { name: "Standard", battery: 2, connectors: [] },
          { name: "Plus", battery: 3, connectors: [] },
        ],
      },
    ],
    TVS: [
      {
        model: "iQube",
        variants: [
          { name: "Standard", battery: 3.1, connectors: [] },
          { name: "ST", battery: 5.3, connectors: [] },
        ],
      },
    ],
    Bajaj: [
      {
        model: "Chetak",
        variants: [
          { name: "Standard", battery: 3, connectors: [] },
          { name: "Premium", battery: 3.5, connectors: [] },
        ],
      },
    ],
  },
  Bike: {
    Revolt: [
      {
        model: "RV400",
        variants: [{ name: "Standard", battery: 3.24, connectors: [] }],
      },
    ],
    Ultraviolette: [
      {
        model: "F77",
        variants: [
          { name: "Standard", battery: 7.1, connectors: [] },
          { name: "Recon", battery: 10.3, connectors: [] },
        ],
      },
    ],
  },
  Other: {},
}

type Vehicle = {
  id: string
  user_id: string
  manufacturer: string
  model: string
  variant: string | null
  vehicle_type: string | null
  battery_capacity_kwh: number | null
  connector_types: string[]
  is_default: boolean
  created_at: string
}

type VehicleForm = {
  vehicle_type: string
  manufacturer: string
  model: string
  variant: string
  battery_capacity_kwh: string
  connector_types: string[]
}

const emptyForm: VehicleForm = {
  vehicle_type: "Car",
  manufacturer: "",
  model: "",
  variant: "",
  battery_capacity_kwh: "",
  connector_types: [],
}

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary/60 focus:border-accent focus:ring-2 focus:ring-accent/10 disabled:cursor-not-allowed disabled:opacity-50"

export default function VehiclesPage() {
  const queryClient = useQueryClient()

  const [showForm, setShowForm] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [form, setForm] = useState<VehicleForm>(emptyForm)
  const [formError, setFormError] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ["vehicles-user"],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser()
      if (error) throw error
      if (!data.user) throw new Error("Please log in to manage your vehicles.")
      return data.user
    },
  })

  const {
    data: vehicles = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["my-vehicles", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vehicles" as any)
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })

      if (error) throw error
      return (data ?? []) as Vehicle[]
    },
  })

  const manufacturers = Object.keys(VEHICLE_CATALOGUE[form.vehicle_type] ?? {})

  const availableModels =
    VEHICLE_CATALOGUE[form.vehicle_type]?.[form.manufacturer] ?? []

  const selectedModel = availableModels.find(
    (item) => item.model === form.model
  )

  const availableVariants = selectedModel?.variants ?? []

  const selectedVariant = availableVariants.find(
    (item) => item.name === form.variant
  )

  function updateVehicleType(type: string) {
    setForm({ ...emptyForm, vehicle_type: type })
  }

  function updateManufacturer(manufacturer: string) {
    setForm({
      ...form,
      manufacturer,
      model: "",
      variant: "",
      battery_capacity_kwh: "",
      connector_types: [],
    })
  }

  function updateModel(modelName: string) {
    const model = availableModels.find((item) => item.model === modelName)

    setForm({
      ...form,
      model: modelName,
      variant: "",
      battery_capacity_kwh: "",
      connector_types: [],
    })

    if (model?.variants.length === 1) {
      const variant = model.variants[0]
      setForm((current) => ({
        ...current,
        model: modelName,
        variant: variant.name,
        battery_capacity_kwh: variant.battery.toString(),
        connector_types: variant.connectors,
      }))
    }
  }

  function updateVariant(variantName: string) {
    const variant = availableVariants.find(
      (item) => item.name === variantName
    )

    setForm({
      ...form,
      variant: variantName,
      battery_capacity_kwh: variant ? variant.battery.toString() : "",
      connector_types: variant?.connectors ?? [],
    })
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please log in first.")

      const vehicleData = {
        manufacturer: form.manufacturer,
        model: form.model,
        variant: form.variant || null,
        vehicle_type: form.vehicle_type,
        battery_capacity_kwh: form.battery_capacity_kwh
          ? Number(form.battery_capacity_kwh)
          : null,
        connector_types: form.connector_types,
      }

      if (editingVehicle) {
        const { error } = await supabase
          .from("vehicles" as any)
          .update(vehicleData)
          .eq("id", editingVehicle.id)
          .eq("user_id", user.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from("vehicles" as any)
          .insert({
            ...vehicleData,
            user_id: user.id,
            is_default: vehicles.length === 0,
          })

        if (error) throw error
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["my-vehicles"] })
      setShowForm(false)
      setEditingVehicle(null)
      setForm(emptyForm)
      setFormError("")
      setSuccessMessage(
        editingVehicle
          ? "Vehicle updated successfully!"
          : "Vehicle added successfully!"
      )
    },
    onError: (error: Error) => setFormError(error.message),
  })

  const defaultMutation = useMutation({
    mutationFn: async (vehicleId: string) => {
      if (!user) throw new Error("Please log in first.")

      const { error: clearError } = await supabase
        .from("vehicles" as any)
        .update({ is_default: false })
        .eq("user_id", user.id)

      if (clearError) throw clearError

      const { error } = await supabase
        .from("vehicles" as any)
        .update({ is_default: true })
        .eq("id", vehicleId)
        .eq("user_id", user.id)

      if (error) throw error
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["my-vehicles"] })
      setSuccessMessage("Default vehicle updated!")
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (vehicleId: string) => {
      if (!user) throw new Error("Please log in first.")

      const { error } = await supabase
        .from("vehicles" as any)
        .delete()
        .eq("id", vehicleId)
        .eq("user_id", user.id)

      if (error) throw error
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["my-vehicles"] })
      setSuccessMessage("Vehicle deleted successfully!")
    },
  })

  function openAddForm() {
    setEditingVehicle(null)
    setForm(emptyForm)
    setFormError("")
    setSuccessMessage("")
    setShowForm(true)
  }

  function openEditForm(vehicle: Vehicle) {
    setEditingVehicle(vehicle)

    const type = vehicle.vehicle_type ?? "Car"
    const catalogue = VEHICLE_CATALOGUE[type]
    const manufacturerExists = !!catalogue?.[vehicle.manufacturer]
    const modelExists = catalogue?.[vehicle.manufacturer]?.some(
      (item) => item.model === vehicle.model
    )

    setForm({
      vehicle_type: type,
      manufacturer: manufacturerExists ? vehicle.manufacturer : "",
      model: modelExists ? vehicle.model : "",
      variant: vehicle.variant ?? "",
      battery_capacity_kwh:
        vehicle.battery_capacity_kwh?.toString() ?? "",
      connector_types: vehicle.connector_types ?? [],
    })

    setFormError("")
    setSuccessMessage("")
    setShowForm(true)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError("")
    setSuccessMessage("")

    if (!form.manufacturer || !form.model || !form.variant) {
      setFormError(
        "Please select your vehicle type, manufacturer, model and variant."
      )
      return
    }

    saveMutation.mutate()
  }

  if (userLoading || isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-accent" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center text-text-secondary">
        Please log in to manage your vehicles.
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-5 text-red-500">
        Unable to load vehicles: {(error as Error).message}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-10">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="rounded-lg bg-accent/10 p-2 text-accent">
              <CarFront className="size-4" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Driver Profile
            </p>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-text-primary">
            My Vehicles
          </h1>

          <p className="mt-2 max-w-xl text-sm text-text-secondary">
            Manage your electric vehicles and keep your charging preferences up to date.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-background shadow-sm transition-all hover:-translate-y-0.5 hover:opacity-90"
        >
          <Plus className="size-4" />
          Add Vehicle
        </button>
      </div>

      {/* Overview */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-text-secondary">Total vehicles</p>
            <CarFront className="size-5 text-accent" />
          </div>
          <p className="mt-3 text-3xl font-bold text-text-primary">
            {vehicles.length}
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            Vehicles in your garage
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-text-secondary">Default vehicle</p>
            <Star className="size-5 text-accent" />
          </div>
          <p className="mt-3 truncate text-xl font-bold text-text-primary">
            {vehicles.find((vehicle) => vehicle.is_default)
              ? vehicles.find((vehicle) => vehicle.is_default)!.model
              : "Not set"}
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            Used for your charging preferences
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-text-secondary">Total battery capacity</p>
            <BatteryCharging className="size-5 text-accent" />
          </div>
          <p className="mt-3 text-3xl font-bold text-text-primary">
            {vehicles
              .reduce(
                (total, vehicle) =>
                  total + Number(vehicle.battery_capacity_kwh ?? 0),
                0
              )
              .toFixed(1)}
            <span className="ml-1 text-sm font-medium text-text-secondary">
              kWh
            </span>
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            Combined registered capacity
          </p>
        </div>
      </div>

      {/* Feedback */}
      {successMessage && (
        <div className="flex items-center gap-3 rounded-xl border border-green-500/30 bg-green-500/5 px-4 py-3 text-sm text-green-600">
          <span className="flex size-7 items-center justify-center rounded-full bg-green-500/10">
            <Star className="size-4" />
          </span>
          {successMessage}
          <button
            onClick={() => setSuccessMessage("")}
            className="ml-auto rounded-lg p-1 hover:bg-green-500/10"
            aria-label="Dismiss message"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {deleteMutation.isError && (
        <p className="text-sm text-red-500">
          {(deleteMutation.error as Error).message}
        </p>
      )}

      {defaultMutation.isError && (
        <p className="text-sm text-red-500">
          {(defaultMutation.error as Error).message}
        </p>
      )}

      {/* Add / Edit form */}
      {showForm && (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          <div className="flex items-center justify-between border-b border-border bg-background/50 px-5 py-5 md:px-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Vehicle Details
              </p>
              <h2 className="mt-1 text-xl font-bold text-text-primary">
                {editingVehicle ? "Edit Vehicle" : "Add a Vehicle"}
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Select your EV to configure charging compatibility.
              </p>
            </div>

            <button
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-border p-2 text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
              aria-label="Close form"
            >
              <X className="size-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-5 md:p-7">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-text-primary">
                  Vehicle Type *
                </label>
                <select
                  value={form.vehicle_type}
                  onChange={(e) => updateVehicleType(e.target.value)}
                  className={inputClass}
                >
                  <option value="Car">Electric Car</option>
                  <option value="Scooter">Electric Scooter</option>
                  <option value="Bike">Electric Bike</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-text-primary">
                  Manufacturer *
                </label>
                <select
                  value={form.manufacturer}
                  onChange={(e) => updateManufacturer(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select manufacturer</option>
                  {manufacturers.map((manufacturer) => (
                    <option key={manufacturer} value={manufacturer}>
                      {manufacturer}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-text-primary">
                  Model *
                </label>
                <select
                  value={form.model}
                  onChange={(e) => updateModel(e.target.value)}
                  disabled={!form.manufacturer}
                  className={inputClass}
                >
                  <option value="">Select model</option>
                  {availableModels.map((item) => (
                    <option key={item.model} value={item.model}>
                      {item.model}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-text-primary">
                  Variant *
                </label>
                <select
                  value={form.variant}
                  onChange={(e) => updateVariant(e.target.value)}
                  disabled={!form.model}
                  className={inputClass}
                >
                  <option value="">Select variant</option>
                  {availableVariants.map((variant) => (
                    <option key={variant.name} value={variant.name}>
                      {variant.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Vehicle specifications */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-background p-5">
                <div className="flex items-center gap-2 text-text-secondary">
                  <BatteryCharging className="size-5 text-accent" />
                  <span className="text-sm font-medium">
                    Battery Capacity
                  </span>
                </div>
                <p className="mt-3 text-xl font-bold text-text-primary">
                  {selectedVariant
                    ? `${selectedVariant.battery} kWh`
                    : "Not selected"}
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  Catalogue estimate. Check your vehicle specifications.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-background p-5">
                <div className="flex items-center gap-2 text-text-secondary">
                  <Plug className="size-5 text-accent" />
                  <span className="text-sm font-medium">Connector Type</span>
                </div>
                <p className="mt-3 text-xl font-bold text-text-primary">
                  {selectedVariant
                    ? selectedVariant.connectors.length
                      ? selectedVariant.connectors.join(", ")
                      : "Model-specific charger"
                    : "Not selected"}
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  Confirm the connector in your vehicle manual.
                </p>
              </div>
            </div>

            {formError && (
              <p className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-500">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap gap-3 border-t border-border pt-5">
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-background transition-all hover:opacity-90 disabled:opacity-50"
              >
                {saveMutation.isPending && (
                  <Loader2 className="size-4 animate-spin" />
                )}
                {editingVehicle ? "Save Changes" : "Add Vehicle"}
                {!saveMutation.isPending && <ArrowRight className="size-4" />}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-border px-6 py-3 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-2"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Vehicle collection */}
      <div>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-text-primary">
              Your Garage
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              {vehicles.length} registered{" "}
              {vehicles.length === 1 ? "vehicle" : "vehicles"}
            </p>
          </div>
        </div>

        {vehicles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-accent/10">
              <CarFront className="size-8 text-accent" />
            </div>

            <h3 className="mt-5 text-xl font-bold text-text-primary">
              Your garage is empty
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-text-secondary">
              Add your electric vehicle to discover compatible charging
              stations and make bookings more easily.
            </p>

            <button
              onClick={openAddForm}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-background transition-all hover:opacity-90"
            >
              <Plus className="size-4" />
              Add Your First Vehicle
            </button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {vehicles.map((vehicle) => (
              <div
                key={vehicle.id}
                className={`group overflow-hidden rounded-2xl border bg-surface transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${
                  vehicle.is_default
                    ? "border-accent/40 shadow-sm"
                    : "border-border"
                }`}
              >
                <div className="flex items-start justify-between border-b border-border-subtle p-5">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent transition-colors group-hover:bg-accent/15">
                      <CarFront className="size-7" />
                    </div>

                    <div className="min-w-0">
                      <p className="mb-1 text-xs font-medium uppercase tracking-wider text-text-secondary">
                        {vehicle.vehicle_type ?? "Electric Vehicle"}
                      </p>
                      <h3 className="truncate text-lg font-bold text-text-primary">
                        {vehicle.manufacturer} {vehicle.model}
                      </h3>
                      <p className="mt-0.5 text-sm text-text-secondary">
                        {vehicle.variant || "Standard variant"}
                      </p>
                    </div>
                  </div>

                  {vehicle.is_default && (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-accent/20 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent">
                      <Star className="size-3 fill-current" />
                      Default
                    </span>
                  )}
                </div>

                <div className="space-y-5 p-5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-background p-4">
                      <div className="flex items-center gap-2 text-text-secondary">
                        <BatteryCharging className="size-4" />
                        <span className="text-xs">Battery</span>
                      </div>
                      <p className="mt-2 text-lg font-bold text-text-primary">
                        {vehicle.battery_capacity_kwh
                          ? `${vehicle.battery_capacity_kwh} kWh`
                          : "Not specified"}
                      </p>
                    </div>

                    <div className="rounded-xl bg-background p-4">
                      <div className="flex items-center gap-2 text-text-secondary">
                        <Plug className="size-4" />
                        <span className="text-xs">Connectors</span>
                      </div>
                      <p className="mt-2 text-lg font-bold text-text-primary">
                        {vehicle.connector_types?.length
                          ? vehicle.connector_types.length
                          : "Model-specific"}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-text-secondary">
                      Compatible connectors
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {vehicle.connector_types?.length ? (
                        vehicle.connector_types.map((connector) => (
                          <span
                            key={connector}
                            className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-text-primary"
                          >
                            {connector}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm text-text-secondary">
                          Model-specific charger
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4">
                    {!vehicle.is_default && (
                      <button
                        onClick={() => {
                          setSuccessMessage("")
                          defaultMutation.mutate(vehicle.id)
                        }}
                        disabled={defaultMutation.isPending}
                        className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-secondary transition-colors hover:border-accent/40 hover:bg-accent/5 hover:text-accent disabled:opacity-50"
                      >
                        <Star className="size-3.5" />
                        Set as Default
                      </button>
                    )}

                    <button
                      onClick={() => openEditForm(vehicle)}
                      className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </button>

                    <button
                      onClick={() => {
                        const confirmed = window.confirm(
                          `Delete ${vehicle.manufacturer} ${vehicle.model}?`
                        )
                        if (confirmed) deleteMutation.mutate(vehicle.id)
                      }}
                      disabled={deleteMutation.isPending}
                      className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-xs font-medium text-red-500 transition-colors hover:bg-red-500/5 disabled:opacity-50"
                    >
                      <Trash2 className="size-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}