'use client';

import { useQuery } from '@apollo/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { GET_USER_ICON } from '@/graphql/users';

interface UserAvatarProps {
  userId: string;
  fallbackLetter: string;
  className?: string;
  fallbackClassName?: string;
}

export function UserAvatar({
  userId,
  fallbackLetter,
  className = 'w-9 h-9',
  fallbackClassName = 'bg-sky-100 text-sky-800 text-sm font-semibold',
}: Readonly<UserAvatarProps>) {
  const { data } = useQuery<{ getUserById: { userIconUrl?: string } }>(
    GET_USER_ICON,
    { variables: { id: userId }, fetchPolicy: 'cache-first' },
  );

  return (
    <Avatar className={className}>
      <AvatarImage src={data?.getUserById?.userIconUrl ?? ''} />
      <AvatarFallback className={fallbackClassName}>
        {fallbackLetter.toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}
