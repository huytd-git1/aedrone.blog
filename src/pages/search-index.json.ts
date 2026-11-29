import type { APIRoute } from 'astro';
import { formatVietnameseDate, getBlogData } from '../lib/blog';

export const GET: APIRoute = async () => {
  const { posts } = await getBlogData();

  const items = posts.map((post) => ({
    title: post.title,
    slug: post.slug,
    url: post.url,
    description: post.description,
    date: post.date.toISOString(),
    dateLabel: formatVietnameseDate(post.date),
    draft: post.draft,
    categoryNames: post.breadcrumbs.map((b) => b.name),
    categoryText: post.breadcrumbs.map((b) => b.name).join(' / '),
    tags: post.tags.map((t) => t.name),
  }));

  return new Response(JSON.stringify(items), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
