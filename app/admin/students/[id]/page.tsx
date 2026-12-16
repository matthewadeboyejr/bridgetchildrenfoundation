import React from 'react'
import Link from 'next/link'
import StudentDetailClient from '@/components/admin/StudentDetailClient'
import { getAdminStudentDetail } from '@/app/actions/admin'

export const dynamic = 'force-dynamic'

export default async function StudentProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const detail = await getAdminStudentDetail(id)

  if (!detail) {
    return (
      <div className="p-20 text-center space-y-4">
        <p className="font-black text-red-500 uppercase tracking-widest">Student Not Found</p>
        <Link
          href="/admin/students"
          className="inline-block px-6 py-3 bg-primary-800 text-white rounded-xl text-xs font-black uppercase tracking-widest"
        >
          Back to Student Database
        </Link>
      </div>
    )
  }

  return <StudentDetailClient studentId={id} initialData={detail} />
}
