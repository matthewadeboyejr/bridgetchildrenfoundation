import React from 'react'
import { 
  Sparkles, 
  Activity, 
  Search, 
  Zap, 
  Users, 
  Mail, 
  CheckCircle2, 
  GraduationCap, 
  TrendingUp, 
  FileText, 
  ShieldCheck, 
  Info,
  DollarSign,
  Wallet,
  User,
  LayoutDashboard,
  Building2
} from 'lucide-react'

// Unified 10-step master tour for Students
export const studentMasterTour = [
  // Steps 1-4: Dashboard
  { target: '#tour-welcome', title: 'Welcome, Scholar!', content: 'This is your central command center. Track your scholarship status and stay updated here.', icon: <Sparkles size={20} />, position: 'bottom' as const },
  { target: '#tour-financials', title: 'Financial Status', content: 'Monitor your stipend standing and last disbursement details at a glance.', icon: <DollarSign size={20} />, position: 'bottom' as const },
  { target: '#tour-academic', title: 'Academic Summary', content: 'Quickly see your verified CGPA and latest result submission status.', icon: <TrendingUp size={20} />, position: 'bottom' as const },
  { target: '#tour-activity', title: 'Recent Activity', content: 'Stay updated with your account timeline, including payments and news.', icon: <Activity size={20} />, position: 'top' as const, nextPath: '/dashboard/performance', actionLabel: 'View Academic Records' },

  // Steps 5-6: Performance
  { target: '#tour-academic-history', title: 'Result History', content: 'View all your uploaded academic records and their verification status here.', icon: <GraduationCap size={20} />, position: 'bottom' as const },
  { target: '#tour-upload-results', title: 'Upload New Results', content: 'Keep your scholarship active by uploading your latest semester results here.', icon: <Zap size={20} />, position: 'left' as const, nextPath: '/dashboard/financials', actionLabel: 'Check My Stipends' },

  // Steps 7-8: Financials
  { target: '#tour-bank-details', title: 'Your Bank Details', content: 'Ensure your payment information is up to date for seamless stipend transfers.', icon: <Building2 size={20} />, position: 'bottom' as const },
  { target: '#tour-payment-history', title: 'Disbursement History', content: 'A complete audit of every stipend you have received from the foundation.', icon: <Wallet size={20} />, position: 'top' as const, nextPath: '/dashboard/biodata', actionLabel: 'Verify My Biodata' },

  // Steps 9-10: Biodata
  { target: '#tour-biodata-review', title: 'Profile Review', content: 'See the verified personal and family information we have on record.', icon: <User size={20} />, position: 'bottom' as const },
  { target: '#tour-change-request', title: 'Request Updates', content: 'Need to correct something? You can submit a change request for admin review here.', icon: <FileText size={20} />, position: 'left' as const }
]

// Unified 17-step master tour for Administrators
export const fullMasterTour = [
  // Steps 1-4: Dashboard
  { target: '#tour-admin-welcome', title: 'Foundation Control', content: 'Welcome to the Bridget Foundation Command Center. This dashboard gives you a real-time view of your scholarship operations.', icon: <Sparkles size={20} />, position: 'bottom' as const },
  { target: '#tour-admin-stats', title: 'Operation Metrics', content: 'Quickly monitor active scholars, total disbursements, and pending reviews at a glance.', icon: <Activity size={20} />, position: 'bottom' as const },
  { target: '#tour-admin-intake', title: 'Candidate Pipeline', content: 'Manage new student intakes here. You can review, approve, or reject applications directly from the database.', icon: <Search size={20} />, position: 'right' as const },
  { target: '#tour-admin-quick', title: 'Database & Invites', content: 'Ready to bring in new scholars? Let\'s go to the Candidates section to see how to send official invitations.', icon: <Zap size={20} />, position: 'left' as const, nextPath: '/admin/candidates', actionLabel: 'Go to Database' },

  // Steps 5-7: Candidates
  { target: '#tour-candidate-db', title: 'The Talent Database', content: 'Manage everyone from invited applicants to verified scholars.', icon: <Users size={20} />, position: 'bottom' as const },
  { target: '#tour-invite-btn', title: 'Invite New Candidates', content: 'Start the onboarding process for new students.', icon: <Mail size={20} />, position: 'left' as const },
  { target: '#tour-candidate-list', title: 'Review & Approve', content: 'Approve applications to move them into the scholar portal.', icon: <CheckCircle2 size={20} />, position: 'top' as const, nextPath: '/admin/students', actionLabel: 'Manage Scholars' },

  // Steps 8-10: Students
  { target: '#tour-student-db', title: 'The Scholar Portal', content: 'This is where your verified students live. You can track their scholarship status and current class.', icon: <GraduationCap size={20} />, position: 'bottom' as const },
  { target: '#tour-perf-req', title: 'Request Academic Updates', content: 'Need the latest grades? You can trigger a performance request for any student directly from this list.', icon: <TrendingUp size={20} />, position: 'left' as const, nextPath: '/admin/requests', actionLabel: 'See Data Requests' },

  // Steps 11-12: Requests
  { target: '#tour-requests-list', title: 'Change Requests', content: 'Students can request updates to their biodata. You review and approve them here.', icon: <FileText size={20} />, position: 'top' as const, nextPath: '/admin/users', actionLabel: 'Manage Team' },

  // Steps 13-14: Users
  { target: '#tour-users-list', title: 'Staff Management', content: 'Control who has administrative access to the foundation portal.', icon: <ShieldCheck size={20} />, position: 'bottom' as const, nextPath: '/admin/broadcast', actionLabel: 'Send Message' },

  // Steps 15-16: Broadcast
  { target: '#tour-broadcast-form', title: 'Mass Communication', content: 'Send alerts or news to all scholars simultaneously.', icon: <Mail size={20} />, position: 'top' as const, nextPath: '/admin/settings', actionLabel: 'My Profile' },

  // Step 17: Profile (Settings)
  { target: '#tour-profile-settings', title: 'Your Settings', content: 'Manage your personal account, security, and preferences.', icon: <Info size={20} />, position: 'bottom' as const }
]

// Add a dummy export to force a module refresh
export const TOURS_REVISION = 2;
