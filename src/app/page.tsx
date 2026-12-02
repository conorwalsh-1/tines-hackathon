import Link from "next/link";
import { brand } from "@/design/tokens";

export default function Home() {
  return (
    <main className="min-h-dvh grid place-items-center p-6 text-center">
      <div className="space-y-4">
        <h1 className="text-4xl font-bold">{brand.name}</h1>
        <p className="text-lg text-gray-600">{brand.tagline}</p>
        <div className="flex gap-3 justify-center">
          <Link className="rounded-xl bg-gray-900 text-white px-5 py-3" href="/i/tok_darragh">Sample invite</Link>
        </div>
      </div>
    </main>
  );
}
