// Old public URLs remain valid; private tailoring configurations stay in variants/config.mjs.
import path from 'node:path';
export const archivedVariantIds = Object.freeze([
  "capgemini-engineering",
  "celfocus",
  "create-it",
  "gmv",
  "noesis",
  "opensoft",
  "premium-minds"
]);
export const archivedRoutes = Object.freeze({
  "datadog-software-engineer/index.html": "home/index.html",
  "general-it-software/index.html": "home/index.html",
  "general-it-software/resume/index.html": "resume-site-only/index.html",
  "general-it-software/resume/resume-site-only/index.html": "resume-site-only/index.html",
  "guestcentric-web-designer/index.html": "home/index.html",
  "guestcentric-web-designer/resume/index.html": "resume-site-only/index.html",
  "guestcentric-web-designer/resume/resume-site-only/index.html": "resume-site-only/index.html",
  "laranjazen-589420303/index.html": "home/index.html",
  "programador-software-crm-salesforce/index.html": "home/index.html",
  "resume-datadog/index.html": "resume-site-only/index.html",
  "resume/variants/capgemini-engineering/index.html": "resume-site-only/index.html",
  "resume/variants/celfocus/index.html": "resume-site-only/index.html",
  "resume/variants/create-it/index.html": "resume-site-only/index.html",
  "resume/variants/gmv/index.html": "resume-site-only/index.html",
  "resume/variants/noesis/index.html": "resume-site-only/index.html",
  "resume/variants/opensoft/index.html": "resume-site-only/index.html",
  "resume/variants/premium-minds/index.html": "resume-site-only/index.html",
  "rumos-web-developer-lisboa/index.html": "home/index.html",
  "rumos-web-developer-lisboa/resume/index.html": "resume-site-only/index.html",
  "rumos-web-developer-lisboa/resume/resume-site-only/index.html": "resume-site-only/index.html",
  "slb-ui-b1fae1/index.html": "home/index.html",
  "slb-ui-b1fae1/resume/index.html": "resume-site-only/index.html",
  "ytech-fullstack-java-react/index.html": "home/index.html",
  "ytech-fullstack-java-react/resume/index.html": "resume-site-only/index.html"
});
export const activeVariantIds = variants => Object.keys(variants).filter(id => !archivedVariantIds.includes(id));
export function redirectPage(source, target) {
  const href = path.posix.relative(path.posix.dirname(source), target);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta http-equiv="refresh" content="0; url=${href}">
<title>Portfolio | Page moved</title>
</head><body><main><h1>This page has moved.</h1>
<p>Continue to the current professional profile.</p>
<p lang="pt-PT">Esta página foi movida. Consulta o perfil profissional atualizado.</p>
<p><a href="${href}">Continue / Continuar</a></p>
</main></body></html>
`;
}
