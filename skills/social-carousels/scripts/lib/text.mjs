// The words a reader sees on each slide, read from the built carousel.html (svg art and captions under the
// thumbnails are left out), and the parts of posting.md.
const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&rsquo;': '’', '&lsquo;': '‘', '&ldquo;': '“', '&rdquo;': '”', '&mdash;': '—', '&ndash;': '–', '&hellip;': '…' };
export const unescape = s => s.replace(/&[a-z]+;|&#\d+;/g, m => ENT[m] ?? (m.startsWith('&#') ? String.fromCharCode(Number(m.slice(2, -1))) : m)).replace(/ /g, ' ');

export function slideFragments(html) {
  const body = html.slice(html.indexOf('<div class="board">'), html.indexOf('<div id="out">'));
  return body.split('<div class="slide" data-name="').slice(1).map(s => {
    s = s.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').split('<figcaption')[0];
    return [...s.matchAll(/>([^<>]+)</g)].map(m => unescape(m[1]).trim()).filter(Boolean);
  });
}

// "## Heading" sections of a markdown file, as { heading: text }.
export function sections(md) {
  const out = {};
  let cur = null;
  for (const line of md.split('\n')) {
    const m = line.match(/^##\s+(.*)$/);
    if (m) { cur = m[1].trim(); out[cur] = ''; } else if (cur) out[cur] += line + '\n';
  }
  return out;
}
