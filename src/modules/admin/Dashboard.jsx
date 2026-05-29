import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../apis/backendEndpoints';

const recentActivity = [
  { icon: '✓', color: 'text-emerald-600', text: 'Dr. Rajesh Kumar approved', time: '2 min ago' },
  { icon: '👤', color: 'text-blue-600', text: 'New patient registered: Arjun Singh', time: '15 min ago' },
  { icon: '⚠️', color: 'text-red-600', text: '2 consultations need doctor assignment', time: '22 min ago' },
  { icon: '💬', color: 'text-orange-600', text: 'New message thread from User4423', time: '35 min ago' },
  { icon: '⭐', color: 'text-amber-500', text: 'New 5-star rating received', time: '1 hr ago' },
];

const quickActions = [
  { label: 'Approve Pending', count: 5, link: '/admin/patients', color: 'bg-blue-100 text-blue-700', icon: '✓' },
  { label: 'Assign Doctor', count: 2, link: '/admin/consultations', color: 'bg-red-100 text-red-700', icon: '⚕️' },
  { label: 'Check Payments', count: 3, link: '/admin/payments', color: 'bg-emerald-100 text-emerald-700', icon: '₹' },
  { label: 'View Ratings', count: 4, link: '/admin/ratings', color: 'bg-amber-100 text-amber-700', icon: '⭐' },
];

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const fetchDashboard = async () => {
      setLoading(true);
      try {
        const data = await adminApi.getDashboard();
        if (mounted) {
          setDashboard(data);
        }
      } catch (error) {
        if (mounted) {
          setDashboard(null);
        }
        console.error('Failed to load admin dashboard', error);
      }
      if (mounted) {
        setLoading(false);
      }
    };
    fetchDashboard();
    return () => {
      mounted = false;
    };
  }, []);

  const stats = dashboard?.stats || {};
  const recentPatients = dashboard?.recentPatients || dashboard?.pendingPatients || [];
  const pendingDoctors = dashboard?.pendingDoctors || [];
  const latestRecentPatients = recentPatients.slice(0, 5);
  const latestPendingDoctors = pendingDoctors.slice(0, 5);
  const patientsTotal = stats.total_patients ?? stats.totalPatients ?? recentPatients.length;
  const pendingDoctorsTotal = stats.pending_doctors ?? pendingDoctors.length;
  const totalPending = pendingDoctorsTotal;
  const quickActionsSource = dashboard?.quickActions || [];
  const quickActionsLive = quickActionsSource.map(action => (
    action.label === 'Approve Pending' ? { ...action, count: totalPending } : action
  ));

  if (loading) {
    return <div className="py-16 text-center text-slate-500">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Admin Dashboard</h1>
        <p className="text-slate-500 text-base mt-1">Welcome back! Here's your platform overview.</p>
      </div>

      {/* Main stats - Enhanced with more widgets */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
        <Link to="/admin/patients">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-sm">👥</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Patients</p>
            </div>
            <p className="text-2xl font-bold text-slate-800">{patientsTotal || 0}</p>
            <p className="text-xs text-slate-400">Registered</p>
          </div>
        </Link>
        <Link to="/admin/doctors">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center text-sm">⚕️</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Doctors</p>
            </div>
            <p className="text-2xl font-bold text-slate-800">{pendingDoctorsTotal || 0}</p>
            <p className="text-xs text-slate-400">Pending</p>
          </div>
        </Link>
        <Link to="/admin/doctors">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center text-sm">🏥</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Doctor Network</p>
            </div>
            <p className="text-2xl font-bold text-slate-800">{stats.total_doctors || pendingDoctors.length || 0}</p>
            <p className="text-xs text-slate-400">Total</p>
          </div>
        </Link>
        <Link to="/admin/consultations">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center text-sm">📋</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Active</p>
            </div>
            <p className="text-2xl font-bold text-slate-800">{stats.active_consultations || 0}</p>
            <p className="text-xs text-slate-400">Consultations</p>
          </div>
        </Link>
        <Link to="/admin/consultations">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center text-sm">⚠️</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Unassigned</p>
            </div>
            <p className="text-2xl font-bold text-red-600">{quickActionsLive.find(action => action.label === 'Assign Doctor')?.count || 0}</p>
            <p className="text-xs text-red-400">Need action</p>
          </div>
        </Link>
        <Link to="/admin/payments">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center text-sm">💰</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Revenue</p>
            </div>
            <p className="text-xl font-bold text-slate-800">{quickActionsLive.find(action => action.label === 'Check Payments')?.count || 0}</p>
            <p className="text-xs text-slate-400">Pending</p>
          </div>
        </Link>
        <Link to="/admin/ratings">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-sm">⭐</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Ratings</p>
            </div>
            <p className="text-2xl font-bold text-slate-800">{quickActionsLive.find(action => action.label === 'View Ratings')?.count || 0}</p>
            <p className="text-xs text-slate-400">Flagged</p>
          </div>
        </Link>
        <Link to="/admin/pricing">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center text-sm">�</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Pricing</p>
            </div>
            <p className="text-2xl font-bold text-slate-800">4</p>
            <p className="text-xs text-slate-400">Categories</p>
          </div>
        </Link>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActionsLive.map(action => (
            <Link
              key={action.label}
              to={action.link}
              className="flex items-center gap-3 p-4 bg-white rounded-xl border border-slate-200 hover:shadow-md transition-all"
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg ${action.color}`}>
                {action.icon}
              </div>
              <div>
                <p className="font-semibold text-slate-800">{action.label}</p>
                <p className="text-sm text-slate-500">{action.count} pending</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Pending Verifications Table */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200">
          <div className="p-6 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-lg">Recent Patients & Pending Doctors</h3>
              <span className="text-sm bg-orange-100 text-orange-700 px-3 py-1.5 rounded-full font-semibold">{pendingDoctorsTotal || 0} pending doctors</span>
            </div>
          </div>

          {/* Patients Section */}
          <div className="p-6 border-b border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-semibold text-slate-700">Patients ({patientsTotal || 0})</h4>
              <span className="text-xs font-medium text-slate-500">Latest 5 registered</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left font-bold text-slate-700">Name</th>
                    <th className="px-4 py-3 text-left font-bold text-slate-700">Email</th>
                    <th className="px-4 py-3 text-left font-bold text-slate-700">Phone</th>
                    <th className="px-4 py-3 text-left font-bold text-slate-700">DOB</th>
                    <th className="px-4 py-3 text-left font-bold text-slate-700">Gender</th>
                    <th className="px-4 py-3 text-left font-bold text-slate-700">City</th>
                    <th className="px-4 py-3 text-center font-bold text-slate-700">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {latestRecentPatients.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-slate-500">No patients registered yet</td>
                    </tr>
                  )}
                  {latestRecentPatients.map(patient => (
                    <tr key={patient.id} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
                            <span className="text-xs font-bold text-blue-700">
                              {(patient.fullName || patient.name || patient.alias || 'P').split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </span>
                          </div>
                          <span className="font-medium text-slate-800">{patient.fullName || patient.name || patient.alias || '-'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-sm">{patient.email}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm">{patient.mobile || patient.phone || '-'}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm">{patient.dob}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm capitalize">{patient.gender}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm">{patient.city}</td>
                      <td className="px-4 py-3 text-center">
                        <Link to="/admin/patients" className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors">
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Doctors Section */}
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-semibold text-slate-700">Doctors ({pendingDoctorsTotal || 0})</h4>
              <span className="text-xs font-medium text-slate-500">Latest 5 pending</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left font-bold text-slate-700">Name</th>
                    <th className="px-4 py-3 text-left font-bold text-slate-700">Email</th>
                    <th className="px-4 py-3 text-left font-bold text-slate-700">Specialty</th>
                    <th className="px-4 py-3 text-left font-bold text-slate-700">Experience</th>
                    <th className="px-4 py-3 text-left font-bold text-slate-700">Hospital</th>
                    <th className="px-4 py-3 text-left font-bold text-slate-700">City</th>
                    <th className="px-4 py-3 text-center font-bold text-slate-700">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {latestPendingDoctors.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-slate-500">No pending doctors</td>
                    </tr>
                  )}
                  {latestPendingDoctors.map(doctor => (
                    <tr key={doctor.id} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
                            <span className="text-xs font-bold text-emerald-700">
                              {doctor.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </span>
                          </div>
                          <span className="font-medium text-slate-800">{doctor.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-sm">{doctor.email}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm">{doctor.specialty}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm">{doctor.experience_years ? `${doctor.experience_years} years` : '-'}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm">{doctor.hospital}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm">{doctor.city}</td>
                      <td className="px-4 py-3 text-center">
                        <Link to="/admin/doctors" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors">
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

     
      </div>
    </div>
  );
}


