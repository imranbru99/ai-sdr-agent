import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteBlog } from "@/server/actions/admin";
import { BlogForm } from "@/components/blog-form";
import { ConfirmForm } from "@/components/confirm-form";
import { PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("blog.write");
  const { id } = await params;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) notFound();
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Site"
        title={post.title}
        action={post.published ? <a className="btn btn-secondary" href={`/blog/${post.slug}`}>View</a> : null}
      />
      <section className="card p-5">
        <BlogForm post={post} />
      </section>
      <ConfirmForm action={deleteBlog} message="Delete this post?" label="Delete post" hidden={{ id: post.id }} />
    </div>
  );
}
