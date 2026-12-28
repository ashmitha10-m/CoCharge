
"use client"

import { useTheme } from "next-themes"
import { Moon, Sun, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/Button"
import * as Avatar from "@radix-ui/react-avatar"

interface TopBarProps {
  user?: {
    full_name?: string | null
    avatar_url?: string | null
    email?: string | null
  } | null
}

export function TopBar({ user }: TopBarProps) {
  const { theme, setTheme } = useTheme()

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-white/[0.07] bg-[#101114]/95 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-[#101114]/85 lg:px-6">

      {/* Page Heading */}
      <div className="flex items-center gap-3">
        <div>
          <h1 className="text-[15px] font-semibold tracking-tight text-text-primary">
            EV Charging
          </h1>
          <p className="hidden text-[11px] text-text-muted sm:block">
            Find and manage charging stations
          </p>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() =>
            setTheme(theme === "dark" ? "light" : "dark")
          }
          aria-label="Toggle color theme"
          className="relative size-9 rounded-xl border border-white/[0.07] text-text-secondary transition-all hover:border-accent/30 hover:bg-accent/10 hover:text-accent"
        >
          <Sun className="size-[18px] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />

          <Moon className="absolute size-[18px] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>

        {/* Divider */}
        <div className="hidden h-8 w-px bg-white/[0.08] sm:block" />

        {/* User Profile */}
        {user ? (
          <div className="group flex cursor-default items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-white/[0.04]">

            <div className="hidden text-right sm:block">
              <p className="text-[13px] font-semibold leading-5 text-text-primary">
                {user.full_name ?? "User"}
              </p>

              <p className="max-w-[180px] truncate text-[11px] text-text-muted">
                {user.email}
              </p>
            </div>

            <Avatar.Root className="flex size-9 shrink-0 overflow-hidden rounded-full border border-white/10 bg-surface-2 ring-2 ring-transparent transition-all group-hover:ring-accent/20">
              <Avatar.Image
                src={user.avatar_url ?? undefined}
                alt={user.full_name ?? "User"}
                className="size-full object-cover"
              />

              <Avatar.Fallback className="flex size-full items-center justify-center bg-accent/15 text-sm font-semibold text-accent">
                {(user.full_name ?? "U")
                  .slice(0, 1)
                  .toUpperCase()}
              </Avatar.Fallback>
            </Avatar.Root>

            <ChevronDown className="hidden size-3.5 text-text-muted sm:block" />
          </div>
        ) : (
          <span className="text-sm text-text-secondary">
            Not signed in
          </span>
        )}

      </div>
    </header>
  )
}

