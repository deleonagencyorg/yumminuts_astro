import { cmsClient } from './client';
import { withSiteFilter } from './config';
import { mediaUrl, type CmsMultimedia } from './multimedia';

interface SectionResponse<T> {
  data: T[];
}

async function loadSection<T, R>(endpoint: string, locale: string, map: (item: T) => R): Promise<R[]> {
  try {
    const response = await cmsClient.get<SectionResponse<T>>(
      endpoint,
      withSiteFilter({ languageCode: locale })
    );
    return (response.data ?? []).map(map);
  } catch (error) {
    console.error(`[CMS] Error al obtener ${endpoint}:`, error);
    return [];
  }
}

interface CmsAboutTimelineItem {
  year: string;
  title: string;
  text: string;
  image?: CmsMultimedia | null;
  mobileImage?: CmsMultimedia | null;
  imageUrl?: string;
  mobileImageUrl?: string;
  order?: number;
}

export interface AboutTimelineItemView {
  year: string;
  title: string;
  text: string;
  imageUrl: string;
  mobileImageUrl: string;
  order: number;
}

export function getAboutTimeline(locale: string = 'es'): Promise<AboutTimelineItemView[]> {
  return loadSection<CmsAboutTimelineItem, AboutTimelineItemView>('v1/about-timeline', locale, (item) => ({
    year: item.year || '',
    title: item.title || '',
    text: item.text || '',
    imageUrl: item.imageUrl || mediaUrl(item.image),
    mobileImageUrl: item.mobileImageUrl || mediaUrl(item.mobileImage) || item.imageUrl || mediaUrl(item.image),
    order: item.order ?? 0,
  })).then((items) => items.slice().sort((a, b) => a.order - b.order));
}
