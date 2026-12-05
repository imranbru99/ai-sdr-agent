import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { register } from "@/server/actions/auth";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Create account", description: "Create a rep login for AI SDR Agent." };

export default async function RegisterPage() {
  const session = await getSession();
  if (session) {
    const user = await prisma.user.findUnique({ where: { id: session.sub } });
    if (user) redirect("/dashboard");
    redirect("/logout");
  }
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="font-serif text-4xl">Create a login</h1>
      <p className="mt-2 text-muted">New accounts join as reps. An admin can change the role later.</p>
      <div className="card mt-6 p-5">
        <ActionForm action={register} submitLabel="Create account">
          <Field label="Name" name="name" required autoComplete="name" maxLength={80} />
          <Field label="Email" name="email" type="email" required autoComplete="email" />
          <Field label="Password" name="password" type="password" required autoComplete="new-password" hint="At least 8 characters, with a letter and a number." minLength={8} />
        </ActionForm>
      </div>
      <p className="mt-4 text-sm">
        Already have a login? <a className="font-semibold underline-offset-2 hover:underline" href="/login">Log in</a>
      </p>
    </div>
  );
}
