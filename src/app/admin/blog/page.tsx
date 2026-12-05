import type { Metadata } from "next";
import { Flash, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Blog admin" };

export default async function AdminBlogPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requirePermission("blog.write");
  const query = await searchParams;
  const posts = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" }, include: { author: true } });
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Site"
        title="Blog"
        description="Published posts appear on the public blog. Drafts stay in this list."
        action={<a className="btn btn-primary" href="/admin/blog/new">New post</a>}
      />
      <Flash ok={query.ok} />
      <ul className="grid gap-3">
        {posts.map((post) => (
          <li key={post.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <h2 className="font-semibold">{post.title}</h2>
              <p className="text-sm text-muted">{post.published ? "Published" : "Draft"} · {formatDate(post.updatedAt)}</p>
            </div>
            <a className="btn btn-secondary" href={`/admin/blog/${post.id}`}>Edit</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
