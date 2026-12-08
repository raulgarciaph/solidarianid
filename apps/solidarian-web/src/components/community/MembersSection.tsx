'use client';

import { useQuery, useMutation } from '@apollo/client';
import { useSelector } from 'react-redux';
import { Shield, Loader2, UserMinus } from 'lucide-react';
import type { RootState } from '@/store/store';
import { UserAvatar } from '@/components/community/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { GET_COMMUNITY_MEMBERS, REMOVE_MEMBER } from '@/graphql/communities';

interface Member {
  id: string;
  username: string;
  isAdmin: boolean;
}

interface MembersData {
  communityMembers: Member[];
}

export function MembersSection({
  communityId,
}: Readonly<{ communityId: string }>) {
  const { userId } = useSelector((state: RootState) => state.auth);

  const { data, loading, error } = useQuery<MembersData>(
    GET_COMMUNITY_MEMBERS,
    {
      variables: { communityId },
      fetchPolicy: 'cache-and-network',
    },
  );

  const [removeMember, { loading: removing }] = useMutation(REMOVE_MEMBER, {
    refetchQueries: [
      { query: GET_COMMUNITY_MEMBERS, variables: { communityId } },
    ],
  });

  const members = data?.communityMembers ?? [];
  const currentUserIsAdmin = members.some((m) => m.isAdmin && m.id === userId);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/40">
        <CardContent className="py-4 text-sm text-destructive text-center">
          Error al cargar miembros: {error.message}
        </CardContent>
      </Card>
    );
  }

  if (members.length === 0) {
    return (
      <Card className="border-dashed border-2">
        <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-muted-foreground">
          <p className="text-sm">No hay miembros en esta comunidad</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {currentUserIsAdmin && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <Shield className="w-3.5 h-3.5 text-sky-600" />
          Eres administrador de esta comunidad.
        </p>
      )}

      {members.map((member) => (
        <Card key={member.id}>
          <CardContent className="py-3">
            <div className="flex items-center gap-3">
              <UserAvatar
                userId={member.id}
                fallbackLetter={member.username[0]}
                className="w-9 h-9 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium">
                    @{member.username}
                  </span>
                  {member.isAdmin && (
                    <Badge className="bg-sky-100 text-sky-800 hover:bg-sky-100 text-xs px-1.5 py-0">
                      <Shield className="w-3 h-3 mr-1" />
                      Admin
                    </Badge>
                  )}
                </div>
              </div>
              {currentUserIsAdmin &&
                !member.isAdmin &&
                member.id !== userId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-8 h-8 text-muted-foreground hover:text-destructive shrink-0"
                    disabled={removing}
                    onClick={() =>
                      removeMember({
                        variables: { communityId, memberId: member.id },
                      })
                    }
                    title="Eliminar miembro"
                  >
                    <UserMinus className="w-4 h-4" />
                  </Button>
                )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
