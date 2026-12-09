import { BrandMark } from "@/components/BrandMark";
import { UnsubscribePanel } from "@/components/UnsubscribePanel";
import { lookupUnsubscribeToken } from "@/lib/marketing";

type Props = { params: Promise<{ token: string }> };

export default async function UnsubscribePage({ params }: Props) {
  const { token } = await params;
  const match = await lookupUnsubscribeToken(token);

  return (
    <main className="min-h-screen bg-zinc-100 px-4 py-16">
      <div className="mx-auto max-w-md rounded-2xl border-2 border-black bg-white p-6 sm:p-8">
        <BrandMark
          variant="lockup"
          iconClassName="h-5 w-5 text-[#c9fa49]"
          className="text-black"
        />
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-black">Marketing emails</h1>
        {!match ? (
          <p className="mt-4 text-sm leading-relaxed text-zinc-600">
            This unsubscribe link is invalid or expired. If you still get marketing mail from us, reply to
            that email and ask to be removed.
          </p>
        ) : (
          <UnsubscribePanel token={token} email={match.email} alreadyOptedOut={match.optedOut} />
        )}
      </div>
    </main>
  );
}
