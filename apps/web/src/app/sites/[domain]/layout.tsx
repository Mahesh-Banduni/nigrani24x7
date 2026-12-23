export default function PublicSiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="marketing-shell flex min-h-screen flex-col">
      {children}
    </div>
  );
}
