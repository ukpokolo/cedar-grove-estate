import type { Metadata } from 'next';
import { Demo } from './demo';

export const metadata: Metadata = {
  title: 'Try the demo | Cedar Grove Estate',
  description: 'Walk through visitor passes and gate check-in with sample data. No account needed.'
};

export default function DemoPage() {
  return <Demo />;
}
