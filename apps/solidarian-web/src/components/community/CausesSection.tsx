"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@apollo/client";
import { Heart, Loader2, MapPin, Calendar, Target, Plus, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { GET_COMMUNITY_CAUSES, ADD_CAUSE } from "@/graphql/communities";

interface Cause {
  id: string;
  name: string;
  description: string;
  ubi?: string;
  objectives: string[];
  ods: string[];
  status: string;
  deadline?: string;
  contributorCount: number;
}

interface CausesData {
  communityCauses: Cause[];
}

const EMPTY_FORM = { name: "", description: "", ubi: "", deadline: "", objectives: "", ods: "" };

export function CausesSection({
  communityId,
  isAdmin = false,
}: Readonly<{ communityId: string; isAdmin?: boolean }>) {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const { data, loading, error } = useQuery<CausesData>(GET_COMMUNITY_CAUSES, {
    variables: { communityId },
    fetchPolicy: "cache-and-network",
  });

  const [addCause, { loading: adding }] = useMutation(ADD_CAUSE, {
    refetchQueries: [{ query: GET_COMMUNITY_CAUSES, variables: { communityId } }],
    onCompleted: () => {
      setForm(EMPTY_FORM);
      setFormOpen(false);
      setFormError(null);
    },
    onError: (err) => setFormError(err.message),
  });

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.description.trim() || !form.deadline) {
      setFormError("Nombre, descripción y fecha límite son obligatorios");
      return;
    }
    setFormError(null);
    await addCause({
      variables: {
        communityId,
        input: {
          name: form.name.trim(),
          description: form.description.trim(),
          ubi: form.ubi.trim() || undefined,
          deadline: form.deadline,
          objectives: form.objectives.split(",").map((s) => s.trim()).filter(Boolean),
          ods: form.ods.split(",").map((s) => s.trim()).filter(Boolean),
        },
      },
    });
  };

  const causes = data?.communityCauses ?? [];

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
          Error al cargar causas: {error.message}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {isAdmin && (
        <div>
          {!formOpen ? (
            <Button
              size="sm"
              className="bg-sky-600 hover:bg-sky-700"
              onClick={() => setFormOpen(true)}
            >
              <Plus className="w-4 h-4 mr-1" /> Añadir causa
            </Button>
          ) : (
            <Card className="border-sky-200">
              <CardContent className="pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Nueva causa</p>
                  <Button variant="ghost" size="icon" className="w-6 h-6" onClick={() => { setFormOpen(false); setForm(EMPTY_FORM); setFormError(null); }}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <div className="grid gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Nombre *</Label>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="Nombre de la causa"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Descripción *</Label>
                    <Textarea
                      rows={2}
                      value={form.description}
                      onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                      placeholder="Descripción de la causa"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Fecha límite *</Label>
                      <Input
                        type="date"
                        value={form.deadline}
                        onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Ubicación</Label>
                      <Input
                        value={form.ubi}
                        onChange={(e) => setForm((f) => ({ ...f, ubi: e.target.value }))}
                        placeholder="Opcional"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Objetivos (separados por coma)</Label>
                    <Input
                      value={form.objectives}
                      onChange={(e) => setForm((f) => ({ ...f, objectives: e.target.value }))}
                      placeholder="Obj. 1, Obj. 2, ..."
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">ODS (números separados por coma)</Label>
                    <Input
                      value={form.ods}
                      onChange={(e) => setForm((f) => ({ ...f, ods: e.target.value }))}
                      placeholder="1, 4, 13, ..."
                    />
                  </div>
                </div>

                {formError && (
                  <p className="text-xs text-destructive">{formError}</p>
                )}

                <Button
                  size="sm"
                  className="bg-sky-600 hover:bg-sky-700 w-full"
                  onClick={handleSubmit}
                  disabled={adding}
                >
                  {adding ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Crear causa
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {causes.length === 0 && (
        <Card className="border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center h-40 text-muted-foreground space-y-2">
            <Heart className="w-8 h-8 text-muted-foreground/40" />
            <p className="text-sm">Esta comunidad aún no tiene causas</p>
          </CardContent>
        </Card>
      )}

      {causes.map((cause) => (
        <Card key={cause.id}>
          <CardContent className="pt-4 space-y-3">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <h3 className="font-semibold">{cause.name}</h3>
                <p className="text-sm text-muted-foreground mt-0.5">{cause.description}</p>
              </div>
              <Badge variant={cause.status === "OPEN" ? "default" : "secondary"} className="shrink-0">
                {cause.status === "OPEN" ? "Abierta" : "Cerrada"}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              {cause.ubi && (
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{cause.ubi}</span>
              )}
              {cause.deadline && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(cause.deadline).toLocaleDateString("es-ES")}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Target className="w-3 h-3" />{cause.contributorCount} colaboradores
              </span>
            </div>

            {cause.objectives.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Objetivos</p>
                <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5">
                  {cause.objectives.map((obj, i) => (
                    <li key={i}>{obj}</li>
                  ))}
                </ul>
              </div>
            )}

            {cause.ods.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {cause.ods.map((o) => (
                  <Badge key={o} variant="outline" className="text-xs">ODS {o}</Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
