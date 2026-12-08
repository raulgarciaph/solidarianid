'use client';

import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useRouter, useSearchParams } from 'next/navigation';
import { setCredentials } from '@/store/slices/authSlice';

export default function GoogleCallbackPage() {
  const dispatch = useDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const token = searchParams.get('token');
    const userId = searchParams.get('userId');
    const username = searchParams.get('username');
    const userIconUrl = searchParams.get('userIconUrl');

    if (token && userId && username) {
      dispatch(
        setCredentials({
          token,
          userId,
          username,
          userIconUrl: userIconUrl || null,
        }),
      );
      router.replace('/');
    } else {
      router.replace('/login?error=google');
    }
  }, [dispatch, router, searchParams]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p className="text-muted-foreground text-sm">
        Iniciando sesión con Google…
      </p>
    </div>
  );
}
