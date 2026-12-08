"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@apollo/client";
import dynamic from "next/dynamic";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Calendar, Users, Heart, ArrowLeft, MessageCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useSelector } from "react-redux";
import type { RootState } from "@/store/store";
import { GET_COMMUNITY, JOIN_COMMUNITY, LEAVE_COMMUNITY, GET_COMMUNITIES, GET_COMMUNITY_MEMBERS } from "@/graphql/communities";

const CommentsSection = dynamic(
  () => import("@/components/community/CommentsSection").then((m) => m.CommentsSection),
  { loading: () => <SectionSkeleton rows={3} />, ssr: false }
);

const MembersSection = dynamic(
  () => import("@/components/community/MembersSection").then((m) => m.MembersSection),
  { loading: () => <SectionSkeleton rows={4} />, ssr: false }
);

const CausesSection = dynamic(
  () => import("@/components/community/CausesSection").then((m) => m.CausesSection),
  { loading: () => <SectionSkeleton rows={2} />, ssr: false }
);

interface CommunityData {
  community: {
    id: string;
    name: string;
    description: string;
    ubi: string;
    creationYear?: number;
    bannerUrl?: string;
    active: boolean;
    memberCount: number;
  };
}

export default function CommunityDetailPage({ communityId }: Readonly<{ communityId: string }>) {
  const { isAuthenticated, userId } = useSelector((state: RootState) => state.auth);
  const [memberError, setMemberError] = useState<string | null>(null);

  const { data, loading, error } = useQuery<CommunityData>(GET_COMMUNITY, {
    variables: { id: communityId },
    fetchPolicy: "cache-and-network",
  });

  const { data: membersData, loading: membersLoading } = useQuery<{
    communityMembers: { id: string; username: string; isAdmin: boolean }[];
  }>(GET_COMMUNITY_MEMBERS, {
    variables: { communityId },
    fetchPolicy: "cache-and-network",
  });

  const members = membersData?.communityMembers ?? [];
  const isMember = members.some((m) => m.id === userId);
  const isAdmin = members.some((m) => m.isAdmin && m.id === userId);

  const refetchAfterMemberChange = [
    { query: GET_COMMUNITY, variables: { id: communityId } },
    { query: GET_COMMUNITIES, variables: { page: 1, limit: 50 } },
    { query: GET_COMMUNITY_MEMBERS, variables: { communityId } },
  ];

  const [joinCommunity, { loading: joining }] = useMutation(JOIN_COMMUNITY, {
    variables: { communityId },
    refetchQueries: refetchAfterMemberChange,
    onCompleted: () => setMemberError(null),
    onError: (err) =>
      setMemberError(
        err.message.toLowerCase().includes("already")
          ? "Ya eres miembro de esta comunidad"
          : "No se pudo unir a la comunidad"
      ),
  });

  const [leaveCommunity, { loading: leaving }] = useMutation(LEAVE_COMMUNITY, {
    variables: { communityId },
    refetchQueries: refetchAfterMemberChange,
    onCompleted: () => setMemberError(null),
    onError: () => setMemberError("No se pudo salir de la comunidad"),
  });

  const community = data?.community;
  const busy = joining || leaving;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <Link href="/communities">
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <ArrowLeft className="w-4 h-4 mr-1" /> Comunidades
        </Button>
      </Link>

      {loading && !community && (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {error && (
        <Card className="border-destructive/40 p-6 text-center text-sm text-destructive">
          Error al cargar la comunidad: {error.message}
        </Card>
      )}

      {community && (
        <>
          <div className="rounded-xl overflow-hidden border shadow-sm">
            <div
              className="h-48 bg-gradient-to-br from-sky-400 to-sky-700 relative"
              style={community.bannerUrl ? { backgroundImage: `url(${community.bannerUrl})`, backgroundSize: "cover" } : {}}
            >
              <div className="absolute inset-0 bg-black/20" />
              <Badge className={`absolute top-4 right-4 ${community.active ? "bg-green-500" : "bg-gray-400"}`}>
                {community.active ? "Activa" : "Inactiva"}
              </Badge>
            </div>
            <div className="p-6 space-y-3">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div>
                  <h1 className="text-2xl font-bold">{community.name}</h1>
                  <p className="text-muted-foreground text-sm mt-1">{community.description}</p>
                </div>

                {isAuthenticated && !membersLoading && !isAdmin && (
                  <div className="flex gap-2">
                    {isMember ? (
                      <Button
                        variant="outline"
                        onClick={() => leaveCommunity()}
                        disabled={busy}
                      >
                        {leaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                        Salir de la comunidad
                      </Button>
                    ) : (
                      <Button
                        className="bg-sky-600 hover:bg-sky-700"
                        onClick={() => joinCommunity()}
                        disabled={busy}
                      >
                        {joining ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Users className="w-4 h-4 mr-2" />}
                        Unirme
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {memberError && (
                <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">{memberError}</p>
              )}

              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{community.ubi}</span>
                {!!community.creationYear && (
                  <span className="flex items-center gap-1"><Calendar className="w-4 h-4" />{community.creationYear}</span>
                )}
                <span className="flex items-center gap-1"><Users className="w-4 h-4" />{community.memberCount} miembros</span>
              </div>
            </div>
          </div>

          <Tabs defaultValue="causes">
            <TabsList className="grid grid-cols-3 w-full max-w-lg">
              <TabsTrigger value="causes"><Heart className="w-4 h-4 mr-1" />Causas</TabsTrigger>
              <TabsTrigger value="members"><Users className="w-4 h-4 mr-1" />Miembros</TabsTrigger>
              <TabsTrigger value="comments"><MessageCircle className="w-4 h-4 mr-1" />Comentarios</TabsTrigger>
            </TabsList>
            <TabsContent value="causes" className="mt-4">
              <CausesSection communityId={communityId} isAdmin={isAdmin} />
            </TabsContent>
            <TabsContent value="members" className="mt-4">
              <MembersSection communityId={communityId} />
            </TabsContent>
            <TabsContent value="comments" className="mt-4">
              <CommentsSection communityId={communityId} />
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}

function SectionSkeleton({ rows = 3 }: Readonly<{ rows?: number }>) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <Card key={`skeleton-${i}`} className="h-20 animate-pulse bg-muted" />
      ))}
    </div>
  );
}
