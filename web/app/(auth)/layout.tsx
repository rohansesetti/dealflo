import type { ReactNode } from 'react';
import '../(platform)/platform.css';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <main className="auth">{children}</main>;
}
