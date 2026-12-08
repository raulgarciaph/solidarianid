'use client';

import { useRef } from 'react';
import { useSelector } from 'react-redux';
import { useQuery, useMutation, useSubscription } from '@apollo/client';
import Link from 'next/link';
import { MessageCircle, Loader2 } from 'lucide-react';
import type { RootState } from '@/store/store';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { UserAvatar } from '@/components/community/UserAvatar';
import {
  GET_COMMUNITY_COMMENTS,
  SEND_COMMENT,
  COMMUNITY_COMMENT_ADDED,
} from '@/graphql/community';

interface CommentType {
  id: string;
  content: string;
  username: string;
  userID: string;
  timestamp: string;
}

export function CommentsSection({ communityId }: { communityId: string }) {
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const { data, loading, error } = useQuery<{
    communityComments: CommentType[];
  }>(GET_COMMUNITY_COMMENTS, {
    variables: { communityId, limit: 50, offset: 0 },
    fetchPolicy: 'cache-and-network',
  });

  const [sendComment, { loading: sending }] = useMutation<
    { sendComment: CommentType },
    { communityId: string; content: string }
  >(SEND_COMMENT, {
    refetchQueries: [
      {
        query: GET_COMMUNITY_COMMENTS,
        variables: { communityId, limit: 50, offset: 0 },
      },
    ],
  });

  useSubscription<{ communityCommentAdded: CommentType }>(
    COMMUNITY_COMMENT_ADDED,
    {
      variables: { communityId },
      onData({ client, data: subData }) {
        const newComment = subData.data?.communityCommentAdded;
        if (!newComment) return;
        const existing = client.cache.readQuery<{
          communityComments: CommentType[];
        }>({
          query: GET_COMMUNITY_COMMENTS,
          variables: { communityId, limit: 50, offset: 0 },
        });
        const already = existing?.communityComments.some(
          (c) => c.id === newComment.id,
        );
        if (already) return;
        client.cache.writeQuery({
          query: GET_COMMUNITY_COMMENTS,
          variables: { communityId, limit: 50, offset: 0 },
          data: {
            communityComments: [
              newComment,
              ...(existing?.communityComments ?? []),
            ],
          },
        });
      },
    },
  );

  const handleSubmit = async () => {
    const content = textRef.current?.value.trim();
    if (!content) return;
    await sendComment({ variables: { communityId, content } });
    if (textRef.current) textRef.current.value = '';
  };

  const comments = data?.communityComments ?? [];

  return (
    <div className="space-y-4">
      {isAuthenticated ? (
        <div className="space-y-2">
          <Textarea
            ref={textRef}
            placeholder="Escribe un comentario..."
            rows={3}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.ctrlKey) handleSubmit();
            }}
          />
          <Button
            className="bg-sky-600 hover:bg-sky-700"
            onClick={handleSubmit}
            disabled={sending}
          >
            {sending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Publicar
          </Button>
        </div>
      ) : (
        <Card className="border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-6">
            <p className="text-sm text-muted-foreground">
              Inicia sesión para comentar
            </p>
            <Link href="/login">
              <Button size="sm" className="bg-sky-600 hover:bg-sky-700">
                Iniciar sesión
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {loading && (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {error && comments.length > 0 && (
        <Card className="border-destructive/40">
          <CardContent className="py-4 text-sm text-destructive text-center">
            Error al cargar comentarios: {error.message}
          </CardContent>
        </Card>
      )}

      {!loading && comments.length === 0 && (
        <Card className="border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-muted-foreground">
            <MessageCircle className="w-8 h-8 text-muted-foreground/40" />
            <p className="text-sm">Sé el primero en comentar</p>
          </CardContent>
        </Card>
      )}

      {comments.length > 0 && (
        <div className="space-y-3">
          {comments.map((comment) => (
            <Card key={comment.id}>
              <CardContent className="py-3">
                <div className="flex gap-3">
                  <UserAvatar
                    userId={comment.userID}
                    fallbackLetter={comment.username[0]}
                    className="w-8 h-8 shrink-0"
                    fallbackClassName="bg-sky-100 text-sky-800 text-xs font-semibold"
                  />
                  <div className="flex-1 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">
                        @{comment.username}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(comment.timestamp).toLocaleDateString(
                          'es-ES',
                        )}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed">{comment.content}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
