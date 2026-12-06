const BASE_URL = 'https://faculty.daffodilvarsity.edu.bd';

const HONORIFICS = new Set(['dr', 'prof', 'professor', 'engr', 'mr', 'ms', 'mrs', 'miss', 'adv']);
const MD_TOKENS = new Set(['md', 'mohammad', 'muhammad', 'mohammed']);

function decodeHtml(str = '') {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Compute candidate acronyms for a faculty full name.
 * e.g., "Dr. S. M. Aminul Haque" -> ["SMAH"]
 * e.g., "Md. Mahfuzur Rahman" -> ["MMR", "MR"]
 */
export function getCandidateInitials(fullName) {
  const cleaned = fullName.replace(/[.,()]/g, ' ').trim();
  const rawTokens = cleaned.split(/\s+/).filter(Boolean);
  const tokens = rawTokens.filter((t) => !HONORIFICS.has(t.toLowerCase()));
  if (tokens.length === 0) return [];

  const withMd = tokens.map((t) => t[0].toUpperCase()).join('');
  const withoutMdTokens = tokens.filter((t) => !MD_TOKENS.has(t.toLowerCase()));
  const withoutMd = withoutMdTokens.map((t) => t[0].toUpperCase()).join('');

  const set = new Set();
  if (withMd.length >= 2) set.add(withMd);
  if (withoutMd.length >= 2) set.add(withoutMd);
  return [...set];
}

/**
 * Fetch all CSE faculty summary cards across paginated /teachers/cse pages.
 */
export async function fetchFacultyDirectoryList() {
  const allFaculty = [];
  const seenUrls = new Set();

  for (let offset = 0; offset <= 240; offset += 20) {
    const url = offset === 0 ? `${BASE_URL}/teachers/cse.html` : `${BASE_URL}/teachers/cse/${offset}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'RoutineHUB-AdminSync/1.0' },
    });
    if (!res.ok) break;
    const html = await res.text();

    // Match each <li> card containing image, profile link, name, designation
    const cardRegex =
      /<img[^>]+src="([^"]+)"[^>]*>[\s\S]*?<h3[^>]*>\s*<a[^>]+href="(https:\/\/faculty\.daffodilvarsity\.edu\.bd\/profile\/cse\/[^"]+)"[^>]*>([\s\S]*?)<\/a>\s*<\/h3>[\s\S]*?<h4[^>]*>([\s\S]*?)<\/h4>/gi;

    let pageCount = 0;
    let match;
    while ((match = cardRegex.exec(html)) !== null) {
      const photo_url = decodeHtml(match[1]);
      const profile_url = decodeHtml(match[2]);
      const full_name = decodeHtml(match[3].replace(/<[^>]+>/g, ''));
      const designation = decodeHtml(match[4].replace(/<[^>]+>/g, ''));

      if (!seenUrls.has(profile_url) && full_name) {
        seenUrls.add(profile_url);
        allFaculty.push({
          full_name,
          designation,
          photo_url: photo_url.includes('default') ? '' : photo_url,
          profile_url,
        });
        pageCount++;
      }
    }

    if (pageCount === 0) break;
  }

  return allFaculty;
}

/**
 * Fetch verified email & cell-phone from a single faculty profile page.
 */
export async function fetchFacultyContactDetails(profileUrl) {
  try {
    const res = await fetch(profileUrl, {
      headers: { 'User-Agent': 'RoutineHUB-AdminSync/1.0' },
    });
    if (!res.ok) return { email: '', phone: '' };
    const html = await res.text();

    const extractRow = (label) => {
      const re = new RegExp(
        `<div[^>]*class="profile-row-left"[^>]*>\\s*${label}\\s*<\\/div>\\s*<div[^>]*class="profile-row-right"[^>]*>([\\s\\S]*?)<\\/div>`,
        'i'
      );
      const m = html.match(re);
      if (!m) return '';
      return decodeHtml(m[1].replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ''));
    };

    const rawEmail = extractRow('E-mail');
    // Prefer the .cse@ email if multiple comma-separated emails exist
    const emailParts = rawEmail
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const preferredEmail =
      emailParts.find((e) => e.toLowerCase().includes('.cse@')) || emailParts[0] || '';

    const cellPhone = extractRow('Cell-Phone');
    const officePhone = extractRow('Phone');
    const phone = cellPhone || officePhone || '';

    return { email: preferredEmail, phone };
  } catch {
    return { email: '', phone: '' };
  }
}

/**
 * Strict 1-to-1 matcher:
 * Only returns a match when EXACTLY ONE faculty member in the directory maps to that initial.
 */
export async function findStrictOneToOneMatches(teacherRows, nonCseInitials = new Set()) {
  const directory = await fetchFacultyDirectoryList();

  // Build map: acronym -> [faculty]
  const acronymMap = new Map();
  for (const fac of directory) {
    const candidates = getCandidateInitials(fac.full_name);
    for (const code of candidates) {
      if (!acronymMap.has(code)) acronymMap.set(code, []);
      acronymMap.get(code).push(fac);
    }
  }

  const oneToOne = [];
  const ambiguous = [];
  const unmatched = [];

  for (const t of teacherRows) {
    const init = t.initial.toUpperCase();
    // Skip non-standard / new-teacher / external codes or initials teaching non-CSE courses (like ACT/MAT/PHY/ENG)
    if (/^(NT-|EEE)/.test(init) || nonCseInitials.has(init)) {
      unmatched.push(init);
      continue;
    }

    const hits = acronymMap.get(init) || [];
    if (hits.length === 1) {
      oneToOne.push({
        initial: init,
        alreadyPopulated: Boolean(t.full_name || t.email || t.phone),
        candidate: hits[0],
      });
    } else if (hits.length > 1) {
      if (!t.full_name && !t.email && !t.phone) {
        ambiguous.push({
          initial: init,
          candidates: hits.map((h) => ({
            full_name: h.full_name,
            designation: h.designation,
            photo_url: h.photo_url,
            profile_url: h.profile_url,
          })),
        });
      }
    } else {
      unmatched.push(init);
    }
  }

  // Fetch verified email & cell-phone in parallel batches of 10 ONLY for 1-to-1 matches that aren't populated yet
  const toFetch = oneToOne.filter((m) => !m.alreadyPopulated);
  for (let i = 0; i < toFetch.length; i += 10) {
    const chunk = toFetch.slice(i, i + 10);
    await Promise.all(
      chunk.map(async (item) => {
        const contact = await fetchFacultyContactDetails(item.candidate.profile_url);
        item.candidate.email = contact.email;
        item.candidate.phone = contact.phone;
      })
    );
  }

  return {
    directoryCount: directory.length,
    oneToOne: toFetch,
    alreadyPopulatedCount: oneToOne.length - toFetch.length,
    ambiguous,
    unmatched,
  };
}
