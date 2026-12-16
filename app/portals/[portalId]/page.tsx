import { notFound } from 'next/navigation';
import { PORTAL_SPECS, getPortalSpec } from '@/lib/portal-ecosystem';
import PortalWorkspaceClient from '@/components/portals/PortalWorkspaceClient';

export function generateStaticParams() {
  return PORTAL_SPECS.map((portal) => ({ portalId: portal.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ portalId: string }>;
}) {
  const { portalId } = await params;
  const portal = getPortalSpec(portalId);
  if (!portal) {
    return { title: 'Portal Not Found | Foresight-Paths' };
  }
  return {
    title: `${portal.nameEn} | ${portal.nameAr} — Foresight-Paths`,
    description: portal.taglineEn,
  };
}

export default async function PortalDetailPage({
  params,
}: {
  params: Promise<{ portalId: string }>;
}) {
  const { portalId } = await params;
  const portal = getPortalSpec(portalId);
  if (!portal) {
    notFound();
  }

  return <PortalWorkspaceClient portal={portal} />;
}
