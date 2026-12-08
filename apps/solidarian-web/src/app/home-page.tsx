"use client";

import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@apollo/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Heart, Zap, ArrowRight, ExternalLink, Play } from "lucide-react";
import { ODS, ODS_LABELS } from "@/types/community";
import { CommunityCard } from "@/components/community/CommunityCard";
import { GET_COMMUNITIES, GET_COMMUNITY_STATS } from "@/graphql/communities";

interface CommunityItem {
  id: string;
  name: string;
  description: string;
  ubi: string;
  creationYear?: number;
  bannerUrl?: string;
  active: boolean;
  memberCount: number;
}

export default function HomePage() {
  const { data: communitiesData } = useQuery<{
    communities: { communities: CommunityItem[]; total: number };
  }>(GET_COMMUNITIES, {
    variables: { page: 1, limit: 3 },
    fetchPolicy: "cache-and-network",
  });

  const { data: statsData } = useQuery<{
    communityStats: { communities: number; causes: number; actions: number; members: number };
  }>(GET_COMMUNITY_STATS, { fetchPolicy: "cache-and-network" });

  const recentCommunities = communitiesData?.communities.communities ?? [];
  const stats = statsData?.communityStats;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-12">

      <section className="text-center space-y-4 py-8">
        <Badge className="bg-sky-100 text-sky-800 hover:bg-sky-100 mb-2">
          Red Social Solidaria
        </Badge>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
          Únete a causas que <span className="bg-gradient-to-r from-pink-500 via-violet-500 to-teal-400 bg-clip-text text-transparent">importan</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-xl mx-auto">
          Conecta con comunidades de personas comprometidas con el cambio social. Participa en acciones y causas reales.
        </p>
        <div className="flex gap-3 justify-center flex-wrap pt-2">
          <Link href="/communities">
            <Button className="bg-sky-600 hover:bg-sky-700">
              Explorar comunidades <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
          <Link href="/communities/new">
            <Button variant="outline">Crear comunidad</Button>
          </Link>
        </div>
      </section>

      <section className="relative w-full overflow-hidden rounded-2xl">
        <Image
          src="/images/community-hero.jpg"
          alt="Comunidad solidaria - personas unidas"
          width={900}
          height={400}
          className="w-full object-cover rounded-2xl"
          priority
        />
      </section>

      <section className="grid grid-cols-3 gap-4 text-center">
        {[
          { icon: Users, label: "Comunidades", value: stats?.communities ?? "—" },
          { icon: Heart, label: "Causas activas", value: stats?.causes ?? "—" },
          { icon: Zap, label: "Acciones", value: stats?.actions ?? "—" },
        ].map(({ icon: Icon, label, value }) => (
          <Card key={label}>
            <CardContent className="pt-6 pb-4 flex flex-col items-center gap-2">
              <Icon className="w-6 h-6 text-sky-600" />
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-sm text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Comunidades recientes</h2>
          <Link href="/communities">
            <Button variant="ghost" size="sm">
              Ver todas <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </div>

        {recentCommunities.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentCommunities.map((c) => (
              <CommunityCard key={c.id} {...c} />
            ))}
          </div>
        ) : (
          <Card className="border-dashed border-2 flex items-center justify-center h-40 text-muted-foreground">
            <div className="text-center space-y-2">
              <Users className="w-8 h-8 mx-auto text-muted-foreground/50" />
              <p className="text-sm">Aún no hay comunidades. ¡Sé el primero en crear una!</p>
            </div>
          </Card>
        )}
      </section>

      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-bold mt-1">Contenido y Recursos de Interés</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Explora recursos externos sobre desarrollo sostenible, objetivos de la ONU y eventos de acción social.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="overflow-hidden flex flex-col">
            <div className="bg-sky-50 flex items-center justify-center h-40">
              <a href="https://www.un.org/es/" target="_blank" rel="noopener noreferrer"
                className="flex flex-col items-center gap-2 text-sky-700 hover:text-sky-900 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                </svg>
                <span className="text-sm font-medium">Visitar sitio web</span>
              </a>
            </div>
            <CardContent className="pt-4 flex flex-col gap-2 flex-1">
              <Badge className="w-fit bg-sky-100 text-sky-800 hover:bg-sky-100">ONU</Badge>
              <h3 className="font-semibold">Naciones Unidas</h3>
              <p className="text-sm text-muted-foreground flex-1">
                Portal oficial de las Naciones Unidas en español. Información sobre los ODS, noticias globales y recursos para la acción social.
              </p>
              <a href="https://www.un.org/es/" target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 font-medium mt-2">
                Explorar ODS <ExternalLink className="w-3 h-3" />
              </a>
            </CardContent>
          </Card>

          <Card className="overflow-hidden flex flex-col">
            <div className="aspect-video">
              <iframe src="https://www.youtube.com/embed/Nhxdwo1Y2Zg" title="Video inspirador"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen loading="lazy" className="w-full h-full border-0" />
            </div>
            <CardContent className="pt-4 flex flex-col gap-2 flex-1">
              <Badge className="w-fit bg-red-100 text-red-800 hover:bg-red-100">Video</Badge>
              <h3 className="font-semibold">Video inspirador</h3>
              <p className="text-sm text-muted-foreground flex-1">
                Destaca la importancia de la solidaridad ciudadana y cómo cada individuo puede contribuir a un mundo mejor.
              </p>
              <a href="https://www.youtube.com/watch?v=Nhxdwo1Y2Zg" target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 font-medium mt-2">
                Ver en YouTube <Play className="w-3 h-3" />
              </a>
            </CardContent>
          </Card>

          <Card className="overflow-hidden flex flex-col">
            <div className="bg-amber-50 flex items-center justify-center h-40">
              <a href="https://www.um.es/web/plataforma-accion-social/difusion/eventos" target="_blank" rel="noopener noreferrer"
                className="flex flex-col items-center gap-2 text-amber-700 hover:text-amber-900 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm-8 4H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z"/>
                </svg>
                <span className="text-sm font-medium">Ver eventos</span>
              </a>
            </div>
            <CardContent className="pt-4 flex flex-col gap-2 flex-1">
              <Badge className="w-fit bg-amber-100 text-amber-800 hover:bg-amber-100">Eventos</Badge>
              <h3 className="font-semibold">Plataforma Acción Social UMU</h3>
              <p className="text-sm text-muted-foreground flex-1">
                Calendario de eventos y actividades de la Plataforma de Acción Social de la Universidad de Murcia.
              </p>
              <a href="https://www.um.es/web/plataforma-accion-social/difusion/eventos" target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 font-medium mt-2">
                Ver Calendario <ExternalLink className="w-3 h-3" />
              </a>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Objetivos de Desarrollo Sostenible</h2>
        <p className="text-sm text-muted-foreground">
          Las causas de SolidarianID están alineadas con los 17 ODS de la ONU.
        </p>
        <div className="flex flex-wrap gap-2">
          {(Object.values(ODS) as ODS[]).map((ods) => (
            <Badge key={ods} variant="outline" className="text-xs">
              {ODS_LABELS[ods]}
            </Badge>
          ))}
        </div>
      </section>
    </div>
  );
}
