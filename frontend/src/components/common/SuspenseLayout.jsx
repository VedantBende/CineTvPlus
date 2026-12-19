import { Suspense } from 'react';
import PageSkeleton from '../ui/PageSkeleton';

export default function SuspenseLayout({ children }) {
  return <Suspense fallback={<PageSkeleton type="home" />}>{children}</Suspense>;
}
