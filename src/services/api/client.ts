// src/services/api/client.ts
import { cmsConfig } from './config';

const CMS_URL = cmsConfig.url;
const CMS_TOKEN = cmsConfig.token;
// Clave del ambiente del CMS (p. ej. "staging"). Sin ella, el API responde con producción.
const CMS_ENVIRONMENT = (import.meta.env.PUBLIC_CMS_ENVIRONMENT as string | undefined)?.trim();

if (!CMS_URL || !CMS_TOKEN) {
  console.warn('Faltan PUBLIC_CMS_URL o PUBLIC_CMS_TOKEN');
}

export const cmsClient = {
  async get<T>(endpoint: string, params: Record<string, string | number | boolean> = {}): Promise<T> {
    const baseUrl = CMS_URL.endsWith('/') ? CMS_URL : `${CMS_URL}/`;
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;

    const fullBase = `${baseUrl}${cleanEndpoint}`;

    console.log('CMS URL final:', fullBase);      
    console.log(' Endpoint recibido:', endpoint);

    const url = new URL(fullBase);

    // Añadimos parámetros
    const searchParams = new URLSearchParams(
      Object.entries(params)
        .filter(([, value]) => value != null)
        .map(([key, value]) => [key, String(value)])
    );

    url.search = searchParams.toString();

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${CMS_TOKEN}`,
        'Content-Type': 'application/json',
        // El API exige el sitio en toda petición que nombra un ambiente.
        ...(CMS_ENVIRONMENT
          ? {
              'X-CMS-Environment': CMS_ENVIRONMENT,
              ...(cmsConfig.siteId ? { 'X-CMS-Site': cmsConfig.siteId } : {}),
            }
          : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`CMS Error ${response.status}: ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  },
};