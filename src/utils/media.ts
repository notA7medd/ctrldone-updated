// Resolve CMS uploads against Astro's deploy base while keeping external URLs intact.
export function mediaUrl(value: string) {
  const base = import.meta.env.BASE_URL;
  if (/^(?:https?:|data:|blob:|\/\/)/i.test(value)) return value;
  if (value.startsWith(base)) return value;
  const normalized = value.replace(/^\/?(?:Portfolio_Website_v2\/|Portfolio_Website\/)?(?:public\/)?/, '');
  return base + normalized;
}
