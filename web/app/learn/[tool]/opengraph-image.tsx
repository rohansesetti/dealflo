import { ogImage, ogSize } from '@/lib/og';
import { TOOLS, toolById } from '@/lib/tools';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'A free tool from Dealflo';
export const generateStaticParams = () => TOOLS.filter((t) => t.href.startsWith('/learn/')).map((t) => ({ tool: t.id }));
export default async function Image({ params }: { params: Promise<{ tool: string }> }) {
  const t = toolById((await params).tool);
  return ogImage(t?.title ?? 'Free tools', `Free ${t?.kind.toLowerCase() ?? 'tool'} from Dealflo`);
}
