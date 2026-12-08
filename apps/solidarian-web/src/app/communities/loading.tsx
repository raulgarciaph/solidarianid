import { Card } from "@/components/ui/card";

export default function CommunitiesLoading() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="h-8 w-40 bg-muted animate-pulse rounded" />
      <div className="h-10 w-64 bg-muted animate-pulse rounded" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="h-52 animate-pulse bg-muted" />
        ))}
      </div>
    </div>
  );
}
