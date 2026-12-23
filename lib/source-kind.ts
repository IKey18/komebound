// Second-level domains that only public bodies can register, and the sites of a few of them that
// use an ordinary name (Government of Canada, Taiwan's representative offices, the government of Vietnam, New South Wales transport).
const PUBLIC_BODY =
  /(^|\.)(gov|mil|gov\.[a-z]{2}|go\.[a-z]{2}|gob\.[a-z]{2}|gouv\.[a-z]{2}|govt\.nz|gc\.ca|gv\.at|admin\.ch|europa\.eu|bund\.de|auswaertiges-amt\.de|canada\.ca|roc-taiwan\.org|chinhphu\.vn|transportnsw\.info)$/;

/** `host` without a leading www. */
export const isPublicBody = (host: string): boolean => PUBLIC_BODY.test(host);
