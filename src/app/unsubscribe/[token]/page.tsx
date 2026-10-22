import { Suspense } from "react";
import { confirmUnsubscribe } from "./actions";
import { UnsubscribeForm } from "./unsubscribe-form";

// Requires an explicit click: link scanners that prefetch GETs must not unsubscribe people.
export default function UnsubscribePage({ params }: PageProps<"/unsubscribe/[token]">) {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-6 px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Unsubscribe</h1>
      <p className="text-zinc-600">You will no longer receive our emails.</p>
      <Suspense>
        <BoundForm params={params} />
      </Suspense>
    </main>
  );
}

async function BoundForm({ params }: Pick<PageProps<"/unsubscribe/[token]">, "params">) {
  const { token } = await params;
  return <UnsubscribeForm action={confirmUnsubscribe.bind(null, decodeURIComponent(token))} />;
}
