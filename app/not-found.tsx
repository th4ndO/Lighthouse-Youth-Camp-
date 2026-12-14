import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <Logo variant="icon-full" width={96} alt="" />
      <h1 className="mt-6 text-5xl">Lost at sea?</h1>
      <p className="mt-3 text-lg">We couldn&apos;t find that page. Let the lighthouse guide you home.</p>
      <Button asChild className="mt-8">
        <Link href="/">Go home</Link>
      </Button>
    </main>
  );
}
