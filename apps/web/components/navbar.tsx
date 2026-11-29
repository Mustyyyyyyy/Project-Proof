"use client";

import Link from "next/link";
import { Menu, Search, Bell, MessageCircle, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ThemeToggle } from "./theme-toggle";

const API_URL = process.env.NEXT_PUBLIC_API_URL
  || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "");

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/api/v1/auth/me`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.ok) {
          const result = await response.json();
          setAuthenticated(true);
          setIsAdmin(result.data?.user?.role === "ADMIN");
        } else if (response.status !== 401) {
          console.error("Could not check the current session:", response.status);
        }
        setSessionChecked(true);
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          console.error("Could not check the current session:", error);
          setSessionChecked(true);
        }
      });
    return () => controller.abort();
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-neutral-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-5 px-5 lg:px-8">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
          <span className="grid size-8 place-items-center rounded-md bg-blue-700 text-sm text-white">PP</span>
          <span className="hidden sm:inline">ProjectProof</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium lg:flex">
          <Link href="/discover">Discover</Link><Link href="/professionals">Professionals</Link><Link href="/opportunities">Opportunities</Link>
        </nav>
        <Link href="/search" className="ml-auto hidden h-10 w-full max-w-xs items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-3 text-sm text-neutral-500 md:flex">
          <Search size={17}/> Search projects, people, skills...
        </Link>
        <div className="hidden items-center gap-2 sm:flex">
          <ThemeToggle />
          {sessionChecked && authenticated ? (
            <>
              <Link href="/dashboard/notifications" className="rounded-md p-2 text-neutral-600 hover:bg-neutral-100" aria-label="Notifications" title="Notifications"><Bell size={19}/></Link>
              <Link href="/dashboard/messages" className="rounded-md p-2 text-neutral-600 hover:bg-neutral-100" aria-label="Messages" title="Messages"><MessageCircle size={19}/></Link>
              {isAdmin && <Link href="/admin" className="px-2 py-2 text-sm font-semibold text-neutral-600 hover:text-neutral-950">Admin</Link>}
              <Link href="/dashboard" className="rounded-md bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">Dashboard</Link>
            </>
          ) : sessionChecked ? (
            <>
              <Link href="/login" className="px-3 py-2 text-sm font-semibold">Sign in</Link>
              <Link href="/register" className="rounded-md bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">Create account</Link>
            </>
          ) : <span aria-hidden="true" className="h-10 w-36" />}
        </div>
        <div className="ml-auto flex items-center gap-2 sm:hidden">
          <ThemeToggle />
          <button className="p-2" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X/> : <Menu/>}</button>
        </div>
      </div>
      {open && <div className="border-t border-neutral-200 bg-white px-5 py-4 sm:hidden"><nav className="flex flex-col gap-4 text-sm font-semibold"><Link href="/discover" onClick={() => setOpen(false)}>Discover</Link><Link href="/professionals" onClick={() => setOpen(false)}>Professionals</Link><Link href="/opportunities" onClick={() => setOpen(false)}>Opportunities</Link>{sessionChecked && authenticated ? <><Link href="/dashboard" onClick={() => setOpen(false)}>Dashboard</Link><Link href="/dashboard/messages" onClick={() => setOpen(false)}>Messages</Link><Link href="/dashboard/notifications" onClick={() => setOpen(false)}>Notifications</Link>{isAdmin && <Link href="/admin" onClick={() => setOpen(false)}>Administration</Link>}</> : sessionChecked ? <><Link href="/login" onClick={() => setOpen(false)}>Sign in</Link><Link href="/register" onClick={() => setOpen(false)}>Create account</Link></> : null}</nav></div>}
    </header>
  );
}
