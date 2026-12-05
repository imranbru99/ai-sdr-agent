import { notFound } from "next/navigation";
import { deleteCompany, saveCompany } from "@/server/actions/companies";
import { COMPANY_SIZES } from "@/lib/constants";
import { requireUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "../action-form";
import { ConfirmForm } from "../confirm-form";
import { EmptyState, Field, Flash, PageHeader, SelectField, TextArea } from "../ui";

export async function CompaniesList({
  base,
  query,
}: {
  base: "/companies" | "/admin/companies";
  query: { q?: string; ok?: string; error?: string };
}) {
  const ctx = await requireUser();
  const q = query.q?.trim() ?? "";
  const companies = await prisma.company.findMany({
    where: q
      ? { OR: [{ name: { contains: q } }, { domain: { contains: q } }, { industry: { contains: q } }, { country: { contains: q } }] }
      : undefined,
    include: { _count: { select: { leads: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Accounts"
        title="Companies"
        description="The account record is what the lead score and the first-touch draft read from."
        action={
          <a className="btn btn-primary" href={`${base}/new`}>
            New company
          </a>
        }
      />
      <Flash ok={query.ok} error={query.error} />
      <form className="flex flex-wrap gap-3" method="get">
        <label className="grid gap-1 text-sm font-semibold">
          Search
          <input className="field min-w-64" name="q" defaultValue={q} placeholder="Name, domain, industry" />
        </label>
        <button className="btn btn-secondary self-end" type="submit">
          Search
        </button>
        {q ? (
          <a className="btn btn-secondary self-end" href={base}>
            Reset
          </a>
        ) : null}
      </form>
      {companies.length === 0 ? (
        <EmptyState title="No companies yet" body="Add the account before you add the person who works there." href={`${base}/new`} label="New company" />
      ) : (
        <div className="card overflow-x-auto" tabIndex={0}>
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr>
                {["Company", "Industry", "Size", "Country", "Leads", ""].map((column) => (
                  <th key={column || "actions"} className="th">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {companies.map((company) => (
                <tr key={company.id}>
                  <td className="td">
                    <a className="font-semibold underline-offset-2 hover:underline" href={`${base}/${company.id}`}>
                      {company.name}
                    </a>
                    {company.domain ? <p className="text-muted">{company.domain}</p> : null}
                  </td>
                  <td className="td">{company.industry}</td>
                  <td className="td">{company.size}</td>
                  <td className="td">{company.country}</td>
                  <td className="td">{company._count.leads}</td>
                  <td className="td">
                    {ctx.permissions.has("companies.delete") ? (
                      <ConfirmForm
                        action={deleteCompany}
                        message={`Delete ${company.name}? This only works when the company has no leads.`}
                        label="Delete"
                        hidden={{ id: company.id, returnTo: base.startsWith("/admin") ? "admin" : "" }}
                      />
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export async function CompanyEditor({ id, returnTo }: { id?: string; returnTo?: "admin" }) {
  await requireUser();
  const company = id ? await prisma.company.findUnique({ where: { id } }) : null;
  if (id && !company) notFound();
  const base = returnTo === "admin" ? "/admin/companies" : "/companies";

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Accounts"
        title={company ? company.name : "New company"}
        description="Size feeds the lead score. Domain and industry show up when a rep is researching the account."
        action={
          <a className="btn btn-secondary" href={base}>
            All companies
          </a>
        }
      />
      <div className="card p-5">
        <ActionForm action={saveCompany} submitLabel={company ? "Save company" : "Create company"}>
          {company ? <input type="hidden" name="id" value={company.id} /> : null}
          {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
          <Field label="Name" name="name" defaultValue={company?.name} required maxLength={120} autoComplete="organization" />
          <Field label="Domain" name="domain" defaultValue={company?.domain} placeholder="harborline.com" hint="Host only, without https." maxLength={120} />
          <Field label="Industry" name="industry" defaultValue={company?.industry} required maxLength={80} />
          <SelectField label="Size" name="size" defaultValue={company?.size ?? "51-200"} required>
            {COMPANY_SIZES.map((size) => (
              <option key={size} value={size}>
                {size} employees
              </option>
            ))}
          </SelectField>
          <Field label="Country" name="country" defaultValue={company?.country} required maxLength={80} autoComplete="country-name" />
          <TextArea label="Notes" name="notes" defaultValue={company?.notes} rows={4} maxLength={2000} />
        </ActionForm>
      </div>
    </div>
  );
}
