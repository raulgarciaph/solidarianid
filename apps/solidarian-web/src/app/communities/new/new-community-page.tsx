import { CreateCommunityForm } from "./create-community-form";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NewCommunityPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <Link href="/communities">
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <ArrowLeft className="w-4 h-4 mr-1" /> Comunidades
        </Button>
      </Link>
      <div>
        <h1 className="text-2xl font-bold">Crear comunidad</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Completa los datos para solicitar la creación de tu comunidad
        </p>
      </div>
      <CreateCommunityForm />
    </div>
  );
}
