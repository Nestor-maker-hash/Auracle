import Link from "next/link";
import { signIn, signUp } from "./actions";

type LoginPageProps = {
  searchParams: Promise<{ error?: string; message?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <main className="min-h-screen bg-[#f7f8f7] px-5 py-16 text-[#18231d]">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-[#e4e9e5] bg-white p-8 shadow-sm">
        <Link href="/" className="text-sm font-semibold tracking-[0.2em] text-[#237b52]">AURACLE</Link>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">Your space starts here.</h1>
        <p className="mt-2 text-sm leading-6 text-[#66736b]">Sign in or create your personal AURACLE account. Your private conversations stay yours.</p>
        {params.error && <p role="alert" className="mt-5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{params.error}</p>}
        {params.message && <p role="status" className="mt-5 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{params.message}</p>}
        <form action={signIn} className="mt-7 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className="w-full rounded-lg border border-[#dce4de] px-3 py-3 text-sm outline-none focus:border-[#237b52]" />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} maxLength={128} className="w-full rounded-lg border border-[#dce4de] px-3 py-3 text-sm outline-none focus:border-[#237b52]" />
          </div>
          <button type="submit" className="w-full rounded-lg bg-[#237b52] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1c6543]">Sign in</button>
        </form>
        <div className="my-6 flex items-center gap-3 text-xs text-[#8a968e]"><span className="h-px flex-1 bg-[#e8ece9]" />NEW TO AURACLE<span className="h-px flex-1 bg-[#e8ece9]" /></div>
        <form action={signUp} className="space-y-4">
          <div>
            <label htmlFor="new-email" className="mb-1.5 block text-sm font-medium">Email for your new account</label>
            <input id="new-email" name="email" type="email" autoComplete="email" required maxLength={254} className="w-full rounded-lg border border-[#dce4de] px-3 py-3 text-sm outline-none focus:border-[#237b52]" />
          </div>
          <div>
            <label htmlFor="new-password" className="mb-1.5 block text-sm font-medium">Create a password</label>
            <input id="new-password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="w-full rounded-lg border border-[#dce4de] px-3 py-3 text-sm outline-none focus:border-[#237b52]" />
          </div>
          <button type="submit" className="w-full rounded-lg border border-[#237b52] px-4 py-3 text-sm font-semibold text-[#237b52] hover:bg-[#f2f8f4]">Create account</button>
        </form>
      </div>
    </main>
  );
}
