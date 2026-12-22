import { TabStack } from '@/components/tab-stack';

/** The search screen draws its own title over the hero image; reports get the usual header. */
export default function SearchLayout() {
  return <TabStack title="Vehiclepedia" largeTitle={false} showHeader={false} />;
}
