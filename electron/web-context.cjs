const dns = require('node:dns/promises');
const net = require('node:net');

function publicAddress(address) {
  if (net.isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 || a >= 224 || a === 100 && b >= 64 && b <= 127);
  }
  return net.isIP(address) === 6 && /^2[0-9a-f]{3}:/i.test(address);
}

async function importJob(input, { fetcher = fetch, lookup = dns.lookup } = {}) {
  let url;
  try { url = new URL(input); } catch { throw new Error('Enter a complete public job-post URL.'); }
  for (let attempt = 0; attempt < 4; attempt++) {
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port && !['80', '443'].includes(url.port)) throw new Error('Use a public HTTP or HTTPS job-post URL without a custom port.');
    const hostname = url.hostname.replace(/^\[|\]$/g, '');
    if (/^(localhost|.*\.(local|internal|localhost))$/i.test(hostname)) throw new Error('Use a public job-post website.');
    const addresses = net.isIP(hostname) ? [{ address: hostname }] : await lookup(hostname, { all: true });
    if (!addresses.length || addresses.some(item => !publicAddress(item.address))) throw new Error('Private and local network URLs cannot be imported.');
    const response = await fetcher(url, { redirect: 'manual', headers: { Accept: 'text/html,text/plain' }, signal: AbortSignal.timeout(15000) });
    if (response.status >= 300 && response.status < 400 && response.headers.get('location')) { url = new URL(response.headers.get('location'), url); continue; }
    if (!response.ok) throw new Error(`The website returned HTTP ${response.status}. Paste the job description instead.`);
    if (!/text\/(html|plain)/i.test(response.headers.get('content-type') || '')) throw new Error('This link is not a readable job page. Paste its text instead.');
    if (Number(response.headers.get('content-length') || 0) > 2000000) throw new Error('The job page is too large. Paste its relevant text instead.');
    let size = 0; const chunks = [];
    for await (const chunk of response.body) { size += chunk.length; if (size > 2000000) throw new Error('The job page is too large. Paste its relevant text instead.'); chunks.push(Buffer.from(chunk)); }
    const html = Buffer.concat(chunks).toString('utf8');
    const decode = text => text.replace(/&(?:amp|lt|gt|quot|apos|nbsp);/g, value => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&nbsp;': ' ' })[value]).replace(/&#(x[\da-f]+|\d+);/gi, (_, number) => { const code = number[0].toLowerCase() === 'x' ? parseInt(number.slice(1), 16) : Number(number); return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''; });
    const title = decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] || url.hostname).replace(/<[^>]+>/g, '').trim().slice(0, 250);
    const text = decode(html.replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<\/(?:p|h\d|li|section|article|div)>|<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ' ')).replace(/[ \t]+/g, ' ').replace(/\n\s*\n/g, '\n\n').trim();
    if (text.length < 100) throw new Error('The page has too little readable text. Paste the job description instead.');
    return { url: url.href, title, text: text.slice(0, 60000), truncated: text.length > 60000 };
  }
  throw new Error('The website redirected too many times. Paste the job description instead.');
}

module.exports = { importJob, publicAddress };
