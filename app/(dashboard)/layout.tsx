
import { Sidebar } from "@/components/layout/Sidebar"
import { TopBar } from "@/components/layout/TopBar"
import { MobileNav } from "@/components/layout/MobileNav"
import { createClient } from "@/lib/supabase/server"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error) {
    console.error(
      "Dashboard authentication check failed:",
      error.message
    )
  }

  const topBarUser = user
    ? {
        full_name:
          user.user_metadata?.full_name ??
          user.user_metadata?.name ??
          user.email ??
          "User",
        avatar_url: user.user_metadata?.avatar_url ?? null,
        email: user.email ?? null,
      }
    : null

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">

      {/* Desktop Sidebar */}
      <div className="hidden h-full shrink-0 lg:block">
        <Sidebar />
      </div>

      {/* Main Application Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">

        {/* Top Navigation */}
        <TopBar user={topBarUser} />

        {/* Page Content */}
        <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {children}
        </main>

      </div>

      {/* Mobile Navigation */}
      <MobileNav />

    </div>
  )
}
