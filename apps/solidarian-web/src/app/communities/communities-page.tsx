"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@apollo/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PlusCircle, Users, Search, Loader2 } from "lucide-react";
import { CommunityCard } from "@/components/community/CommunityCard";
import { GET_COMMUNITIES } from "@/graphql/communities";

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

interface CommunitiesData {
  communities: {
    communities: CommunityItem[];
    total: number;
  };
}

export default function CommunitiesPage() {
  const [search, setSearch] = useState("");

  const { data, loading, error } = useQuery<CommunitiesData>(GET_COMMUNITIES, {
    variables: { page: 1, limit: 50 },
    fetchPolicy: "cache-and-network",
  });

  const communities = data?.communities.communities ?? [];
  const filtered = communities.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase()) ||
      c.ubi.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Comunidades</h1>
          <p className="text-sm text-muted-foreground">
            Descubre y únete a comunidades solidarias
            {data && ` · ${data.communities.total} en total`}
          </p>
        </div>
        <Link href="/communities/new">
          <Button className="bg-sky-600 hover:bg-sky-700">
            <PlusCircle className="w-4 h-4 mr-2" /> Nueva comunidad
          </Button>
        </Link>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Buscar comunidades..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading && (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {error && (
        <Card className="border-destructive/40 p-6 text-center text-sm text-destructive">
          Error al cargar comunidades: {error.message}
        </Card>
      )}

      {!loading && !error && filtered.length === 0 && (
        <Card className="border-dashed border-2 flex items-center justify-center h-60 text-muted-foreground">
          <div className="text-center space-y-3">
            <Users className="w-10 h-10 mx-auto text-muted-foreground/40" />
            <p className="font-medium">
              {search ? "No se encontraron comunidades" : "Aún no hay comunidades"}
            </p>
            <p className="text-sm">
              {search ? "Prueba con otra búsqueda" : "¡Sé el primero en crear una!"}
            </p>
          </div>
        </Card>
      )}

      {filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <CommunityCard key={c.id} {...c} />
          ))}
        </div>
      )}
    </div>
  );
}
