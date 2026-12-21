// Second-level domains that only public bodies can register.
const PUBLIC_BODY =
  /(^|\.)(gov|mil|gov\.[a-z]{2}|go\.[a-z]{2}|gob\.[a-z]{2}|gouv\.[a-z]{2}|govt\.nz|gc\.ca|gv\.at|admin\.ch|europa\.eu|bund\.de|auswaertiges-amt\.de)$/;

/** `host` without a leading www. */
export const isPublicBody = (host: string): boolean => PUBLIC_BODY.test(host);
