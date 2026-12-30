export const OFFICIAL_SOURCE_AUTHORITIES = [
  { hostname: 'legislatie.just.ro', allowSubdomains: false, authority: 'Portal Legislativ' },
  { hostname: 'monitoruloficial.ro', allowSubdomains: true, authority: 'Monitorul Oficial' },
  { hostname: 'mdlpa.ro', allowSubdomains: true, authority: 'MDLPA' },
  { hostname: 'iscir.ro', allowSubdomains: true, authority: 'ISCIR' },
  { hostname: 'anre.ro', allowSubdomains: true, authority: 'ANRE' },
  { hostname: 'igsu.ro', allowSubdomains: true, authority: 'IGSU' },
  { hostname: 'asro.ro', allowSubdomains: true, authority: 'ASRO' },
  { hostname: 'mmediu.ro', allowSubdomains: true, authority: 'Ministerul Mediului' },
  { hostname: 'anap.gov.ro', allowSubdomains: true, authority: 'ANAP' },
  { hostname: 'isc.gov.ro', allowSubdomains: true, authority: 'ISC' },
]

export function classifyAuthority(url) {
  let hostname
  try {
    hostname = new URL(url).hostname.toLowerCase()
  } catch {
    return 'other'
  }

  for (const entry of OFFICIAL_SOURCE_AUTHORITIES) {
    if (hostname === entry.hostname) return entry.authority
    if (entry.allowSubdomains && hostname.endsWith(`.${entry.hostname}`)) return entry.authority
  }

  return 'other'
}

export function isOfficialSourceUrl(url) {
  return classifyAuthority(url) !== 'other'
}
