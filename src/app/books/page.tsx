import type { Metadata } from "next";
import Link from "next/link";
import { ErrorNote, one } from "@/components/ErrorNote";
import { addBook, closeBook, deleteBook } from "@/app/more-actions";
import { parseRollNumber } from "@/lib/fast";
import { createClient, getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Book exchange",
  description: "Buy, sell, swap or give away used textbooks, notes and lab kits with FAST students on your campus.",
};

const CAMPUSES = ["Islamabad", "Lahore", "Karachi", "Peshawar", "Chiniot-Faisalabad", "Multan"];
const CONDITION: Record<string, string> = { new: "Like new", good: "Good", used: "Well used", notes: "Notes or printouts" };

type Listing = {
  id: string;
  user_id: string;
  campus: string;
  title: string;
  course: string | null;
  offer: "sell" | "free" | "swap";
  price: number | null;
  condition: string;
  details: string | null;
  contact: string;
  is_open: boolean;
  created_at: string;
};

function contactLink(contact: string) {
  const digits = contact.replace(/[^\d+]/g, "");
  if (/@/.test(contact)) return `mailto:${contact.trim()}`;
  if (digits.replace("+", "").length >= 10) {
    const intl = digits.startsWith("+") ? digits.slice(1) : digits.startsWith("0") ? `92${digits.slice(1)}` : digits;
    return `https://wa.me/${intl}`;
  }
  return null;
}

export default async function BooksPage({ searchParams }: PageProps<"/books">) {
  const query = await searchParams;
  const session = await getSession();

  if (!session) {
    return (
      <div className="pt-10">
        <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          Book <span className="ink-gradient">exchange</span>
        </h1>
        <p className="mt-3 max-w-xl text-lg text-ink-soft">
          Pass on last semester&apos;s textbooks, notes and lab kits, or find them cheap from seniors on your campus.
        </p>
        <Link href="/login?next=/books" className="btn mt-6">
          Sign in to see listings
        </Link>
      </div>
    );
  }

  const roll = session.profile.roll_number ? parseRollNumber(session.profile.roll_number) : null;
  const asked = one(query.campus);
  const campus = CAMPUSES.includes(asked) ? asked : asked === "all" ? "" : (roll?.campus.name ?? "");
  const q = one(query.q).slice(0, 60).toLowerCase();

  const supabase = await createClient();
  let request = supabase
    .from("book_listings")
    .select("id, user_id, campus, title, course, offer, price, condition, details, contact, is_open, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (campus) request = request.eq("campus", campus);
  const { data } = await request;
  const all = (data ?? []) as Listing[];
  const listings = all.filter(
    (l) => (l.is_open || l.user_id === session.userId) && (!q || `${l.title} ${l.course ?? ""} ${l.details ?? ""}`.toLowerCase().includes(q)),
  );

  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        Book <span className="ink-gradient">exchange</span>
      </h1>
      <p className="mt-3 max-w-xl text-lg text-ink-soft">
        Textbooks, notes and lab kits from FAST students. Message the seller and meet on campus.
      </p>

      <ErrorNote message={one(query.error)} />
      {one(query.notice) && <p className="mt-4 text-sm font-semibold text-ok">{one(query.notice)}</p>}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <form action="/books" className="flex flex-wrap gap-2">
            <select name="campus" defaultValue={campus || "all"} className="field w-auto">
              <option value="all">All campuses</option>
              {CAMPUSES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input name="q" defaultValue={one(query.q)} placeholder="Book or course" className="field min-w-0 flex-1" />
            <button className="btn">Search</button>
          </form>

          {listings.length === 0 ? (
            <p className="sheet sheet-tight mt-4 p-5 text-ink-soft">
              Nothing listed {campus ? `at ${campus} ` : ""}yet. Got last semester&apos;s books? List them and help a junior out.
            </p>
          ) : (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {listings.map((l) => {
                const mine = l.user_id === session.userId;
                const link = contactLink(l.contact);
                return (
                  <li key={l.id} className={`sheet sheet-tight flex flex-col p-4 ${l.is_open ? "" : "opacity-60"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold leading-snug">{l.title}</p>
                      <span className="shrink-0 font-display text-lg font-extrabold ink-gradient">
                        {l.offer === "free" ? "Free" : l.offer === "swap" ? "Swap" : `Rs ${l.price?.toLocaleString()}`}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      {[l.course, CONDITION[l.condition], l.campus].filter(Boolean).join(" · ")}
                    </p>
                    {l.details && <p className="mt-2 text-sm text-ink-soft">{l.details}</p>}
                    <div className="mt-auto flex flex-wrap items-center gap-3 pt-3 text-sm">
                      {link ? (
                        <a href={link} target="_blank" rel="noopener noreferrer" className="btn h-9 px-3 py-0 text-sm">
                          Contact
                        </a>
                      ) : (
                        <span className="font-semibold">{l.contact}</span>
                      )}
                      {mine && (
                        <span className="ml-auto flex items-center gap-3 text-xs">
                          {l.is_open && (
                            <form action={closeBook.bind(null, l.id)}>
                              <button className="text-ink-soft hover:underline">Mark as gone</button>
                            </form>
                          )}
                          <form action={deleteBook.bind(null, l.id)}>
                            <button className="text-ink-soft hover:text-margin hover:underline">Delete</button>
                          </form>
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside>
          <form action={addBook} className="sheet sheet-tight grid gap-3 p-5 text-sm lg:sticky lg:top-20">
            <h2 className="font-display text-xl font-bold">List something</h2>
            <label className="grid gap-1">
              <span className="font-semibold">What is it</span>
              <input name="title" required maxLength={140} placeholder="Such as Cormen, Introduction to Algorithms" className="field" />
            </label>
            <label className="grid gap-1">
              <span className="font-semibold">Course</span>
              <input name="course" maxLength={120} placeholder="Optional, such as Algorithms" className="field" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1">
                <span className="font-semibold">Campus</span>
                <select name="campus" defaultValue={roll?.campus.name ?? ""} className="field" required>
                  <option value="" disabled>
                    Pick
                  </option>
                  {CAMPUSES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1">
                <span className="font-semibold">Condition</span>
                <select name="condition" defaultValue="good" className="field">
                  {Object.entries(CONDITION).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1">
                <span className="font-semibold">Offer</span>
                <select name="offer" defaultValue="sell" className="field">
                  <option value="sell">Sell</option>
                  <option value="free">Give away</option>
                  <option value="swap">Swap</option>
                </select>
              </label>
              <label className="grid gap-1">
                <span className="font-semibold">Price (Rs)</span>
                <input name="price" type="number" min={1} max={100000} placeholder="If selling" className="field" />
              </label>
            </div>
            <label className="grid gap-1">
              <span className="font-semibold">Details</span>
              <textarea name="details" rows={2} maxLength={500} placeholder="Edition, highlights, what you'd swap for" className="field" />
            </label>
            <label className="grid gap-1">
              <span className="font-semibold">How to reach you</span>
              <input name="contact" required maxLength={120} placeholder="WhatsApp number or email" className="field" />
              <span className="text-xs text-ink-soft">Only signed-in students can see this.</span>
            </label>
            <button className="btn">List it</button>
          </form>
        </aside>
      </div>
    </div>
  );
}
