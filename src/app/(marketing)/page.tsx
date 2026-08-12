export default function MarketingPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
      <div className="text-center max-w-2xl px-6">
        <h1 className="text-4xl font-bold tracking-tight text-[#1B2A4A]">
          BidBuilder AI
        </h1>
        <p className="mt-4 text-lg text-[#6B7280]">
          AI-powered proposal generation for modern teams.
        </p>
        <div className="mt-8 flex gap-4 justify-center">
 <a
            href="/login"
            className="inline-flex items-center justify-center rounded-lg bg-[#1B2A4A] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#14203A]"
          >
            Log in
          </a>
          <a
            href="/login"
            className="inline-flex items-center justify-center rounded-lg border border-[#D1D5DB] bg-white px-6 py-3 text-sm font-medium text-[#1B2A4A] transition-colors hover:bg-[#F3F4F6]"
          >
            Get started
          </a>
        </div>
      </div>
    </main>
  );
}
