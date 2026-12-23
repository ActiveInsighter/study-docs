'use client';

import { staticTree } from '@/lib/static-tree';

import { DocsLayout, type DocsLayoutProps } from 'fumadocs-ui/layouts/spacious';

// Spacious layout (the one fumadocs.dev uses): `root: true` folders become the
// sidebar tab dropdown.
export function StudyDocsLayout({ tree, ...props }: Omit<DocsLayoutProps, 'tree'> & {
  tree?: DocsLayoutProps['tree'];
}) {
  const navigation = tree ?? staticTree;
  if (!navigation) throw new Error('Missing documentation sidebar');
  return <DocsLayout {...props} tree={navigation} sidebar={{ defaultOpenLevel: 0 }} />;
}
