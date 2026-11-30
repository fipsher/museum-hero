// Loads more photos for a museum live from its Wikimedia Commons category, page by page.
const API = 'https://commons.wikimedia.org/w/api.php';
const PAGE = 8;
const strip = (html = '') => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const fileOf = (page) => decodeURIComponent(page.split('/wiki/')[1] ?? '').replace(/_/g, ' ');

/**
 * @param {string} category  Commons category name (without "Category:")
 * @param {object|null} cont  continuation token from the previous call (null for the first page)
 * @param {Set<string>} skip  file titles ("File:…") already shown or excluded
 * @returns {Promise<{ photos: object[], cont: object|null }>}  cont is null when there is nothing more
 */
export async function loadCategoryPhotos(category, cont, skip) {
  const params = new URLSearchParams({
    action: 'query', format: 'json', origin: '*',
    generator: 'categorymembers', gcmtitle: `Category:${category}`, gcmtype: 'file', gcmlimit: String(PAGE),
    prop: 'imageinfo', iiprop: 'url|extmetadata|mime', iiurlwidth: '900',
    iiextmetadatafilter: 'Artist|LicenseShortName',
    ...(cont ?? { continue: '' }),
  });
  const res = await fetch(`${API}?${params}`);
  if (!res.ok) throw new Error(`Commons ${res.status}`);
  const data = await res.json();
  const pages = Object.values(data.query?.pages ?? {}).sort((a, b) => a.title.localeCompare(b.title));
  const photos = pages
    .filter((p) => !skip.has(p.title))
    .map((p) => ({ title: p.title, ii: p.imageinfo?.[0] }))
    .filter(({ ii }) => ii?.thumburl && /^image\/(jpeg|png|webp)$/.test(ii.mime))
    .map(({ ii }) => ({
      src: ii.thumburl,
      width: ii.thumbwidth,
      height: ii.thumbheight,
      page: ii.descriptionurl,
      author: strip(ii.extmetadata?.Artist?.value) || 'Unknown author',
      license: strip(ii.extmetadata?.LicenseShortName?.value) || 'see source',
    }));
  // The generator only continues while there are more files in the category.
  const next = data.continue?.gcmcontinue ? { continue: data.continue.continue, gcmcontinue: data.continue.gcmcontinue } : null;
  return { photos, cont: next };
}

export const fileTitleOf = (page) => fileOf(page);
