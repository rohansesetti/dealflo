import { permanentRedirect } from 'next/navigation';

// The guides are listed at /learn, beside the free tools. Each guide keeps its own address under /guides.
export default function Guides() {
  permanentRedirect('/learn');
}
