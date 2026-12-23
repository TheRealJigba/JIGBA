import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/supabase/server";
import { signOut } from "@/app/admin/actions";

type Supabase = Awaited<ReturnType<typeof getAdmin>>["supabase"];

/** Server-side gate for every admin page. RLS still protects the data underneath. */
export async function AdminShell({
  children,
}: {
  children: (supabase: Supabase) => Promise<React.ReactNode>;
}) {
  const { supabase, user, isAdmin } = await getAdmin();
  if (!user) redirect("/admin/login");
  if (!isAdmin) {
    return (
      <div className="max-w-lg">
        <h1 className="font-display text-4xl">Not authorized yet</h1>
        <p className="mt-3 text-[var(--muted)]">
          Signed in as {user.email}. This account still needs admin access.
        </p>
        <form action={signOut} className="mt-6">
          <button className="text-sm underline">Sign out</button>
        </form>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-8">
      <nav
        className="flex flex-wrap items-center gap-6 border-b border-[var(--line)] pb-4 text-sm"
        aria-label="Admin"
      >
        <span className="font-display text-2xl">Admin</span>
        <Link href="/admin" className="hover:text-[var(--accent-text)]">
          Inquiries
        </Link>
        <Link href="/admin/beats" className="hover:text-[var(--accent-text)]">
          Beats
        </Link>
        <Link href="/admin/collections" className="hover:text-[var(--accent-text)]">
          Collections
        </Link>
        <Link href="/admin/orders" className="hover:text-[var(--accent-text)]">
          Sales
        </Link>
        <form action={signOut} className="ml-auto">
          <button className="text-[var(--muted)] hover:text-[var(--text)]">
            Sign out
          </button>
        </form>
      </nav>
      {await children(supabase)}
    </div>
  );
}
