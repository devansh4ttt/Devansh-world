export interface AppEnv {
  siteUrl: string;
  contactEmail: string;
  enableGlbModel: boolean;
}

export const env: AppEnv = {
  siteUrl: import.meta.env.VITE_SITE_URL || 'https://devansh-world.web0studio.workers.dev',
  contactEmail: import.meta.env.VITE_CONTACT_EMAIL || 'devansh003@yahoo.com',
  enableGlbModel: String(import.meta.env.VITE_ENABLE_GLB_MODEL || 'false') === 'true',
};
