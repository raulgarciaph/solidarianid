"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ODS, ODS_LABELS } from "@/types/community";
import { loadDraft, saveDraft, deleteDraft } from "@/lib/indexeddb";
import { useMutation } from "@apollo/client";
import Link from "next/link";
import { CREATE_COMMUNITY, GET_COMMUNITIES } from "@/graphql/communities";


const DRAFT_ID = "new-community";
const DEBOUNCE_MS = 800;

const schema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres"),
  description: z.string().min(10, "La descripción debe tener al menos 10 caracteres"),
  ubi: z.string().min(2, "Indica la ubicación de la comunidad"),
  bannerUrl: z.string().regex(/^https?:\/\/.+/, "Introduce una URL válida").optional().or(z.literal("")),
});

type FormData = z.infer<typeof schema>;

interface CommunityDraft {
  id: string;
  name: string;
  description: string;
  ubi: string;
  bannerUrl: string;
  selectedOds: string[];
  savedAt: string;
}

const ODS_LIST = Object.values(ODS) as ODS[];

export function CreateCommunityForm() {
  const [selectedOds, setSelectedOds] = useState<string[]>([]);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [createCommunity] = useMutation(CREATE_COMMUNITY, {
    refetchQueries: [{ query: GET_COMMUNITIES, variables: { page: 1, limit: 50 } }],
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const name = watch("name");
  const description = watch("description");
  const ubi = watch("ubi");
  const bannerUrl = watch("bannerUrl");

  // Restore draft on mount
  useEffect(() => {
    loadDraft<CommunityDraft>(DRAFT_ID).then((draft) => {
      if (!draft) return;
      reset({
        name: draft.name,
        description: draft.description,
        ubi: draft.ubi,
        bannerUrl: draft.bannerUrl,
      });
      setSelectedOds(draft.selectedOds);
      setDraftSavedAt(draft.savedAt);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-save draft with debounce on any field change
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const now = new Date().toISOString();
      void saveDraft<CommunityDraft>({
        id: DRAFT_ID,
        name: name ?? "",
        description: description ?? "",
        ubi: ubi ?? "",
        bannerUrl: bannerUrl ?? "",
        selectedOds,
        savedAt: now,
      }).then(() => setDraftSavedAt(now));
    }, DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [name, description, ubi, bannerUrl, selectedOds]);

  function toggleOds(ods: string) {
    setSelectedOds((prev) =>
      prev.includes(ods) ? prev.filter((o) => o !== ods) : [...prev, ods]
    );
  }

  function handleClearDraft() {
    deleteDraft(DRAFT_ID);
    reset({ name: "", description: "", ubi: "", bannerUrl: "" });
    setSelectedOds([]);
    setDraftSavedAt(null);
  }

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function onSubmit(data: FormData) {
    setSubmitError(null);
    try {
      await createCommunity({
        variables: {
          input: {
            name: data.name,
            description: data.description,
            ubi: data.ubi,
            bannerUrl: data.bannerUrl || undefined,
          },
        },
      });
      deleteDraft(DRAFT_ID);
      setDraftSavedAt(null);
      setSubmitted(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setSubmitError(msg);
    }
  }

  const savedTime = draftSavedAt
    ? new Date(draftSavedAt).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })
    : null;

  if (submitted) {
    return (
      <Card>
        <CardContent className="pt-8 pb-8 flex flex-col items-center text-center gap-4">
          <div className="w-14 h-14 rounded-full bg-sky-100 flex items-center justify-center">
            <svg className="w-7 h-7 text-sky-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold">¡Solicitud enviada!</h2>
          <p className="text-sm text-muted-foreground max-w-sm">
            Tu solicitud de comunidad ha sido recibida y está pendiente de revisión por un administrador de la plataforma. Te informaremos cuando sea aprobada.
          </p>
          <Link href="/communities" className="text-sm text-sky-600 hover:underline font-medium">
            Volver a comunidades
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

      {draftSavedAt && (
        <div className="flex items-center justify-between rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-700">
          <span>Borrador guardado a las {savedTime}</span>
          <button
            type="button"
            onClick={handleClearDraft}
            className="text-sky-500 hover:text-sky-700 hover:underline"
          >
            Descartar borrador
          </button>
        </div>
      )}

      <Card>
        <CardContent className="pt-6 space-y-4">

          <div className="space-y-1.5">
            <Label htmlFor="name">Nombre de la comunidad *</Label>
            <Input id="name" placeholder="Ej: Vecinos por el Parque" {...register("name")} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Descripción *</Label>
            <Textarea
              id="description"
              placeholder="Describe el propósito y actividades de tu comunidad..."
              rows={4}
              {...register("description")}
            />
            {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ubi">Ubicación *</Label>
            <Input id="ubi" placeholder="Ej: Madrid, España" {...register("ubi")} />
            {errors.ubi && <p className="text-xs text-destructive">{errors.ubi.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bannerUrl">URL del banner (opcional)</Label>
            <Input id="bannerUrl" placeholder="https://..." {...register("bannerUrl")} />
            {errors.bannerUrl && <p className="text-xs text-destructive">{errors.bannerUrl.message}</p>}
          </div>

        </CardContent>
      </Card>

      <div className="space-y-2">
        <Label>Objetivos de Desarrollo Sostenible relacionados</Label>
        <p className="text-xs text-muted-foreground">Selecciona los ODS con los que se alinea tu comunidad</p>
        <div className="flex flex-wrap gap-2">
          {ODS_LIST.map((ods) => (
            <Badge
              key={ods}
              variant={selectedOds.includes(ods) ? "default" : "outline"}
              className={`cursor-pointer select-none transition-colors ${
                selectedOds.includes(ods)
                  ? "bg-sky-600 hover:bg-sky-700"
                  : "hover:border-sky-400"
              }`}
              onClick={() => toggleOds(ods)}
            >
              {ODS_LABELS[ods]}
            </Badge>
          ))}
        </div>
      </div>

      {submitError && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2 text-center">
          {submitError}
        </p>
      )}

      <Button
        type="submit"
        className="w-full bg-sky-600 hover:bg-sky-700"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Enviando solicitud..." : "Solicitar creación de comunidad"}
      </Button>
    </form>
  );
}
