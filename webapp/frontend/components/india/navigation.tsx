'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, Heart, Home, MapPin, Menu, PlusCircle, Search, Users, X } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { suggestedCities } from '@shared/india/locations'
import { cn } from '@/lib/utils'

const links = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/rooms', label: 'Browse', icon: Search },
  { href: '/match', label: 'Match', icon: Heart },
  { href: '/roommates', label: 'Flatmates', icon: Users },
  { href: '/rooms/new', label: 'List Property', icon: PlusCircle },
]
export function IndiaNavigation() {
  const path = usePathname()
  const [menu, setMenu] = useState(false)
  return <nav className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary text-lg font-black text-primary-foreground shadow-lg shadow-primary/25">R</span>
          <span className="hidden sm:block">
            <span className="text-xl font-black tracking-tight text-foreground">RoomSetu</span>
            <span className="-mt-1 block text-[10px] font-medium uppercase tracking-wider text-primary">Find rooms in minutes</span>
          </span>
        </Link>
        <div className="hidden items-center gap-2 lg:flex">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="rounded-full border border-primary/20 bg-primary/10 px-4 font-bold hover:bg-primary/20">
                <MapPin className="text-primary" /> India <ChevronDown className="text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="max-h-96 w-56 overflow-y-auto" align="center">
              <DropdownMenuLabel>Explore cities</DropdownMenuLabel>
              <DropdownMenuItem asChild><Link href="/rooms">All India</Link></DropdownMenuItem>
              <DropdownMenuSeparator />
              {suggestedCities.map(city => <DropdownMenuItem key={city} asChild>
                <Link href={'/rooms?city=' + encodeURIComponent(city)}>{city}</Link>
              </DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="hidden items-center gap-1 lg:flex">
          {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href}
            className={cn('flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-all',
              path === href ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25' : 'text-muted-foreground hover:bg-secondary hover:text-foreground')}>
            <Icon className="h-4 w-4" />{label}
          </Link>)}
          <span className="mx-1 h-6 w-px bg-border" /><ThemeToggle />
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <Button variant="ghost" size="icon" className="rounded-full" aria-label={menu ? 'Close menu' : 'Open menu'}
            aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</Button>
        </div>
      </div>
      {menu && <div className="space-y-2 border-t border-border/50 py-4 lg:hidden">
        {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMenu(false)}
          className={cn('flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold',
            path === href ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary')}>
          <Icon className="h-5 w-5" />{label}
        </Link>)}
      </div>}
    </div>
  </nav>
}
