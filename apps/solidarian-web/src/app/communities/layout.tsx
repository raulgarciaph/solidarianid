export default function CommunitiesLayout({
  children,
  sidebar,
}: Readonly<{
  children: React.ReactNode;
  sidebar: React.ReactNode;
}>) {
  return (
    <div className="flex">
      <div className="flex-1 min-w-0">{children}</div>
      <aside className="hidden lg:block w-72 shrink-0 pr-6 py-8 space-y-4">
        {sidebar}
      </aside>
    </div>
  );
}
