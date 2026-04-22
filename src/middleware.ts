import { auth } from '@/lib/auth';
import { NextResponse } from 'next/server';

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;

  const isLoginPage = nextUrl.pathname === '/login';
  const isAuthApi = nextUrl.pathname.startsWith('/api/auth');

  // Allow auth API and login page
  if (isAuthApi || isLoginPage) {
    // If logged in and on login page, redirect to home
    if (isLoggedIn && isLoginPage) {
      return NextResponse.redirect(new URL('/', nextUrl));
    }
    return NextResponse.next();
  }

  // Redirect to login if not authenticated
  if (!isLoggedIn) {
    return NextResponse.redirect(new URL('/login', nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|dots.svg).*)',
  ],
};
