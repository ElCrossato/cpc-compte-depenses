import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";

function BrandMark() {
  return (
    <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#ca261a" />
      <path d="M7 11.5h18v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 7 21.5z" fill="#fff" />
      <path d="M7 11.5l9 6.5 9-6.5" fill="none" stroke="#ca261a" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function AppShell({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#travail" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-ring">
        Aller au contenu
      </a>
      <header className="sticky top-0 z-30 border-b-4 border-[#ca261a] bg-[#004990] text-white">
        <div className="mx-auto flex h-14 w-full max-w-[1500px] items-center gap-3 px-4">
          <a href="./" className="flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" aria-label="Retour à l'accueil">
            <BrandMark />
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight">CPC Compte de Dépenses</span>
              <span className="block text-xs text-white/85">Mesure des itinéraires · Postes Canada</span>
            </span>
          </a>
          {action && <div className="ml-auto">{action}</div>}
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <Toaster />
    </div>
  );
}
