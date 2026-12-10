// Development entry point. The public builder serializes this projection
// as a self-contained module; the CV source is never copied to the release.
import { profile as source, localize } from './base.mjs';

const projectFields = [
  'name', 'repo', 'demo', 'demoLabel', 'review', 'image', 'alt',
  'stack', 'contribution', 'features', 'status', 'short'
];

export const profile = {
  projects: Object.fromEntries(Object.entries(source.projects).map(([id, project]) => [
    id,
    Object.fromEntries(projectFields.filter(key => Object.hasOwn(project, key))
      .map(key => [key, project[key]]))
  ])),
  training: { expected: source.training.expected }
};

export { localize };
