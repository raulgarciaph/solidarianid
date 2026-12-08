import CommunityDetailPage from "./community-detail-page";

interface PageProps {
  params: Promise<{ communityId: string }>;
}

export default async function Page({ params }: Readonly<PageProps>) {
  const { communityId } = await params;
  return <CommunityDetailPage communityId={communityId} />;
}
