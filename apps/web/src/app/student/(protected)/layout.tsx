import { ProtectedRoute } from '@/components/common/ProtectedRoute';

export default function StudentProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedRoute allowedRoles={['student']}>{children}</ProtectedRoute>;
}
