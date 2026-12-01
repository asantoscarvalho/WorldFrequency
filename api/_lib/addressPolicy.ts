// Pastas e arquivos com "_" dentro de api/ não viram rotas na Vercel.
import { BlockList, isIP } from 'node:net';

// Faixas que não podem ser acessadas pelo servidor (proteção contra SSRF):
// rede local, loopback, link-local, metadados de nuvem (169.254.169.254),
// faixas reservadas, de documentação e multicast.
const BLOCKED_IPV4: readonly [string, number][] = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];

const BLOCKED_IPV6: readonly [string, number][] = [
  ['::', 128],
  ['::1', 128],
  ['64:ff9b::', 96],
  ['100::', 64],
  ['2001::', 32],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
];

const blockList = new BlockList();
for (const [network, prefix] of BLOCKED_IPV4) {
  blockList.addSubnet(network, prefix, 'ipv4');
}
for (const [network, prefix] of BLOCKED_IPV6) {
  blockList.addSubnet(network, prefix, 'ipv6');
}

// IPv4 escrito dentro de IPv6 (::ffff:127.0.0.1 ou ::ffff:7f00:1).
const IPV4_MAPPED = /^::ffff:(?:0:)?(.+)$/i;

export function isBlockedAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) {
    return blockList.check(address, 'ipv4');
  }
  if (version === 6) {
    const mapped = IPV4_MAPPED.exec(address)?.[1];
    if (mapped !== undefined) {
      return isBlockedAddress(toIpv4(mapped));
    }
    return blockList.check(address, 'ipv6');
  }
  return true; // Não é um IP: bloqueia por segurança.
}

// "7f00:1" -> "127.0.0.1"; "127.0.0.1" fica como está.
function toIpv4(mapped: string): string {
  if (isIP(mapped) === 4) {
    return mapped;
  }
  const [high = '', low = ''] = mapped.split(':');
  const value = (parseInt(high, 16) << 16) | parseInt(low, 16);
  return [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join('.');
}
