import { Card } from "@/components/ui/card";

export default function CommunityDetailLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="h-8 w-32 bg-muted animate-pulse rounded" />
      <div className="rounded-xl overflow-hidden border">
        <div className="h-48 bg-muted animate-pulse" />
        <div className="p-6 space-y-3">
          <div className="h-7 w-48 bg-muted animate-pulse rounded" />
          <div className="h-4 w-full bg-muted animate-pulse rounded" />
        </div>
      </div>
      <div className="h-10 w-64 bg-muted animate-pulse rounded" />
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="h-24 animate-pulse bg-muted" />
        ))}
      </div>
    </div>
  );
}
