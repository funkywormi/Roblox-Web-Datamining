// The app sidebar opens a community tab as `#!/<tab>?view=app` (GRPS-4106).
// The param is in the hash because the redirect from `/communities/{id}` to the
// named URL keeps the hash but drops the regular query.
export const normalizeGroupWebViewAppHash = (hash: string): string =>
  hash.replace(/%3Fview(?:%3D|=)app$/i, '?view=app');

const isGroupWebViewAppUrl = (url: unknown): boolean => {
  if (typeof url !== 'string') {
    return false;
  }

  const normalizedUrl = normalizeGroupWebViewAppHash(url);
  const hashStart = normalizedUrl.indexOf('#');
  if (hashStart === -1) {
    return false;
  }

  const hash = normalizedUrl.slice(hashStart);
  const queryStart = hash.indexOf('?');
  if (queryStart === -1) {
    return false;
  }

  return new URLSearchParams(hash.slice(queryStart + 1)).get('view') === 'app';
};

export default isGroupWebViewAppUrl;
