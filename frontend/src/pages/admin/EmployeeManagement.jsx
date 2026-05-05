import React, { useState } from 'react';
import { Plus, Edit2, Trash2, Mail, Clock, AlertCircle, CheckCircle, Search, Filter, ArrowRight } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';

const EmployeeManagement = () => {
  const [employees, setEmployees] = useState([
    {
      id: 1,
      name: 'John Doe',
      email: 'john@cafe.com',
      phone: '555-0101',
      position: 'Floor Manager',
      status: 'Active',
      joinDate: '2024-01-15',
      shifts: [
        { day: 'Mon', time: '10:00 AM - 6:00 PM' },
        { day: 'Wed', time: '2:00 PM - 10:00 PM' },
        { day: 'Fri', time: '10:00 AM - 6:00 PM' },
      ],
    },
    {
      id: 2,
      name: 'Sarah Smith',
      email: 'sarah@cafe.com',
      phone: '555-0102',
      position: 'Barista',
      status: 'Active',
      joinDate: '2024-02-20',
      shifts: [
        { day: 'Tue', time: '10:00 AM - 6:00 PM' },
        { day: 'Thu', time: '10:00 AM - 6:00 PM' },
        { day: 'Sat', time: '2:00 PM - 10:00 PM' },
      ],
    },
    {
      id: 3,
      name: 'Mike Johnson',
      email: 'mike@cafe.com',
      phone: '555-0103',
      position: 'Game Attendant',
      status: 'Active',
      joinDate: '2024-03-10',
      shifts: [
        { day: 'Mon', time: '2:00 PM - 10:00 PM' },
        { day: 'Wed', time: '10:00 AM - 6:00 PM' },
        { day: 'Sun', time: '2:00 PM - 10:00 PM' },
      ],
    },
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('view'); // 'view', 'shift', 'hire', 'add', 'add_existing', 'add_new'
  const [formData, setFormData] = useState({
    newShiftDay: '',
    newShiftTime: '',
    hiringMessage: '',
    inviteEmail: '',
    inviteRole: 'employee',
  });
  const [availableUsers, setAvailableUsers] = useState([
    { id: 101, name: 'Alice Johnson', email: 'alice@cafe.com' },
    { id: 102, name: 'Bob Smith', email: 'bob@cafe.com' },
    { id: 103, name: 'Carol White', email: 'carol@cafe.com' },
  ]);

  const handleEditShifts = (employee) => {
    setSelectedEmployee(employee);
    setModalMode('shift');
    setShowModal(true);
    setFormData({ newShiftDay: '', newShiftTime: '', hiringMessage: '' });
  };

  const handleSendHiringEmail = (employee) => {
    setSelectedEmployee(employee);
    setModalMode('hire');
    setShowModal(true);
    setFormData({ hiringMessage: `Hello ${employee.name},\n\nWe would like to offer you an exciting opportunity...` });
  };

  const handleAddShift = () => {
    if (formData.newShiftDay && formData.newShiftTime && selectedEmployee) {
      setEmployees(employees.map(emp =>
        emp.id === selectedEmployee.id
          ? {
              ...emp,
              shifts: [...emp.shifts, { day: formData.newShiftDay, time: formData.newShiftTime }],
            }
          : emp
      ));
      setFormData({ newShiftDay: '', newShiftTime: '' });
      alert('Shift added successfully!');
    }
  };

  const handleRemoveShift = (shiftIndex) => {
    if (selectedEmployee) {
      setEmployees(employees.map(emp =>
        emp.id === selectedEmployee.id
          ? {
              ...emp,
              shifts: emp.shifts.filter((_, idx) => idx !== shiftIndex),
            }
          : emp
      ));
    }
  };

  const handleSendEmail = () => {
    if (formData.hiringMessage) {
      alert(`Hiring email sent to ${selectedEmployee.email}!`);
      setShowModal(false);
    }
  };

  const handleDeleteEmployee = (id) => {
    if (window.confirm('Are you sure you want to delete this employee?')) {
      setEmployees(employees.filter(emp => emp.id !== id));
    }
  };

  const handleAddEmployeeClick = () => {
    setModalMode('add');
    setShowModal(true);
    setFormData({ newShiftDay: '', newShiftTime: '', hiringMessage: '', inviteEmail: '', inviteRole: 'employee' });
  };

  const handleMakeExistingEmployee = (user) => {
    setSelectedEmployee(user);
    setModalMode('add_existing');
    setShowModal(true);
  };

  const handleConfirmMakeEmployee = async () => {
    if (!selectedEmployee) return;

    try {
      const response = await fetch('http://localhost:8000/api/make-staff/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: selectedEmployee.id,
          role: 'employee',
        }),
      });

      const data = await response.json();

      if (response.ok) {
        alert(`${selectedEmployee.name} is now an employee!`);
        // Add to employees list if not already there
        if (!employees.find(e => e.email === selectedEmployee.email)) {
          setEmployees([
            ...employees,
            {
              id: employees.length + 1,
              name: selectedEmployee.name,
              email: selectedEmployee.email,
              phone: '---',
              position: 'Employee',
              status: 'Active',
              joinDate: new Date().toISOString().split('T')[0],
              shifts: [],
            },
          ]);
        }
        setShowModal(false);
      } else {
        alert(data.error || 'Failed to make user an employee');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleSendInvitation = async () => {
    if (!formData.inviteEmail) {
      alert('Please enter an email address');
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/create-invitation/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.inviteEmail,
          role: formData.inviteRole,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        alert(`Invitation sent to ${formData.inviteEmail}!\n\nInvitation link: ${data.invitation_link}`);
        setShowModal(false);
        setFormData({ newShiftDay: '', newShiftTime: '', hiringMessage: '', inviteEmail: '', inviteRole: 'employee' });
      } else {
        alert(data.error || 'Failed to send invitation');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const filteredEmployees = employees.filter(emp =>
    emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Employee Management</h1>
            <p className="text-slate-400">Manage employee shifts and hiring</p>
          </div>
          <button 
            onClick={handleAddEmployeeClick}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium">
            <Plus size={20} />
            <span>Add Employee</span>
          </button>
        </div>

        {/* Search and Filter */}
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search size={20} className="absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button className="flex items-center space-x-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors border border-slate-700">
            <Filter size={20} />
            <span>Filter</span>
          </button>
        </div>

        {/* Employees Table */}
        <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-900 border-b border-slate-700">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Name</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Email</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Position</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Join Date</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id} className="hover:bg-slate-700 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-white font-medium">{employee.name}</p>
                        <p className="text-sm text-slate-400">{employee.phone}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-300">{employee.email}</td>
                    <td className="px-6 py-4 text-slate-300">{employee.position}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-green-900 text-green-200 text-sm font-medium">
                        <CheckCircle size={14} />
                        <span>{employee.status}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-300">{employee.joinDate}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEditShifts(employee)}
                          className="p-2 hover:bg-blue-900 rounded-lg transition-colors text-blue-400 hover:text-blue-300"
                          title="Edit shifts"
                        >
                          <Clock size={18} />
                        </button>
                        <button
                          onClick={() => handleSendHiringEmail(employee)}
                          className="p-2 hover:bg-purple-900 rounded-lg transition-colors text-purple-400 hover:text-purple-300"
                          title="Send hiring email"
                        >
                          <Mail size={18} />
                        </button>
                        <button
                          onClick={() => handleDeleteEmployee(employee.id)}
                          className="p-2 hover:bg-red-900 rounded-lg transition-colors text-red-400 hover:text-red-300"
                          title="Delete employee"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-slate-800 rounded-lg border border-slate-700 max-w-2xl w-full max-h-96 overflow-y-auto">
              <div className="px-6 py-4 border-b border-slate-700 flex items-center justify-between bg-slate-900">
                <h2 className="text-xl font-bold text-white">
                  {modalMode === 'shift' && `Edit Shifts - ${selectedEmployee?.name}`}
                  {modalMode === 'hire' && `Hire Employee - ${selectedEmployee?.name}`}
                  {modalMode === 'add' && 'Add New Employee'}
                  {modalMode === 'add_existing' && `Make Employee - ${selectedEmployee?.name}`}
                  {modalMode === 'add_new' && 'Send Invitation to New Employee'}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-slate-400 hover:text-white p-2 hover:bg-slate-800 rounded-lg"
                >
                  ✕
                </button>
              </div>

              <div className="px-6 py-6">
                {modalMode === 'add' && (
                  <div className="space-y-4">
                    <p className="text-slate-400 mb-6">Choose how to add a new employee:</p>
                    <button
                      onClick={() => setModalMode('add_existing')}
                      className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium text-left flex items-center justify-between"
                    >
                      <span>Make Existing User an Employee</span>
                      <ArrowRight size={20} />
                    </button>
                    <button
                      onClick={() => setModalMode('add_new')}
                      className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium text-left flex items-center justify-between"
                    >
                      <span>Send Invitation Email</span>
                      <Mail size={20} />
                    </button>
                  </div>
                )}

                {modalMode === 'add_existing' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-3">Select User to Make Employee</label>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {availableUsers.map((user) => (
                          <button
                            key={user.id}
                            onClick={() => {
                              setSelectedEmployee(user);
                            }}
                            className={`w-full p-3 rounded-lg text-left transition-colors ${
                              selectedEmployee?.id === user.id
                                ? 'bg-blue-600 border border-blue-500'
                                : 'bg-slate-700 border border-slate-600 hover:bg-slate-600'
                            }`}
                          >
                            <p className="text-white font-medium">{user.name}</p>
                            <p className="text-sm text-slate-300">{user.email}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={handleConfirmMakeEmployee}
                      disabled={!selectedEmployee}
                      className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Confirm & Make Employee
                    </button>
                    <button
                      onClick={() => setModalMode('add')}
                      className="w-full px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors font-medium"
                    >
                      Back
                    </button>
                  </div>
                )}

                {modalMode === 'add_new' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">Email Address</label>
                      <input
                        type="email"
                        placeholder="newemployee@cafe.com"
                        value={formData.inviteEmail}
                        onChange={(e) => setFormData({ ...formData, inviteEmail: e.target.value })}
                        className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">Role</label>
                      <select
                        value={formData.inviteRole}
                        onChange={(e) => setFormData({ ...formData, inviteRole: e.target.value })}
                        className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="employee">Employee</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <p className="text-sm text-slate-400">
                      An invitation link will be sent to this email address. They can accept it to create their account.
                    </p>
                    <button
                      onClick={handleSendInvitation}
                      className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium"
                    >
                      Send Invitation
                    </button>
                    <button
                      onClick={() => setModalMode('add')}
                      className="w-full px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors font-medium"
                    >
                      Back
                    </button>
                  </div>
                )}

                {modalMode === 'shift' && (
                  <div className="space-y-6">
                    {/* Current Shifts */}
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">Current Shifts</h3>
                      <div className="space-y-2">
                        {selectedEmployee?.shifts.map((shift, idx) => (
                          <div key={idx} className="flex items-center justify-between bg-slate-700 p-3 rounded-lg">
                            <div>
                              <p className="text-white font-medium">{shift.day}</p>
                              <p className="text-sm text-slate-400">{shift.time}</p>
                            </div>
                            <button
                              onClick={() => handleRemoveShift(idx)}
                              className="text-red-400 hover:text-red-300 transition-colors p-1 hover:bg-red-900 rounded"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Add New Shift */}
                    <div className="border-t border-slate-700 pt-6">
                      <h3 className="text-lg font-semibold text-white mb-4">Add New Shift</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-300 mb-2">Day</label>
                          <select
                            value={formData.newShiftDay}
                            onChange={(e) => setFormData({ ...formData, newShiftDay: e.target.value })}
                            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="">Select a day</option>
                            <option value="Mon">Monday</option>
                            <option value="Tue">Tuesday</option>
                            <option value="Wed">Wednesday</option>
                            <option value="Thu">Thursday</option>
                            <option value="Fri">Friday</option>
                            <option value="Sat">Saturday</option>
                            <option value="Sun">Sunday</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-300 mb-2">Time</label>
                          <input
                            type="text"
                            placeholder="e.g., 10:00 AM - 6:00 PM"
                            value={formData.newShiftTime}
                            onChange={(e) => setFormData({ ...formData, newShiftTime: e.target.value })}
                            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <button
                          onClick={handleAddShift}
                          className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
                        >
                          Add Shift
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                
                {modalMode === 'hire' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">Email Message</label>
                      <textarea
                        value={formData.hiringMessage}
                        onChange={(e) => setFormData({ ...formData, hiringMessage: e.target.value })}
                        className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                        rows="6"
                      />
                    </div>
                    <p className="text-sm text-slate-400">This message will be sent to {selectedEmployee?.email}</p>
                    <button
                      onClick={handleSendEmail}
                      className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium"
                    >
                      Send Hiring Email
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default EmployeeManagement;
