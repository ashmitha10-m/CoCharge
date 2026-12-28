
"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { motion } from "framer-motion"
import {
  MapPin,
  Calendar,
  Zap,
  User,
  Settings,
  ChevronRight,
  CarFront,
  LogOut,
  Loader2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"

const navItems = [
  { href: "/", label: "Map", icon: MapPin },
  { href: "/vehicles", label: "My Vehicles", icon: CarFront },
  { href: "/bookings", label: "Bookings", icon: Calendar },
  { href: "/host", label: "Host", icon: Zap },
  { href: "/profile", label: "Profile", icon: User },
] as const

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  const [isSigningOut, setIsSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState("")

  const handleSignOut = async () => {
    if (isSigningOut) return

    setIsSigningOut(true)
    setSignOutError("")

    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signOut()

      if (error) throw error

      router.replace("/signed-out")
      router.refresh()
    } catch (error) {
      console.error("Sign out error:", error)
      setSignOutError("Unable to sign out. Please try again.")
      setIsSigningOut(false)
    }
  }

  return (
    <aside className="hidden h-full w-64 shrink-0 flex-col border-r border-white/[0.07] bg-[#101114] lg:flex">

      {/* Brand */}
      <div className="flex h-16 items-center gap-3 border-b border-white/[0.07] px-5">
        <div className="flex size-9 items-center justify-center rounded-xl border border-accent/20 bg-accent/15 shadow-sm shadow-accent/10">
          <Zap className="size-[18px] fill-accent/20 text-accent" />
        </div>

        <div className="flex flex-col">
          <span className="text-[15px] font-bold tracking-tight text-text-primary">
            CoCharge
          </span>
          <span className="text-[10px] font-medium tracking-wider text-text-muted">
            EV CHARGING NETWORK
          </span>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 space-y-2 px-3 py-6">
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-text-muted">
          Workspace
        </p>

        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href))

          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 overflow-hidden rounded-xl px-3 py-3 text-[13px] font-medium transition-all duration-200",
                isActive
                  ? "border border-accent/20 bg-accent/[0.10] text-accent shadow-sm shadow-accent/[0.04]"
                  : "border border-transparent text-text-secondary hover:border-white/[0.05] hover:bg-white/[0.04] hover:text-text-primary"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active-indicator"
                  className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-accent"
                  transition={{
                    type: "spring",
                    stiffness: 350,
                    damping: 30,
                  }}
                />
              )}

              <Icon
                className={cn(
                  "size-[19px] shrink-0 transition-colors duration-200",
                  isActive
                    ? "text-accent"
                    : "text-text-muted group-hover:text-text-primary"
                )}
              />

              <span className="flex-1">{item.label}</span>

              {isActive && (
                <ChevronRight className="size-4 text-accent/80" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Bottom Navigation */}
      <div className="border-t border-white/[0.07] p-3">
        <p className="mb-3 px-3 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-text-muted">
          Preferences
        </p>

        <Link
          href="/profile"
          className="group flex items-center gap-3 rounded-xl border border-transparent px-3 py-3 text-[13px] font-medium text-text-secondary transition-all duration-200 hover:border-white/[0.05] hover:bg-white/[0.04] hover:text-text-primary"
        >
          <Settings className="size-[19px] shrink-0 text-text-muted transition-colors group-hover:text-text-primary" />
          Settings
        </Link>

        {/* Sign Out */}
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="group mt-2 flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-3 text-[13px] font-medium text-text-secondary transition-all duration-200 hover:border-red-500/20 hover:bg-red-500/[0.08] hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSigningOut ? (
            <Loader2 className="size-[19px] animate-spin" />
          ) : (
            <LogOut className="size-[19px] text-text-muted transition-colors group-hover:text-red-400" />
          )}

          {isSigningOut ? "Signing out..." : "Sign Out"}
        </button>

        {signOutError && (
          <p className="px-3 pt-2 text-xs text-red-400">
            {signOutError}
          </p>
        )}

        <div className="px-3 pb-2 pt-5">
          <p className="text-[10px] text-text-muted">
            CoCharge · EV Charging
          </p>
        </div>
      </div>
    </aside>
  )
}
