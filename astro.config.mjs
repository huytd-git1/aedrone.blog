// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// Cấu hình SITE_URL và BASE_PATH cho GitHub Pages hoặc thư mục con (ví dụ: /aedrone.blog/)
const site = process.env.SITE_URL || 'https://huytd-git1.github.io';
const base = process.env.BASE_PATH || '/';
const normalizedBase = base.endsWith('/') ? base : `${base}/`;

/**
 * Tự động gắn base path cho các liên kết/iframe nhúng trong /demos/ khi deploy dưới thư mục con.
 * @returns {(tree: any) => void}
 */
function rehypeBaseDemoUrls() {
  return (tree) => {
    const visit = (/** @type {any} */ node) => {
      if (!node || typeof node !== 'object') return;
      if (node.type === 'raw' && typeof node.value === 'string') {
        node.value = node.value.replace(
          /(src|href)=(["'])\/demos\//g,
          `$1=$2${normalizedBase}demos/`
        );
      }
      if (node.type === 'element' && node.properties) {
        for (const attr of ['src', 'href']) {
          const val = node.properties[attr];
          if (typeof val === 'string' && val.startsWith('/demos/')) {
            node.properties[attr] = `${normalizedBase}${val.slice(1)}`;
          }
        }
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) visit(child);
      }
    };
    visit(tree);
  };
}

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex, rehypeBaseDemoUrls],
    }),
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      wrap: true,
    },
  },
});
