import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Mail, Clock, AlertCircle, CheckCircle, Search, Filter, ArrowRight } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { apiRequest } from '../../lib/api';

const EmployeeManagement = () => {
  const [employees, setEmployees] = useState([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('view'); // 'view', 'shift', 'hire', 'add', 'add_existing', 'add_new'
  const [message, setMessage] = useState('');
  const [formData, setFormData] = useState({
    newShiftDay: '',
    newShiftTime: '',
    hiringMessage: '',
    inviteEmail: '',
    inviteRole: 'employee',
  });
  const [availableUsers, setAvailableUsers] = useState([]);

  const formatTime = (timeValue) => {
    if (!timeValue) return '';
    const [hourRaw, minuteRaw] = timeValue.split(':');
    let hour = parseInt(hourRaw, 10);
    const minute = minuteRaw || '00';
    const suffix = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 || 12;
    return `${hour}:${minute.padStart(2, '0')} ${suffix}`;
  };

  const formatTimeRange = (startTime, endTime) => {
    if (!startTime || !endTime) return '';
    return `${formatTime(startTime)} - ${formatTime(endTime)}`;
  };

  const parseTimeTo24 = (value) => {
    const match = value.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return null;
    let hour = parseInt(match[1], 10);
    const minute = match[2];
    const suffix = match[3].toUpperCase();
    if (suffix === 'AM' && hour === 12) hour = 0;
    if (suffix === 'PM' && hour !== 12) hour += 12;
    return `${String(hour).padStart(2, '0')}:${minute}`;
  };

  const parseTimeRange = (value) => {
    const parts = value.split('-');
    if (parts.length !== 2) return null;
    const startTime = parseTimeTo24(parts[0]);
    const endTime = parseTimeTo24(parts[1]);
    if (!startTime || !endTime) return null;
    return { startTime, endTime };
  };

  const normalizeEmployee = (employee) => {
    const shifts = (employee.shifts || []).map((shift) => ({
      id: shift.shift_id,
      day: shift.day_of_week,
      time: formatTimeRange(shift.start_time, shift.end_time),
    }));

    return {
      id: employee.user_id,
      name: employee.full_name,
      email: employee.email,
      phone: employee.phone || '---',
      position: employee.position || 'Employee',
      status: 'Active',
      joinDate: employee.registration_date ? employee.registration_date.split('T')[0] : '---',
      shifts,
    };
  };

  const normalizeCandidate = (candidate) => ({
    id: candidate.user_id,
    name: candidate.full_name,
    email: candidate.email,
  });

  const loadEmployees = async () => {
    try {
      const data = await apiRequest('/employees/');
      setEmployees((data.employees || []).map(normalizeEmployee));
    } catch (error) {
      setMessage(error.message);
    }
  };

  const loadCandidates = async () => {
    try {
      const data = await apiRequest('/employees/candidates/');
      setAvailableUsers((data.candidates || []).map(normalizeCandidate));
    } catch (error) {
      setMessage(error.message);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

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
    setFormData({
      ...formData,
      hiringMessage: `Hi ${employee.name},\n\nPlease check your latest admin update and assigned shifts.`,
    });
  };

  const handleAddShift = async () => {
    if (!formData.newShiftDay || !formData.newShiftTime || !selectedEmployee) {
      setMessage('Please provide day and time for the shift.');
      return;
    }

    const parsed = parseTimeRange(formData.newShiftTime);
    if (!parsed) {
      setMessage('Use time format like 10:00 AM - 6:00 PM.');
      return;
    }

    try {
      const data = await apiRequest('/employees/shifts/', {
        method: 'POST',
        body: JSON.stringify({
          user_id: selectedEmployee.id,
          day_of_week: formData.newShiftDay,
          start_time: parsed.startTime,
          end_time: parsed.endTime,
        }),
      });
      const updatedShifts = (data.shifts || []).map((shift) => ({
        id: shift.shift_id,
        day: shift.day_of_week,
        time: formatTimeRange(shift.start_time, shift.end_time),
      }));

      const updatedEmployees = employees.map(emp =>
        emp.id === selectedEmployee.id
          ? { ...emp, shifts: updatedShifts }
          : emp
      );
      setEmployees(updatedEmployees);
      setSelectedEmployee(updatedEmployees.find(emp => emp.id === selectedEmployee.id));
      setFormData({ ...formData, newShiftDay: '', newShiftTime: '' });
      setMessage('Shift added successfully.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleRemoveShift = async (shiftIndex) => {
    if (!selectedEmployee) return;

    const shift = selectedEmployee.shifts[shiftIndex];
    if (!shift?.id) {
      setMessage('Shift id missing.');
      return;
    }

    try {
      await apiRequest('/employees/shifts/delete/', {
        method: 'DELETE',
        body: JSON.stringify({ shift_id: shift.id }),
      });
      const updatedEmployees = employees.map(emp =>
        emp.id === selectedEmployee.id
          ? { ...emp, shifts: emp.shifts.filter((_, idx) => idx !== shiftIndex) }
          : emp
      );
      setEmployees(updatedEmployees);
      setSelectedEmployee(updatedEmployees.find(emp => emp.id === selectedEmployee.id));
      setMessage('Shift removed successfully.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleSendEmail = async () => {
    if (!selectedEmployee || !formData.hiringMessage.trim()) {
      setMessage('Notification message cannot be empty.');
      return;
    }

    try {
      await apiRequest('/employees/notifications/create/', {
        method: 'POST',
        body: JSON.stringify({
          user_id: selectedEmployee.id,
          notification_type: 'admin-update',
          title: 'Admin Notice',
          message: formData.hiringMessage,
          priority: 'medium',
        }),
      });
      setShowModal(false);
      setMessage(`Admin notice sent to ${selectedEmployee.email}.`);
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleDeleteEmployee = async (id) => {
    if (!window.confirm('Are you sure you want to remove this employee role?')) {
      return;
    }

    try {
      await apiRequest('/employees/remove/', {
        method: 'DELETE',
        body: JSON.stringify({ user_id: id }),
      });
      setEmployees(employees.filter(emp => emp.id !== id));
      setMessage('Employee role removed successfully.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleAddEmployeeClick = () => {
    setModalMode('add');
    setShowModal(true);
    setFormData({ newShiftDay: '', newShiftTime: '', hiringMessage: '', inviteEmail: '', inviteRole: 'employee' });
    loadCandidates();
  };

  const handleMakeExistingEmployee = (user) => {
    setSelectedEmployee(user);
    setModalMode('add_existing');
    setShowModal(true);
  };

  const handleConfirmMakeEmployee = async () => {
    if (!selectedEmployee) return;

    try {
      const data = await apiRequest('/make-staff/', {
        method: 'POST',
        body: JSON.stringify({
          user_id: selectedEmployee.id,
          role: 'employee',
        }),
      });
      setMessage(`${selectedEmployee.name} is now an employee.`);
      await loadEmployees();
      await loadCandidates();
      setShowModal(false);
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleSendInvitation = async () => {
    if (!formData.inviteEmail) {
      setMessage('Please enter an email address.');
      return;
    }

    try {
      const data = await apiRequest('/create-invitation/', {
        method: 'POST',
        body: JSON.stringify({
          email: formData.inviteEmail,
          role: formData.inviteRole,
        }),
      });
      setMessage(`Invitation created for ${formData.inviteEmail}. Link: ${data.invitation_link}`);
      setShowModal(false);
      setFormData({ newShiftDay: '', newShiftTime: '', hiringMessage: '', inviteEmail: '', inviteRole: 'employee' });
    } catch (err) {
      setMessage(err.message);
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

        {message ? (
          <div className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-200">
            {message}
          </div>
        ) : null}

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
                  {modalMode === 'hire' && `Send Notice - ${selectedEmployee?.name}`}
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
                      <label className="block text-sm font-medium text-slate-300 mb-2">Notification Message</label>
                      <textarea
                        value={formData.hiringMessage}
                        onChange={(e) => setFormData({ ...formData, hiringMessage: e.target.value })}
                        className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                        rows="6"
                      />
                    </div>
                    <p className="text-sm text-slate-400">This message will be saved as an employee notification for {selectedEmployee?.email}</p>
                    <button
                      onClick={handleSendEmail}
                      className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium"
                    >
                      Send Notice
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
