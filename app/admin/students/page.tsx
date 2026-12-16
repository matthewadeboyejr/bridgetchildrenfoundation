import React from 'react'
import StudentsListClient from '@/components/admin/StudentsListClient'
import { getAdminStudentsList } from '@/app/actions/admin'

export const dynamic = 'force-dynamic'

export default async function AdminStudentsPage() {
  const students = await getAdminStudentsList()
  return <StudentsListClient initialStudents={students} />
}
