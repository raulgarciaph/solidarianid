'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useQuery, useSubscription } from '@apollo/client';
import { usePathname, useRouter } from 'next/navigation';
import { MessageCircle, X } from 'lucide-react';
import type { RootState } from '@/store/store';
import { GET_MY_COMMUNITIES } from '@/graphql/communities';
import { COMMUNITY_COMMENT_ADDED } from '@/graphql/community';

const TOAST_DURATION_MS = 5000;

interface CommentPayload {
  id: string;
  content: string;
  username: string;
  userID: string;
  timestamp: string;
}

interface ToastNotification {
  notifId: string;
  commentId: string;
  communityId: string;
  communityName: string;
  username: string;
  content: string;
}

interface WatcherProps {
  communityId: string;
  communityName: string;
  currentUserId: string | null;
  onNewComment: (payload: Omit<ToastNotification, 'notifId'>) => void;
}

function SingleCommunityWatcher({
  communityId,
  communityName,
  currentUserId,
  onNewComment,
}: WatcherProps) {
  useSubscription<{ communityCommentAdded: CommentPayload }>(
    COMMUNITY_COMMENT_ADDED,
    {
      variables: { communityId },
      onData({ data: subData }) {
        const comment = subData.data?.communityCommentAdded;
        if (!comment) return;
        if (comment.userID === currentUserId) return;
        onNewComment({
          commentId: comment.id,
          communityId,
          communityName,
          username: comment.username,
          content: comment.content,
        });
      },
    },
  );
  return null;
}

export function CommunityNotificationsProvider() {
  const { isAuthenticated, userId } = useSelector(
    (state: RootState) => state.auth,
  );
  const pathname = usePathname();
  const router = useRouter();

  const [notifications, setNotifications] = useState<ToastNotification[]>([]);
  // Track timers and seen comment IDs via refs to avoid side effects in state updaters
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const seenCommentIds = useRef<Set<string>>(new Set());

  const { data } = useQuery<{
    myCommunities: { id: string; name: string }[];
  }>(GET_MY_COMMUNITIES, {
    skip: !isAuthenticated,
    fetchPolicy: 'cache-and-network',
  });

  const myCommunities = data?.myCommunities ?? [];

  // Clear all pending notifications and timers on logout
  useEffect(() => {
    if (!isAuthenticated) {
      timers.current.forEach((t) => clearTimeout(t));
      timers.current.clear();
      seenCommentIds.current.clear();
      setNotifications([]);
    }
  }, [isAuthenticated]);

  // Clear all timers on unmount
  useEffect(() => {
    const timersRef = timers.current;
    return () => {
      timersRef.forEach((t) => clearTimeout(t));
    };
  }, []);

  const dismiss = useCallback((notifId: string, commentId: string) => {
    setNotifications((prev) => prev.filter((n) => n.notifId !== notifId));
    const timer = timers.current.get(notifId);
    if (timer !== undefined) {
      clearTimeout(timer);
      timers.current.delete(notifId);
    }
    seenCommentIds.current.delete(commentId);
  }, []);

  const handleNewComment = useCallback(
    (payload: Omit<ToastNotification, 'notifId'>) => {
      // Suppress if user is already viewing this community
      if (pathname === `/communities/${payload.communityId}`) return;
      // Deduplicate by comment ID (using ref to avoid side effects in state updater)
      if (seenCommentIds.current.has(payload.commentId)) return;

      seenCommentIds.current.add(payload.commentId);
      const notifId = `${payload.commentId}-${Date.now()}`;

      setNotifications((prev) => [...prev, { ...payload, notifId }]);

      // Schedule auto-dismiss outside of state updater
      const timer = setTimeout(() => {
        setNotifications((cur) => cur.filter((n) => n.notifId !== notifId));
        timers.current.delete(notifId);
        seenCommentIds.current.delete(payload.commentId);
      }, TOAST_DURATION_MS);
      timers.current.set(notifId, timer);
    },
    [pathname],
  );

  if (!isAuthenticated) return null;

  return (
    <>
      {myCommunities.map((community) => (
        <SingleCommunityWatcher
          key={community.id}
          communityId={community.id}
          communityName={community.name}
          currentUserId={userId}
          onNewComment={handleNewComment}
        />
      ))}

      {notifications.length > 0 && (
        <div
          role="region"
          aria-label="Notificaciones de comentarios"
          className="fixed bottom-20 md:bottom-4 right-4 z-[100] flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] pointer-events-none"
        >
          {notifications.map((notif) => (
            <div
              key={notif.notifId}
              className="bg-background border rounded-xl shadow-lg p-3 flex gap-3 cursor-pointer pointer-events-auto animate-in slide-in-from-right-4 duration-300 hover:shadow-xl transition-shadow"
              onClick={() => {
                router.push(`/communities/${notif.communityId}`);
                dismiss(notif.notifId, notif.commentId);
              }}
            >
              <div className="text-sky-600 mt-0.5 shrink-0">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-sky-700 truncate leading-tight">
                  {notif.communityName}
                </p>
                <p className="text-sm font-medium truncate">
                  @{notif.username}
                </p>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                  {notif.content}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  dismiss(notif.notifId, notif.commentId);
                }}
                className="text-muted-foreground hover:text-foreground shrink-0 self-start mt-0.5"
                aria-label="Cerrar notificación"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
