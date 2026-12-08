'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/navigation';
import { useMutation } from '@apollo/client';
import Image from 'next/image';
import Link from 'next/link';
import { setCredentials } from '@/store/slices/authSlice';
import type { RootState } from '@/store/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { CREATE_USER } from '@/graphql/auth';

const schema = z
  .object({
    name: z.string().min(1, 'El nombre es obligatorio'),
    surname: z.string().min(1, 'El primer apellido es obligatorio'),
    surname2: z.string().optional(),
    email: z.email('Introduce un email válido'),
    username: z
      .string()
      .min(8, 'Mínimo 8 caracteres')
      .max(40, 'Máximo 40 caracteres')
      .regex(
        /^[a-zA-Z0-9._]+$/,
        'Solo letras, números, puntos y guiones bajos',
      ),
    birthdate: z.string().min(1, 'La fecha de nacimiento es obligatoria'),
    password: z.string().min(6, 'Mínimo 6 caracteres'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const dispatch = useDispatch();
  const router = useRouter();
  const isAuthenticated = useSelector(
    (state: RootState) => state.auth.isAuthenticated,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (isAuthenticated) router.replace('/');
  }, [isAuthenticated, router]);

  const [createUser] = useMutation(CREATE_USER, {
    onCompleted(data) {
      const { accessToken, user } = data.createUser;
      dispatch(
        setCredentials({
          userId: user.id,
          username: user.username,
          token: accessToken,
          userIconUrl: user.userIconUrl ?? null,
        }),
      );
      router.push('/');
    },
    onError(err) {
      const msg = err.message.toLowerCase();
      if (
        msg.includes('already') ||
        msg.includes('existe') ||
        msg.includes('conflict')
      ) {
        setErrorMsg('Ya existe una cuenta con ese email o nombre de usuario');
      } else if (
        msg.includes('username') ||
        msg.includes('minlength') ||
        msg.includes('must be longer')
      ) {
        setErrorMsg(
          'El nombre de usuario debe tener entre 8 y 40 caracteres (letras, números, puntos y guiones bajos)',
        );
      } else if (msg.includes('validation') || msg.includes('bad request')) {
        setErrorMsg('Comprueba los datos introducidos e inténtalo de nuevo');
      } else {
        setErrorMsg('Error al crear la cuenta. Inténtalo de nuevo.');
      }
    },
  });

  const onSubmit = (data: FormValues) => {
    setErrorMsg(null);
    createUser({
      variables: {
        name: data.name,
        surname: data.surname,
        surname2: data.surname2 || undefined,
        email: data.email,
        username: data.username,
        password: data.password,
        birthdate: data.birthdate,
      },
    });
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-8rem)] px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2 pb-2">
          <div className="flex justify-center mb-3">
            <Image
              src="/images/logo-solidarian.jpg"
              alt="SolidarianID"
              width={56}
              height={56}
              className="rounded-full object-cover"
            />
          </div>
          <CardTitle className="text-2xl font-bold">Crear cuenta</CardTitle>
          <CardDescription>Únete a SolidarianID</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-2">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="name">Nombre</Label>
                <Input id="name" placeholder="Juan" {...register('name')} />
                {errors.name && (
                  <p className="text-xs text-destructive">
                    {errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="surname">Primer apellido</Label>
                <Input
                  id="surname"
                  placeholder="García"
                  {...register('surname')}
                />
                {errors.surname && (
                  <p className="text-xs text-destructive">
                    {errors.surname.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="surname2">
                Segundo apellido{' '}
                <span className="text-muted-foreground font-normal">
                  (opcional)
                </span>
              </Label>
              <Input
                id="surname2"
                placeholder="López"
                {...register('surname2')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input
                id="email"
                type="email"
                placeholder="tu@email.com"
                autoComplete="email"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="username">Nombre de usuario</Label>
              <Input
                id="username"
                placeholder="juan.garcia_01"
                autoComplete="username"
                {...register('username')}
              />
              {errors.username && (
                <p className="text-xs text-destructive">
                  {errors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="birthdate">Fecha de nacimiento</Label>
              <Input id="birthdate" type="date" {...register('birthdate')} />
              {errors.birthdate && (
                <p className="text-xs text-destructive">
                  {errors.birthdate.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                autoComplete="new-password"
                {...register('password')}
              />
              {errors.password && (
                <p className="text-xs text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Confirmar contraseña</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                autoComplete="new-password"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="text-xs text-destructive">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            {errorMsg && (
              <p className="text-sm text-destructive text-center rounded-md bg-destructive/10 py-2 px-3">
                {errorMsg}
              </p>
            )}

            <Button
              type="submit"
              className="w-full bg-sky-600 hover:bg-sky-700 mt-1"
              disabled={isSubmitting}
            >
              Crear cuenta
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            ¿Ya tienes cuenta?{' '}
            <Link
              href="/login"
              className="text-sky-600 hover:underline font-medium"
            >
              Iniciar sesión
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
