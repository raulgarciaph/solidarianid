"use client";

import { useQuery } from "@apollo/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ODS, ODS_LABELS } from "@/types/community";
import { GET_COMMUNITY_STATS } from "@/graphql/communities";

const FEATURED_ODS: { ods: ODS; color: string }[] = [
  { ods: ODS.ODS3,  color: "bg-green-100 text-green-800 hover:bg-green-200" },
  { ods: ODS.ODS4,  color: "bg-red-100 text-red-800 hover:bg-red-200" },
  { ods: ODS.ODS10, color: "bg-pink-100 text-pink-800 hover:bg-pink-200" },
  { ods: ODS.ODS11, color: "bg-amber-100 text-amber-800 hover:bg-amber-200" },
  { ods: ODS.ODS13, color: "bg-emerald-100 text-emerald-800 hover:bg-emerald-200" },
];

export function CommunitiesSidebar() {
  const { data, loading } = useQuery<{
    communityStats: { communities: number; causes: number; members: number };
  }>(GET_COMMUNITY_STATS, { fetchPolicy: "cache-and-network" });

  const stats = data?.communityStats;

  return (
    <>
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <h3 className="text-sm font-semibold">ODS destacados</h3>
          <p className="text-xs text-muted-foreground">Objetivos más activos</p>
        </CardHeader>
        <CardContent className="px-4 pb-4 flex flex-wrap gap-2">
          {FEATURED_ODS.map(({ ods, color }) => (
            <Badge key={ods} className={`text-xs cursor-pointer ${color}`}>
              {ods} · {ODS_LABELS[ods].split(" ").slice(0, 2).join(" ")}
            </Badge>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <h3 className="text-sm font-semibold">Estadísticas</h3>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-2 text-sm">
          {[
            { label: "Comunidades activas", value: stats?.communities },
            { label: "Causas abiertas",     value: stats?.causes },
            { label: "Participantes",        value: stats?.members },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between">
              <span className="text-muted-foreground">{label}</span>
              {loading || value === undefined
                ? <Skeleton className="h-4 w-10" />
                : <span className="font-medium">{value.toLocaleString("es-ES")}</span>
              }
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}
