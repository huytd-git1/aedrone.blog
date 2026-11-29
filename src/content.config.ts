import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({
    pattern: '**/index.md',
    base: './src/content/blog',
    generateId: ({ entry }) =>
      entry.replace(/\\/g, '/').replace(/\/index\.md$/i, ''),
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string().trim().min(1, 'Bài viết bắt buộc phải có tiêu đề (title)'),
      slug: z
        .string()
        .trim()
        .min(1, 'Bài viết bắt buộc phải có slug trong frontmatter')
        .refine((val) => !val.includes('/'), 'Slug không được chứa ký tự "/"'),
      description: z.string().optional().default(''),
      date: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      tags: z.array(z.string()).optional().default([]),
      cover: z
        .union([
          image(),
          z.url({ protocol: /^https?$/ }),
        ])
        .optional(),
      coverAlt: z.string().optional(),
      draft: z.boolean().optional().default(false),
    }),
});

export const collections = { blog };
