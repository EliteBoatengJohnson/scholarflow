import { notFound } from "next/navigation";
import { StudentProfileView } from "@/components/students/StudentProfileView";
import { api } from "@/lib/api";

interface StudentProfilePageProps {
  params: Promise<{ tenant: string; id: string }>;
}

export default async function StudentProfilePage({
  params,
}: StudentProfilePageProps) {
  const { tenant: slug, id } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const student = await api.students.getStudentById(activeTenant.id, id);
  if (!student) {
    notFound();
  }

  const [allAttendance, allInvoices] = await Promise.all([
    api.attendance.listAttendance(activeTenant.id),
    api.fees.listFeeInvoices(activeTenant.id),
  ]);

  const studentAttendance = allAttendance.filter(
    (rec) => rec.studentId === student.id
  );
  const studentInvoices = allInvoices.filter(
    (inv) => inv.studentId === student.id
  );

  return (
    <StudentProfileView
      initialStudent={student}
      initialAttendance={studentAttendance}
      initialInvoices={studentInvoices}
    />
  );
}
