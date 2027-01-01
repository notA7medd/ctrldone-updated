import { SITE, NAV } from './site';
import { alternateNames, origin } from './domain.mjs';
import { sequence, stories, servicePath } from '../data/stories.js';
import { projects } from '../data/work.js';

const pages: Record<string, [string, string]> = {
  '/':          ['Web Design & Cybersecurity Agency', 'Web design. AI automation. Marketing. Cybersecurity. A cursor presses an orange CTRL key.'],
  '/services/': ['Web Development, Cybersecurity, SEO & AI Services', 'One order. Six services.'],
  '/work/':     ['Ecommerce, AI & Web Security Examples', 'Inside the work.'],
  '/about/':    ['About the Studio', 'Hello from Cairo.'],
  '/contact/':  ['Contact Us for a Project Quote', 'Tell us about your project.'],
};
const absolute = (path: string) => new URL(path, origin).href;
const home = absolute('/');
const orgID = home + '#organization';
const websiteID = home + '#website';
const serviceURL = (s: typeof stories[number]) => absolute(servicePath(s));
for (const s of stories) pages[servicePath(s)] = [s.title, s.headline];
const ref = (id: string) => ({ '@id': id });

// Language-neutral identifiers refer to the disciplines, never to the agency
// or its clients. Each label names an existing service on the page.
const topics: Record<string, [string, string, string][]> = {
  web: [['Web design', 'تصميم المواقع', 'Q190637'], ['Web development', 'تطوير المواقع', 'Q386275']],
  seo: [['Digital marketing', 'التسويق الرقمي', 'Q1323528'], ['Search engine optimization', 'تحسين محركات البحث', 'Q180711']],
  security: [['Cybersecurity', 'الأمن السيبراني', 'Q3510521'], ['Role-based access control', 'التحكم في الوصول حسب الدور', 'Q1702839']],
  ai: [['Artificial intelligence', 'الذكاء الاصطناعي', 'Q11660']],
  data: [['Data analysis', 'تحليل البيانات', 'Q1988917']],
  network: [['Cloud computing', 'الحوسبة السحابية', 'Q483639'], ['Computer networks', 'شبكات الحاسوب', 'Q1301371']],
};
function serviceNode(s: typeof stories[number], detailed: boolean) {
  const url = serviceURL(s);
  return {
    '@type': 'Service', '@id': url, url, name: s.title, provider: ref(orgID),
    description: detailed ? s.detail : s.sub,
    category: topics[s.id].map(([name, ar, id]) => ({
      '@type': 'DefinedTerm', name, alternateName: { '@language': 'ar', '@value': ar },
      sameAs: 'https://www.wikidata.org/entity/' + id,
    })),
  };
}

export function pageMeta(path: string, title: string | undefined, description: string, noindex: boolean) {
  const route = path.replace(/index\.html$/, '').replace(/\/?$/, '/');
  const canonical = absolute(route);
  const [headline, cardText] = pages[route] ?? [title || SITE.name, pages['/'][1]];
  const fullTitle = pages[route] ? SITE.name + ' | ' + headline : headline + ' | ' + SITE.name;
  const slug = pages[route] ? route.split('/')[1] || 'home' : 'home';
  const card = absolute(slug === 'home' ? '/social/ctrldone-ctrl-eb39fa262e.jpg' : '/social/' + slug + '.png');
  const cardType = card.endsWith('.jpg') ? 'image/jpeg' : 'image/png';
  // The home card has room for a wider selection of services.
  const shareTitle = route === '/' ? SITE.name + ' | Web Design, AI Automation, Marketing & Cybersecurity' : fullTitle;
  const shareDescription = route === '/'
    ? 'ctrldone builds websites, automates bookings and protects customer data. We run ad campaigns, build analytics dashboards and connect branches to the cloud.'
    : description;
  const cardAlt = SITE.name + ' — ' + cardText;
  if (noindex) return { fullTitle, canonical, card, cardType, cardAlt, shareTitle, shareDescription, graph: null };

  const service = stories.find(s => servicePath(s) === route);
  const isHome = route === '/';
  const isServices = route === '/services/';
  const org = {
    '@type': 'Organization', '@id': orgID, name: SITE.name, alternateName: alternateNames,
    url: home, description: SITE.description,
    logo: { '@type': 'ImageObject', url: absolute('/logo-512.png'), width: 512, height: 512 },
    address: { '@type': 'PostalAddress', addressLocality: 'Cairo', addressCountry: 'EG' },
    contactPoint: {
      '@type': 'ContactPoint', contactType: 'Project enquiries',
      url: 'https://wa.me/' + SITE.whatsapp, availableLanguage: ['English', 'Arabic'],
      ...(SITE.email ? { email: SITE.email } : {}),
    },
    ...(isHome || isServices ? { makesOffer: stories.map(s => ({
      '@type': 'Offer', itemOffered: ref(serviceURL(s)),
    })) } : {}),
  };
  const web = {
    '@type': 'WebSite', '@id': websiteID, name: SITE.name, alternateName: alternateNames,
    url: home, publisher: ref(orgID), inLanguage: 'en',
  };
  const pageTypes: Record<string, string> = {
    '/about/': 'AboutPage', '/contact/': 'ContactPage', '/work/': 'CollectionPage',
    '/services/': 'CollectionPage',
  };
  const page: Record<string, unknown> = {
    '@type': pageTypes[route] || 'WebPage', '@id': canonical + '#webpage',
    url: canonical, name: fullTitle, description, isPartOf: ref(websiteID),
    inLanguage: 'en', publisher: ref(orgID),
  };
  const graph: unknown[] = [org, web, page];
  if (isHome || route === '/about/' || route === '/contact/') {
    page.about = ref(orgID);
    page.mainEntity = ref(orgID);
  }
  if (!isHome) {
    const crumbs = [{ name: 'Home', item: home }];
    if (route.startsWith('/work/') && route !== '/work/') crumbs.push({ name: 'Work', item: absolute('/work/') });
    if (service) crumbs.push({ name: 'Services', item: absolute('/services/') });
    const label = NAV.find(x => x.href === route)?.label || title || headline;
    crumbs.push({ name: label, item: canonical });
    const id = canonical + '#breadcrumbs';
    page.breadcrumb = ref(id);
    graph.push({ '@type': 'BreadcrumbList', '@id': id, itemListElement: crumbs.map((c, i) =>
      ({ '@type': 'ListItem', position: i + 1, ...c })) });
  }
  if (service) {
    graph.push(serviceNode(service, true));
    page.mainEntity = ref(serviceURL(service));
  }
  if (isHome || isServices) {
    graph.push(...(isServices ? sequence : stories).map(s => serviceNode(s, isServices)));
    if (isServices) page.mainEntity = {
      '@type': 'ItemList', numberOfItems: sequence.length,
      itemListElement: sequence.map((s, i) => ({
        '@type': 'ListItem', position: i + 1, item: ref(serviceURL(s)),
      })),
    };
  }
  if (route === '/work/') {
    // Link to the examples as shown. These aren't customer endorsements.
    page.mainEntity = {
      '@type': 'ItemList', numberOfItems: projects.length,
      itemListElement: projects.map((p, i) => ({
        '@type': 'ListItem', position: i + 1, name: p.name, url: canonical + '#' + p.id,
      })),
    };
  }
  return { fullTitle, canonical, card, cardType, cardAlt, shareTitle, shareDescription, graph: { '@context': 'https://schema.org', '@graph': graph } };
}
