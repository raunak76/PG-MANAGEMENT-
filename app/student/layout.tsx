import { requireStudent } from '@/lib/auth';
import { StudentSidebar } from '@/components/student/StudentSidebar';
import { DashboardLayout } from '@/components/ui/DashboardLayout';

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const student = await requireStudent();

  return (
    <DashboardLayout sidebar={<StudentSidebar studentName={student.name} avatarUrl={student.avatarUrl || ''} />} portalType="student">
      {children}
    </DashboardLayout>
  );
}
