'use client';

import { useQuery, gql } from '@apollo/client';
import { useSelector, useDispatch } from 'react-redux';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageCircle, Users, Loader2 } from 'lucide-react';
import type { RootState } from '@/store/store';
import { setUserIconUrl } from '@/store/slices/authSlice';
import { GET_USER_COMMENTS } from '@/graphql/community';
import { GET_MY_COMMUNITIES } from '@/graphql/communities';
import Link from 'next/link';

const GET_ME = gql`
  query Me {
    me {
      id
      username
      email
      birthdate
      name {
        name
        surname
        surname2
      }
      userIconUrl
    }
  }
`;

interface Comment {
  id: string;
  content: string;
  username: string;
  userID: string;
  timestamp: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated, userId } = useSelector(
    (state: RootState) => state.auth,
  );

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const { data: meData, loading: meLoading } = useQuery(GET_ME, {
    skip: !isAuthenticated,
    fetchPolicy: 'cache-and-network',
    onCompleted(data) {
      dispatch(setUserIconUrl(data.me?.userIconUrl ?? null));
    },
  });

  const { data: commentsData, loading: commentsLoading } = useQuery<{
    userComments: Comment[];
  }>(GET_USER_COMMENTS, {
    variables: { userId: userId ?? '', limit: 50, offset: 0 },
    skip: !userId,
    fetchPolicy: 'cache-and-network',
  });

  const { data: myCommunitiesData, loading: communitiesLoading } = useQuery<{
    myCommunities: { id: string; name: string; description: string }[];
  }>(GET_MY_COMMUNITIES, {
    skip: !isAuthenticated,
    fetchPolicy: 'cache-and-network',
  });

  const user = meData?.me;
  const comments = commentsData?.userComments ?? [];
  const myCommunities = myCommunitiesData?.myCommunities ?? [];

  if (!isAuthenticated) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Cabecera de perfil */}
      <Card>
        <CardContent className="pt-6 pb-4">
          <div className="flex items-start gap-4 flex-wrap">
            <Avatar className="w-20 h-20 border-4 border-sky-100">
              <AvatarImage src={user?.userIconUrl ?? ''} />
              <AvatarFallback className="text-2xl font-bold bg-sky-100 text-sky-800">
                {(
                  user?.name?.name?.[0] ??
                  user?.username?.[0] ??
                  'U'
                ).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 space-y-1">
              {meLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-6 w-40" />
                  <Skeleton className="h-4 w-28" />
                </div>
              ) : (
                <>
                  <h1 className="text-xl font-bold">
                    {user
                      ? [user.name?.name, user.name?.surname]
                          .filter(Boolean)
                          .join(' ') || user.username
                      : '—'}
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    @{user?.username ?? '—'}
                  </p>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="comments">
        <TabsList className="grid grid-cols-2 w-full max-w-sm">
          <TabsTrigger value="comments">
            <MessageCircle className="w-4 h-4 mr-1" /> Mis comentarios
          </TabsTrigger>
          <TabsTrigger value="communities">
            <Users className="w-4 h-4 mr-1" /> Mis comunidades
          </TabsTrigger>
        </TabsList>

        <TabsContent value="comments" className="mt-4 space-y-3">
          {commentsLoading && (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          )}

          {!commentsLoading && comments.length === 0 && (
            <Card className="border-dashed border-2">
              <CardContent className="flex flex-col items-center justify-center h-40 text-muted-foreground space-y-2">
                <MessageCircle className="w-8 h-8 text-muted-foreground/40" />
                <p className="text-sm">
                  Aún no has publicado ningún comentario
                </p>
              </CardContent>
            </Card>
          )}

          {comments.map((c) => (
            <Card key={c.id}>
              <CardContent className="py-3 space-y-1">
                <p className="text-sm leading-relaxed">{c.content}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(c.timestamp).toLocaleDateString('es-ES', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="communities" className="mt-4 space-y-3">
          {communitiesLoading && (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          )}
          {!communitiesLoading && myCommunities.length === 0 && (
            <Card className="border-dashed border-2">
              <CardContent className="flex flex-col items-center justify-center h-40 text-muted-foreground space-y-2">
                <Users className="w-8 h-8 text-muted-foreground/40" />
                <p className="text-sm">Aún no perteneces a ninguna comunidad</p>
              </CardContent>
            </Card>
          )}
          {myCommunities.map((c) => (
            <Link key={c.id} href={`/communities/${c.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer mb-3">
                <CardContent className="py-3 space-y-1">
                  <p className="font-medium text-sm">{c.name}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {c.description}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
