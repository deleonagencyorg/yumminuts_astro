import { cmsClient } from './client';
import { belongsToCurrentBrand, withBrandFilter, withSiteFilter } from './config';

interface CmsNewsBrand {
  id: string;
  name: string;
  slug: string;
}

interface CmsNewsRaw {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  image?: string;
  imageMobile?: string;
  previewImage?: string;
  gallery?: string[];
  galleryMobile?: string[];
  content?: string;
  excerpt?: string;
  category?: string;
  tags?: string[];
  author?: string;
  publishedAt?: string | null;
  isPublished: boolean;
  isFeatured: boolean;
  languageCode: string;
  brands?: CmsNewsBrand[];
  createdAt: string;
}

interface NewsListResponse {
  data: CmsNewsRaw[];
  pagination?: {
    pageCount?: number;
  };
}

export interface NewsItem {
  id: string;
  slug: string;
  title: string;
  content: string;
  excerpt: string;
  image: string;
  imageMobile: string;
  previewImage: string;
  gallery: string[];
  galleryMobile: string[];
  author: string;
  published_date: string;
  isFeatured: boolean;
  category: string;
}

function mapNews(item: CmsNewsRaw): NewsItem {
  return {
    id: item.id,
    slug: item.slug || item.id,
    title: item.title,
    content: item.content || '',
    excerpt: item.excerpt || '',
    image: item.image || '',
    imageMobile: item.imageMobile || item.image || '',
    previewImage: item.previewImage?.trim() || '',
    gallery: item.gallery ?? [],
    galleryMobile: item.galleryMobile ?? [],
    author: item.author || '',
    published_date: item.publishedAt || item.createdAt,
    isFeatured: item.isFeatured,
    category: item.category || '',
  };
}

export async function getAllNews(locale: string = 'es'): Promise<NewsItem[]> {
  try {
    const query = (page: number) =>
      withSiteFilter(
        withBrandFilter({
          page,
          pageSize: 100,
          languageCode: locale,
          isPublished: true,
        })
      );

    const first = await cmsClient.get<NewsListResponse>('v1/news', query(1));
    const raw = [...(first.data ?? [])];
    const pageCount = first.pagination?.pageCount ?? 1;

    for (let page = 2; page <= pageCount; page += 1) {
      const next = await cmsClient.get<NewsListResponse>('v1/news', query(page));
      raw.push(...(next.data ?? []));
    }

    const news = raw
      .filter((item) => item.isPublished !== false)
      .filter((item) => belongsToCurrentBrand(item.brands))
      .map(mapNews);

    console.log(`[CMS] Noticias recibidas: ${news.length} (${locale})`);
    return news;
  } catch (error) {
    console.error('[CMS] Error al obtener noticias:', error);
    return [];
  }
}

export async function getNewsBySlug(slug: string, locale: string = 'es'): Promise<NewsItem | null> {
  const news = await getAllNews(locale);
  return news.find((item) => item.slug === slug) ?? null;
}
