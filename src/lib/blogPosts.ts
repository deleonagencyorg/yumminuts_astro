import { getAllNews, type NewsItem } from '../services/api/news';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  summary: string;
  image: string;
  imageMobile?: string;
  banner?: string;
  preview?: string;
  previewMobile?: string;
  gallery?: string[];
  galleryMobile?: string[];
  content: string;
  author: string;
  published_date: string;
  category?: string;
  meta_title?: string;
  meta_description?: string;
  keywords?: string[];
  schema_json_ld?: Record<string, unknown>;
  isFeatured?: boolean;
}

const FALLBACK_IMAGE = 'https://snack.yummiespromociones.com/yumminuts/bgrecipes.png';

function toDate(value: string | undefined): number {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function mapNewsToPost(item: NewsItem): BlogPost {
  const image = item.image || FALLBACK_IMAGE;
  return {
    id: item.id,
    slug: item.slug || item.id,
    title: item.title,
    summary: item.excerpt,
    image,
    imageMobile: item.imageMobile || image,
    banner: item.image || undefined,
    preview: item.image || undefined,
    previewMobile: item.imageMobile || item.image || undefined,
    gallery: item.gallery ?? [],
    galleryMobile: item.galleryMobile ?? [],
    content: item.content,
    author: item.author || 'Yummi Nuts',
    published_date: item.published_date,
    category: item.category || undefined,
    meta_title: item.title,
    meta_description: item.excerpt || undefined,
    isFeatured: item.isFeatured,
  };
}

export async function getBlogPostsForLocale(
  locale: string,
  _includeContent = false
): Promise<BlogPost[]> {
  const news = await getAllNews(locale);
  return news
    .map(mapNewsToPost)
    .sort((a, b) => {
      if (Boolean(a.isFeatured) !== Boolean(b.isFeatured)) return a.isFeatured ? -1 : 1;
      return toDate(b.published_date) - toDate(a.published_date);
    });
}
