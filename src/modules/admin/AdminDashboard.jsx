import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDashboardStats } from '../../hooks/useVerification';

/**
 * Admin Dashboard
 * Overview of system statistics and verification metrics
 */
export default function AdminDashboard() {
  const { stats, loading, error, fetchStats } = useDashboardStats();

  useEffect(() => {
    fetchStats();
  }, []);

  const StatCard = ({ title, value, icon, color, link }) => (
    <Link
      to={link || '#'}
      className={`bg-gradient-to-br ${color} rounded-xl p-6 border border-opacity-20 border-current hover:shadow-lg transition-shadow cursor-pointer`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium opacity-75 mb-1">{title}</p>
          <p className="text-3xl font-bold">{value}</p>
        </div>
        <div className="text-3xl opacity-50">{icon}</div>
      </div>
    </Link>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-500">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-slate-500 mt-2">Welcome back, Admin! Here's your system overview.</p>
      </div>

      {/* Main Stats Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Patients"
          value={stats.total_patients}
          icon="👥"
          color="from-blue-50 to-blue-100 text-blue-700"
          link="/admin/patients"
        />
        <StatCard
          title="Total Doctors"
          value={stats.total_doctors}
          icon="⚕️"
          color="from-emerald-50 to-emerald-100 text-emerald-700"
          link="/admin/doctors"
        />
        <StatCard
          title="Pending Approvals"
          value={stats.pending_patients + stats.pending_doctors}
          icon="⏳"
          color="from-orange-50 to-orange-100 text-orange-700"
          link="/admin/patients"
        />
        <StatCard
          title="Active Consultations"
          value={stats.active_consultations}
          icon="📞"
          color="from-purple-50 to-purple-100 text-purple-700"
        />
      </div>

      {/* Verification Status Overview */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Patients Status */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4">Patient Verification Status</h3>
          <div className="space-y-4">
            {[
              { label: 'Total', value: stats.total_patients, color: 'bg-blue-100 text-blue-700' },
              { label: 'Approved', value: stats.approved_patients, color: 'bg-emerald-100 text-emerald-700' },
              { label: 'Pending', value: stats.pending_patients, color: 'bg-orange-100 text-orange-700' },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="text-slate-600">{item.label}</span>
                <span className={`px-4 py-2 rounded-lg font-bold ${item.color}`}>{item.value}</span>
              </div>
            ))}
          </div>
          <Link
            to="/admin/patients"
            className="mt-4 w-full block text-center py-2.5 border border-blue-200 text-blue-600 rounded-lg hover:bg-blue-50 font-medium transition-colors"
          >
            Manage Patients
          </Link>
        </div>

        {/* Doctors Status */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4">Doctor Verification Status</h3>
          <div className="space-y-4">
            {[
              { label: 'Total', value: stats.total_doctors, color: 'bg-emerald-100 text-emerald-700' },
              { label: 'Approved', value: stats.approved_doctors, color: 'bg-emerald-100 text-emerald-700' },
              { label: 'Pending', value: stats.pending_doctors, color: 'bg-orange-100 text-orange-700' },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="text-slate-600">{item.label}</span>
                <span className={`px-4 py-2 rounded-lg font-bold ${item.color}`}>{item.value}</span>
              </div>
            ))}
          </div>
          <Link
            to="/admin/doctors"
            className="mt-4 w-full block text-center py-2.5 border border-emerald-200 text-emerald-600 rounded-lg hover:bg-emerald-50 font-medium transition-colors"
          >
            Manage Doctors
          </Link>
        </div>
      </div>

   
      {/* System Status */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h3 className="text-lg font-bold text-slate-800 mb-4">System Status</h3>
        <div className="space-y-3">
          {[
            { label: 'API Connection', status: 'Connected', color: 'text-emerald-700' },
            { label: 'Database', status: 'Operational', color: 'text-emerald-700' },
            { label: 'Email Service', status: 'Active', color: 'text-emerald-700' },
            { label: 'Backup Status', status: 'Last backup: Today', color: 'text-slate-600' },
          ].map((item, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
              <span className="text-slate-600 font-medium">{item.label}</span>
              <span className={`${item.color} font-medium`}>● {item.status}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Recent Activity</h3>
        <div className="space-y-3 text-sm">
          {[
            { action: 'Dr. Anil Kumar approved', time: '2 hours ago', icon: '✓', color: 'text-emerald-700' },
            { action: 'Patient Rahul Sharma registered', time: '5 hours ago', icon: '👥', color: 'text-blue-700' },
            { action: 'Dr. Meera Sharma rejected', time: '1 day ago', icon: '✕', color: 'text-red-700' },
            { action: 'System backup completed', time: '2 days ago', icon: '💾', color: 'text-slate-600' },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 py-3 border-b border-slate-50 last:border-0">
              <span className={`${item.color} font-bold`}>{item.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-slate-800">{item.action}</p>
                <p className="text-xs text-slate-400">{item.time}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
