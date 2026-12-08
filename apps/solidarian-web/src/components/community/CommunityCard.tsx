import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, MapPin, Calendar } from "lucide-react";

interface CommunityCardProps {
  id: string;
  name: string;
  description: string;
  ubi: string;
  memberCount: number;
  active: boolean;
  bannerUrl?: string;
  creationYear?: number;
}

export function CommunityCard({ id, name, description, ubi, memberCount, active, bannerUrl, creationYear }: Readonly<CommunityCardProps>) {
  return (
    <Link href={`/communities/${id}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
        <div className="h-32 bg-gradient-to-br from-sky-400 to-sky-700 rounded-t-lg relative overflow-hidden">
          {bannerUrl && (
            <img src={bannerUrl} alt="" className="w-full h-full object-cover absolute inset-0" />
          )}
          <div className="absolute inset-0 bg-black/20" />
          <Badge className={`absolute top-3 right-3 ${active ? "bg-sky-500" : "bg-gray-400"}`}>
            {active ? "Activa" : "Inactiva"}
          </Badge>
        </div>
        <CardHeader className="pb-2 pt-4">
          <h3 className="font-bold text-base line-clamp-1">{name}</h3>
          <p className="text-sm text-muted-foreground line-clamp-2">{description}</p>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{ubi}</span>
          <span className="flex items-center gap-1"><Users className="w-3 h-3" />{memberCount} miembros</span>
          {creationYear && (
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{creationYear}</span>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
