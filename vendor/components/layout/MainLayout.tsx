'use client';

import { useState } from 'react';
import { useVendorFormBusy } from '@/context/VendorFormBusyContext';
import { cn } from '@/lib/cn';
import { VendorLayoutContext } from '@/components/layout/VendorLayoutContext';
import Sidebar from './Sidebar';
import Header from './Header';
import Footer from './Footer';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const formBusy = useVendorFormBusy();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarOffset = collapsed
    ? 'pl-0 md:pl-[var(--sidebar-width-compact)]'
    : 'pl-0 md:pl-[var(--sidebar-width)]';

  return (
    <VendorLayoutContext.Provider
      value={{ collapsed, setCollapsed, mobileOpen, setMobileOpen }}
    >
      <fieldset
        disabled={formBusy}
        aria-busy={formBusy}
        className={cn(
          'm-0 flex h-dvh min-h-0 w-full min-w-0 max-w-full overflow-x-hidden border-0 bg-background p-0',
          formBusy && 'pointer-events-none select-none'
        )}
      >
        <legend className="sr-only">Vendor portal</legend>
        {mobileOpen ? (
          <div
            className="fixed inset-0 z-30 bg-black/40 md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
        ) : null}

        <Sidebar />

        <div className={cn('flex h-dvh min-h-0 min-w-0 flex-1 flex-col overflow-hidden transition-all duration-300', sidebarOffset)}>
          <Header />
          <main
            id="vendor-main-scroll"
            className="scroll-pane min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-background"
          >
            <div className="flex min-h-0 w-full min-w-0 max-w-full flex-1 flex-col px-4 pb-6 pt-3 sm:px-5 sm:pt-4">
              {children}
            </div>
          </main>
          <Footer />
        </div>
      </fieldset>
    </VendorLayoutContext.Provider>
  );
}
