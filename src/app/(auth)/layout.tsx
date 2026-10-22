export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-6 px-4">
      <p className="text-2xl font-semibold">Hermes</p>
      {children}
    </main>
  );
}
