import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-10">
      <Logo variant="icon-full" width={72} alt="" />
      <h1 className="mt-6 text-4xl">Leaders sign in</h1>
      <p className="mt-2">For youth leaders and volunteers. Campers don&apos;t need an account.</p>
      {error === "no-access" && (
        <p role="alert" className="mt-4 rounded-xl bg-mustard/40 px-4 py-3 font-semibold">
          Your account doesn&apos;t have leader access yet. Ask an admin to give you a role.
        </p>
      )}
      <LoginForm next={next} />
    </main>
  );
}
