'use client';

import React from 'react';
import {
  Globe2,
  Orbit,
  ScanSearch,
  Server,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
  Wallet,
} from 'lucide-react';
import type { PortalSpec } from '@/lib/portal-ecosystem';

export default function PortalIcon({
  iconKey,
  className = 'h-5 w-5',
  style,
}: {
  iconKey: PortalSpec['iconKey'];
  className?: string;
  style?: React.CSSProperties;
}) {
  switch (iconKey) {
    case 'wallet':
      return <Wallet className={className} style={style} aria-hidden="true" />;
    case 'globe':
      return <Globe2 className={className} style={style} aria-hidden="true" />;
    case 'scan':
      return <ScanSearch className={className} style={style} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} style={style} aria-hidden="true" />;
    case 'orbit':
      return <Orbit className={className} style={style} aria-hidden="true" />;
    case 'store':
      return <Store className={className} style={style} aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className={className} style={style} aria-hidden="true" />;
    case 'server':
      return <Server className={className} style={style} aria-hidden="true" />;
    case 'users':
      return <Users className={className} style={style} aria-hidden="true" />;
  }
}
