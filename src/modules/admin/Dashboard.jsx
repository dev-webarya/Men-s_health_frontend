import React from 'react';
import { Link } from 'react-router-dom';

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
  { label: 'Review Complaints', count: 1, link: '/admin/complaints', color: 'bg-orange-100 text-orange-700', icon: '⚠️' },
  { label: 'Check Payments', count: 3, link: '/admin/payments', color: 'bg-emerald-100 text-emerald-700', icon: '₹' },
];

export default function AdminDashboard() {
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
            <p className="text-2xl font-bold text-slate-800">3</p>
            <p className="text-xs text-slate-400">Pending</p>
          </div>
        </Link>
        <Link to="/admin/doctors">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center text-sm">⚕️</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Doctors</p>
            </div>
            <p className="text-2xl font-bold text-slate-800">2</p>
            <p className="text-xs text-slate-400">Pending</p>
          </div>
        </Link>
        <Link to="/admin/doctors">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center text-sm">🏥</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Doctor Network</p>
            </div>
            <p className="text-2xl font-bold text-slate-800">1</p>
            <p className="text-xs text-slate-400">Pending</p>
          </div>
        </Link>
        <Link to="/admin/consultations">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center text-sm">📋</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Active</p>
            </div>
            <p className="text-2xl font-bold text-slate-800">7</p>
            <p className="text-xs text-slate-400">Consultations</p>
          </div>
        </Link>
        <Link to="/admin/consultations">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center text-sm">⚠️</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Unassigned</p>
            </div>
            <p className="text-2xl font-bold text-red-600">2</p>
            <p className="text-xs text-red-400">Need action</p>
          </div>
        </Link>
        <Link to="/admin/payments">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center text-sm">💰</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Revenue</p>
            </div>
            <p className="text-xl font-bold text-slate-800">₹12.3K</p>
            <p className="text-xs text-slate-400">Today</p>
          </div>
        </Link>
        <Link to="/admin/complaints">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center text-sm">🚨</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Complaints</p>
            </div>
            <p className="text-2xl font-bold text-slate-800">1</p>
            <p className="text-xs text-slate-400">Open</p>
          </div>
        </Link>
        <Link to="/admin/privacy-logs">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-lg transition-shadow cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-sm">🔒</div>
              <p className="text-xs font-medium text-slate-500 uppercase">Privacy</p>
            </div>
            <p className="text-2xl font-bold text-slate-800">0</p>
            <p className="text-xs text-slate-400">Incidents</p>
          </div>
        </Link>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map(action => (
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
              <h3 className="font-bold text-slate-800 text-lg">Pending Verifications</h3>
              <span className="text-sm bg-orange-100 text-orange-700 px-3 py-1.5 rounded-full font-semibold">5 Total</span>
            </div>
          </div>

          {/* Patients Section */}
          <div className="p-6 border-b border-slate-200">
            <h4 className="text-sm font-semibold text-slate-700 mb-4">Patients (3)</h4>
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
                  {[
                    { id: 'pat_001', name: 'Arjun Singh', email: 'arjun.singh@gmail.com', phone: '+91-9876543210', dob: '1990-05-15', gender: 'male', city: 'Bangalore' },
                    { id: 'pat_002', name: 'Sneha Patel', email: 'sneha.patel@gmail.com', phone: '+91-9876543211', dob: '1992-08-22', gender: 'female', city: 'Pune' },
                    { id: 'pat_003', name: 'Vikram Reddy', email: 'vikram.reddy@gmail.com', phone: '+91-8765432102', dob: '1988-09-10', gender: 'male', city: 'Hyderabad' },
                  ].map(patient => (
                    <tr key={patient.id} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
                            <span className="text-xs font-bold text-blue-700">
                              {patient.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </span>
                          </div>
                          <span className="font-medium text-slate-800">{patient.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-sm">{patient.email}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm">{patient.phone}</td>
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
            <h4 className="text-sm font-semibold text-slate-700 mb-4">Doctors (2)</h4>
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
                  {[
                    { id: 'doc_001', name: 'Dr. Rajesh Kumar', email: 'rajesh.kumar@medical.com', specialty: 'Cardiology', experience: '12 years', hospital: 'Apollo Hospital', city: 'Mumbai' },
                    { id: 'doc_002', name: 'Dr. Priya Sharma', email: 'priya.sharma@medical.com', specialty: 'Dermatology', experience: '8 years', hospital: 'Max Healthcare', city: 'Delhi' },
                  ].map(doctor => (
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
                      <td className="px-4 py-3 text-slate-600 text-sm">{doctor.experience}</td>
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


