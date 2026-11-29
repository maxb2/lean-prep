// Install, offline use and Wake Lock need HTTPS. Also keeps history in one origin.
if (location.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(location.hostname)) {
  location.replace(location.href.replace(/^http:/, 'https:'));
}
