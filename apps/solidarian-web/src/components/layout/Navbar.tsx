'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Home,
  Users,
  PlusCircle,
  LogOut,
  LogIn,
  Sun,
  Moon,
  User,
} from 'lucide-react';
import type { RootState } from '@/store/store';
import { logout } from '@/store/slices/authSlice';

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(href + '/');
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated, username, userIconUrl } = useSelector(
    (state: RootState) => state.auth,
  );
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const handleLogout = () => {
    dispatch(logout());
    router.push('/');
  };

  const initials = username ? username[0].toUpperCase() : 'U';

  const baseNavItems = [
    { href: '/', label: 'Inicio', icon: Home },
    { href: '/communities', label: 'Comunidades', icon: Users },
  ];

  const authNavItems = isAuthenticated
    ? [
        ...baseNavItems,
        { href: '/communities/new', label: 'Crear', icon: PlusCircle },
      ]
    : baseNavItems;

  return (
    <>
      {/* Desktop */}
      <header className="hidden md:flex fixed top-0 left-0 right-0 z-50 h-16 border-b bg-background/95 backdrop-blur items-center px-6 justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/images/logo-solidarian.jpg"
            alt="SolidarianID"
            width={52}
            height={52}
            className="rounded-full object-cover"
          />
          <span className="font-bold text-sky-700 text-xl">SolidarianID</span>
        </Link>

        <nav className="flex items-center gap-1">
          {authNavItems.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href}>
              <Button
                variant={isActive(pathname, href) ? 'default' : 'ghost'}
                size="sm"
                className={
                  isActive(pathname, href) ? 'bg-sky-600 hover:bg-sky-700' : ''
                }
              >
                <Icon className="w-4 h-4 mr-1" />
                {label}
              </Button>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() =>
              setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
            }
            aria-label="Cambiar tema"
          >
            {mounted && resolvedTheme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </Button>

          {isAuthenticated ? (
            <>
              <Link href="/profile" title={`Perfil de @${username}`}>
                <Avatar
                  className={`w-9 h-9 cursor-pointer ring-2 transition-all ${isActive(pathname, '/profile') ? 'ring-sky-500' : 'ring-transparent'}`}
                >
                  <AvatarImage src={userIconUrl ?? ''} />
                  <AvatarFallback className="bg-sky-100 text-sky-800 font-semibold text-sm">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-muted-foreground"
              >
                <LogOut className="w-4 h-4 mr-1" />
                Salir
              </Button>
            </>
          ) : (
            <Link href="/login">
              <Button size="sm" className="bg-sky-600 hover:bg-sky-700">
                <LogIn className="w-4 h-4 mr-1" />
                Iniciar sesión
              </Button>
            </Link>
          )}
        </div>
      </header>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 h-16 border-t bg-background flex items-center justify-around px-2">
        {/* Inicio */}
        <Link href="/" className="flex flex-col items-center gap-1">
          <Home
            className={`w-5 h-5 ${isActive(pathname, '/') ? 'text-sky-600' : 'text-muted-foreground'}`}
          />
          <span
            className={`text-xs ${isActive(pathname, '/') ? 'text-sky-600 font-medium' : 'text-muted-foreground'}`}
          >
            Inicio
          </span>
        </Link>

        {/* Comunidades */}
        <Link href="/communities" className="flex flex-col items-center gap-1">
          <Users
            className={`w-5 h-5 ${isActive(pathname, '/communities') ? 'text-sky-600' : 'text-muted-foreground'}`}
          />
          <span
            className={`text-xs ${isActive(pathname, '/communities') ? 'text-sky-600 font-medium' : 'text-muted-foreground'}`}
          >
            Comunidades
          </span>
        </Link>

        {/* Crear — solo autenticados */}
        {isAuthenticated && (
          <Link
            href="/communities/new"
            className="flex flex-col items-center gap-1"
          >
            <PlusCircle
              className={`w-5 h-5 ${isActive(pathname, '/communities/new') ? 'text-sky-600' : 'text-muted-foreground'}`}
            />
            <span
              className={`text-xs ${isActive(pathname, '/communities/new') ? 'text-sky-600 font-medium' : 'text-muted-foreground'}`}
            >
              Crear
            </span>
          </Link>
        )}

        {/* Tema */}
        <button
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          className="flex flex-col items-center gap-1"
          aria-label="Cambiar tema"
        >
          {mounted && resolvedTheme === 'dark' ? (
            <Sun className="w-5 h-5 text-muted-foreground" />
          ) : (
            <Moon className="w-5 h-5 text-muted-foreground" />
          )}
          <span className="text-xs text-muted-foreground">Tema</span>
        </button>

        {/* Perfil / Login */}
        {isAuthenticated ? (
          <Link href="/profile" className="flex flex-col items-center gap-1">
            <Avatar
              className={`w-7 h-7 ${isActive(pathname, '/profile') ? 'ring-2 ring-sky-500' : ''}`}
            >
              <AvatarImage src={userIconUrl ?? ''} />
              <AvatarFallback className="bg-sky-100 text-sky-800 font-semibold text-xs">
                {initials}
              </AvatarFallback>
            </Avatar>
            <span
              className={`text-xs ${isActive(pathname, '/profile') ? 'text-sky-600 font-medium' : 'text-muted-foreground'}`}
            >
              Perfil
            </span>
          </Link>
        ) : (
          <Link href="/login" className="flex flex-col items-center gap-1">
            <User className="w-5 h-5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Entrar</span>
          </Link>
        )}
      </nav>
    </>
  );
}
