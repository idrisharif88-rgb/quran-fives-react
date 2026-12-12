import { BlockList, isIP } from 'node:net';

// عنوان الزائر الحقيقي. الخادم خلف nginx (يضع X-Real-IP = من اتصل به) وخلفه Cloudflare.
// ترويسة CF-Connecting-IP يكتبها أيّ أحد، فلا تُصدَّق إلا إن جاء الاتصال من Cloudflare نفسها؛
// وإلا تجاوز من يصل إلى الخادم مباشرة حدَّ المحاولات لكل عنوان بعنوان مزيّف في كل طلب.
// النطاقات من https://www.cloudflare.com/ips (2026-12-12) — حدّثها إن غيّرتها Cloudflare.
const CLOUDFLARE_V4 = [
  '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22',
  '141.101.64.0/18', '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20',
  '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13',
  '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
];
const CLOUDFLARE_V6 = [
  '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32',
  '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
];

const cloudflare = new BlockList();
for (const cidr of CLOUDFLARE_V4) { const [net, bits] = cidr.split('/'); cloudflare.addSubnet(net, Number(bits), 'ipv4'); }
for (const cidr of CLOUDFLARE_V6) { const [net, bits] = cidr.split('/'); cloudflare.addSubnet(net, Number(bits), 'ipv6'); }

const unmap = ip => (ip?.startsWith('::ffff:') && isIP(ip.slice(7)) === 4 ? ip.slice(7) : ip);

export function isCloudflare(ip) {
  const clean = unmap(ip);
  const family = isIP(clean);
  return family !== 0 && cloudflare.check(clean, family === 4 ? 'ipv4' : 'ipv6');
}

const isLoopback = ip => ['127.0.0.1', '::1'].includes(unmap(ip));

export function clientIp(req) {
  const cf = req.get('CF-Connecting-IP');
  // X-Real-IP يُصدَّق من nginx وحده (اتصال من الجهاز نفسه)
  const peer = isLoopback(req.socket?.remoteAddress) ? req.get('X-Real-IP') : null;
  if (peer && isIP(unmap(peer))) {
    return cf && isIP(cf) && isCloudflare(peer) ? cf : unmap(peer);
  }
  // nginx لا يرسل X-Real-IP: السلوك القديم كما هو، كي لا يتشارك كل الزوار عنواناً واحداً فيُقفَلوا معاً
  return cf || req.ip || 'unknown';
}
