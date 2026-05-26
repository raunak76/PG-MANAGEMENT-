'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Home, CreditCard, ShieldAlert, CheckCircle2, UserPlus, Info } from 'lucide-react';

interface RoomData {
  id: string;
  roomNumber: string;
  floor: number;
  type: string; // 'single' | 'double' | 'triple'
  ac: boolean;
  status: string; // 'available' | 'occupied' | 'maintenance'
  occupantsCount: number;
  capacity: number;
  occupiedBeds?: string[];
}

interface AddStudentModalProps {
  rooms: RoomData[];
}

export function AddStudentModal({ rooms = [] }: AddStudentModalProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form inputs state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [aadharNumber, setAadharNumber] = useState('');

  // Room Assignment State
  const [assignRoom, setAssignRoom] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState('none');
  const [selectedBed, setSelectedBed] = useState('');
  const [filterAc, setFilterAc] = useState<'all' | 'ac' | 'non-ac'>('all');
  const [filterSharing, setFilterSharing] = useState<'all' | 'single' | 'double' | 'triple'>('all');

  // Success State Object
  const [createdStudent, setCreatedStudent] = useState<{
    studentId: string;
    password: string;
    assignedRoom: string;
    assignedBed: string | null;
  } | null>(null);

  // Filter available rooms dynamically
  const filteredRooms = rooms.filter(room => {
    // Exclude maintenance rooms
    if (room.status === 'maintenance') return false;
    
    // Exclude fully occupied rooms
    if (room.occupantsCount >= room.capacity) return false;

    // Filter by AC type
    if (filterAc === 'ac' && !room.ac) return false;
    if (filterAc === 'non-ac' && room.ac) return false;

    // Filter by sharing type
    if (filterSharing !== 'all' && room.type !== filterSharing) return false;

    return true;
  });

  // Calculate available beds for selected room
  const selectedRoom = rooms.find(r => r.id === selectedRoomId);
  const totalBeds = selectedRoom 
    ? (selectedRoom.type === 'single' ? ['A'] : selectedRoom.type === 'double' ? ['A', 'B'] : ['A', 'B', 'C'])
    : [];
  const occupiedBeds = selectedRoom?.occupiedBeds || [];
  const availableBeds = totalBeds.filter(b => !occupiedBeds.includes(b));

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    // Validate Aadhar if provided
    if (aadharNumber && aadharNumber.trim() !== '') {
      const cleanAadhar = aadharNumber.replace(/\s+/g, '');
      if (!/^\d{12}$/.test(cleanAadhar)) {
        setErrorMsg('Aadhar Number must be exactly 12 digits');
        setLoading(false);
        return;
      }
    }

    if (assignRoom && (!selectedRoomId || selectedRoomId === 'none')) {
      setErrorMsg('Please select a room');
      setLoading(false);
      return;
    }
    if (assignRoom && !selectedBed) {
      setErrorMsg('Please select an available bed');
      setLoading(false);
      return;
    }

    const payload = {
      name,
      email,
      password,
      aadharNumber: aadharNumber ? aadharNumber.trim() : null,
      roomId: assignRoom ? selectedRoomId : 'none',
      bed: assignRoom ? selectedBed : null,
    };

    try {
      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        setCreatedStudent({
          studentId: data.studentId,
          password: data.password,
          assignedRoom: data.assignedRoom,
          assignedBed: data.assignedBed || null,
        });
      } else {
        setErrorMsg(data.error || 'Failed to create student account');
      }
    } catch (err: any) {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    setOpen(false);
    setCreatedStudent(null);
    setName('');
    setEmail('');
    setPassword('');
    setAadharNumber('');
    setAssignRoom(false);
    setSelectedRoomId('none');
    setSelectedBed('');
    setFilterAc('all');
    setFilterSharing('all');
    setErrorMsg(null);
    // Reload list to show newly created resident
    window.location.reload();
  }

  return (
    <>
      <Button 
        onClick={() => setOpen(true)}
        style={{
          background: 'linear-gradient(135deg, #0060ad, #0076db)',
          color: '#ffffff',
          fontWeight: 700,
          padding: '0.625rem 1.25rem',
          borderRadius: '0.75rem',
          boxShadow: '0 4px 12px rgba(0, 96, 173, 0.25)',
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          transition: 'all 200ms ease',
          cursor: 'pointer',
        }}
        onMouseOver={(e) => {
          e.currentTarget.style.transform = 'translateY(-1px)';
          e.currentTarget.style.boxShadow = '0 6px 16px rgba(0, 96, 173, 0.35)';
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.transform = 'none';
          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 96, 173, 0.25)';
        }}
      >
        <UserPlus size={18} />
        Add Student
      </Button>

      {open && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(6px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--surface)', padding: '2.25rem', borderRadius: '1.5rem', width: '500px', maxWidth: '100%', color: 'var(--on-surface)', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)', border: '1px solid rgba(172,179,183,0.2)', position: 'relative', overflowY: 'auto', maxHeight: '90vh' }}>
            
            {/* Header */}
            {!createdStudent && (
              <div style={{ marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.02em' }}>Create Student Account</h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--on-surface-variant)', marginTop: '0.25rem' }}>Enter credentials and optionally allocate a room instantly.</p>
              </div>
            )}

            {/* Error Message */}
            {errorMsg && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', padding: '0.75rem 1rem', background: '#fee2e2', color: '#b91c1c', borderRadius: '0.75rem', marginBottom: '1.25rem', fontSize: '0.875rem', fontWeight: 500 }}>
                <ShieldAlert size={18} style={{ flexShrink: 0 }} />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Success state */}
            {createdStudent ? (
              <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '60px', height: '60px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', marginBottom: '1.25rem' }}>
                  <CheckCircle2 size={36} />
                </div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#16a34a', letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>Student Account Created!</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--on-surface-variant)', marginBottom: '1.5rem' }}>
                  The account has been created successfully. Share these login details with the resident:
                </p>

                <div style={{ background: 'var(--surface-low)', padding: '1.25rem', borderRadius: '1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem', textAlign: 'left', border: '1px solid rgba(172,179,183,0.15)', marginBottom: '1.75rem' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Student ID / Username</span>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--on-surface)', marginTop: '0.15rem', background: 'var(--surface)', padding: '0.5rem 0.75rem', borderRadius: '0.5rem', border: '1px solid var(--outline-variant)', fontFamily: 'monospace' }}>
                      {createdStudent.studentId}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Temporary Password</span>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--on-surface)', marginTop: '0.15rem', background: 'var(--surface)', padding: '0.5rem 0.75rem', borderRadius: '0.5rem', border: '1px solid var(--outline-variant)', fontFamily: 'monospace' }}>
                      {createdStudent.password}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Allocated Room & Bed</span>
                    <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0060ad', marginTop: '0.15rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Home size={16} />
                      {createdStudent.assignedRoom} {createdStudent.assignedBed ? `(Bed ${createdStudent.assignedBed})` : ''}
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={handleClose} 
                  style={{
                    width: '100%',
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    color: '#ffffff',
                    fontWeight: 700,
                    padding: '0.75rem',
                    borderRadius: '0.75rem',
                    border: 'none',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)',
                    transition: 'all 200ms ease',
                    cursor: 'pointer',
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 6px 16px rgba(16, 185, 129, 0.35)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.transform = 'none';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.25)';
                  }}
                >
                  Done & Refresh List
                </Button>
              </div>
            ) : (
              /* Create Form */
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                
                {/* Resident Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--on-surface-variant)' }}>Full Name</label>
                  <input 
                    name="name" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required 
                    placeholder="Enter resident's full name"
                    className="form-input" 
                    style={{ width: '100%', padding: '0.625rem 0.85rem', borderRadius: '0.75rem', border: '1px solid var(--outline)', background: 'var(--surface-low)', color: 'var(--on-surface)' }} 
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--on-surface-variant)' }}>Email Address</label>
                  <input 
                    name="email" 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required 
                    placeholder="e.g. resident@example.com"
                    className="form-input" 
                    style={{ width: '100%', padding: '0.625rem 0.85rem', borderRadius: '0.75rem', border: '1px solid var(--outline)', background: 'var(--surface-low)', color: 'var(--on-surface)' }} 
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--on-surface-variant)' }}>Temporary Password</label>
                  <input 
                    name="password" 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required 
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    className="form-input" 
                    style={{ width: '100%', padding: '0.625rem 0.85rem', borderRadius: '0.75rem', border: '1px solid var(--outline)', background: 'var(--surface-low)', color: 'var(--on-surface)' }} 
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--on-surface-variant)' }}>Aadhar Number</label>
                    <span style={{ fontSize: '0.75rem', color: 'var(--outline)', fontWeight: 500 }}>Optional</span>
                  </div>
                  <input 
                    name="aadharNumber" 
                    value={aadharNumber}
                    onChange={(e) => setAadharNumber(e.target.value)}
                    maxLength={12}
                    placeholder="12-digit UIDAI number"
                    className="form-input" 
                    style={{ width: '100%', padding: '0.625rem 0.85rem', borderRadius: '0.75rem', border: '1px solid var(--outline)', background: 'var(--surface-low)', color: 'var(--on-surface)' }} 
                  />
                </div>

                {/* Room Assignment Toggle Banner */}
                <div 
                  onClick={() => setAssignRoom(!assignRoom)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.85rem 1.1rem',
                    background: assignRoom ? 'rgba(0, 96, 173, 0.08)' : 'var(--surface-low)',
                    borderRadius: '1rem',
                    border: assignRoom ? '1.5px solid rgba(0, 96, 173, 0.4)' : '1px solid var(--outline-variant)',
                    cursor: 'pointer',
                    transition: 'all 200ms ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                    <Home size={18} style={{ color: assignRoom ? '#0060ad' : 'var(--outline)' }} />
                    <div>
                      <p style={{ fontSize: '0.875rem', fontWeight: 700, color: assignRoom ? '#0060ad' : 'var(--on-surface)' }}>Assign Room Instantly</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>Allocate a live slot during account setup</p>
                    </div>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={assignRoom}
                    onChange={() => {}} // handled by div click
                    style={{ width: '18px', height: '18px', accentColor: '#0060ad', cursor: 'pointer' }}
                  />
                </div>

                {/* Room Allocation Form Details */}
                {assignRoom && (
                  <div style={{ padding: '1rem 1.25rem', background: 'var(--surface-low)', borderRadius: '1rem', border: '1px solid var(--outline-variant)', display: 'flex', flexDirection: 'column', gap: '1rem', animation: 'fadeIn 200ms ease-out' }}>
                    
                    {/* Room Attributes Filter */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)' }}>AC Option</label>
                        <select 
                          value={filterAc}
                          onChange={(e) => {
                            setFilterAc(e.target.value as any);
                            setSelectedRoomId('none');
                          }}
                          style={{ padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--outline)', background: 'var(--surface)', fontSize: '0.85rem' }}
                        >
                          <option value="all">All Rooms</option>
                          <option value="ac">AC Rooms Only</option>
                          <option value="non-ac">Non-AC Only</option>
                        </select>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface-variant)' }}>Sharing Type</label>
                        <select 
                          value={filterSharing}
                          onChange={(e) => {
                            setFilterSharing(e.target.value as any);
                            setSelectedRoomId('none');
                          }}
                          style={{ padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--outline)', background: 'var(--surface)', fontSize: '0.85rem' }}
                        >
                          <option value="all">All Types</option>
                          <option value="single">Single Sharing</option>
                          <option value="double">Double Sharing</option>
                          <option value="triple">Triple Sharing</option>
                        </select>
                      </div>
                    </div>

                    {/* Room Number Dropdown */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--on-surface-variant)' }}>Select Available Room</label>
                      <select 
                        value={selectedRoomId}
                        onChange={(e) => {
                          setSelectedRoomId(e.target.value);
                          setSelectedBed('');
                        }}
                        required={assignRoom}
                        style={{ padding: '0.625rem', borderRadius: '0.75rem', border: '1px solid var(--outline)', background: 'var(--surface)', fontSize: '0.875rem', width: '100%' }}
                      >
                        <option value="none" disabled>-- Choose Room --</option>
                        {filteredRooms.map((room) => (
                          <option key={room.id} value={room.id}>
                            Room {room.roomNumber} (Floor {room.floor} · {room.type.toUpperCase()} · {room.ac ? 'AC' : 'Non-AC'} · {room.occupantsCount}/{room.capacity} occupied)
                          </option>
                        ))}
                      </select>
                      
                      {filteredRooms.length === 0 && (
                        <p style={{ fontSize: '0.75rem', color: '#b45309', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', fontWeight: 500 }}>
                          <Info size={12} />
                          No vacant rooms match your filter.
                        </p>
                      )}
                    </div>

                    {/* Bed Selection Dropdown */}
                    {assignRoom && selectedRoomId !== 'none' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--on-surface-variant)' }}>Select Bed</label>
                        <select
                          value={selectedBed}
                          onChange={(e) => setSelectedBed(e.target.value)}
                          required={assignRoom}
                          style={{ padding: '0.625rem', borderRadius: '0.75rem', border: '1px solid var(--outline)', background: 'var(--surface)', fontSize: '0.875rem', width: '100%' }}
                        >
                          <option value="" disabled>-- Choose Bed --</option>
                          {availableBeds.map((bed) => (
                            <option key={bed} value={bed}>
                              Bed {bed}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '1rem', marginTop: '1.25rem' }}>
                  <Button 
                    type="button" 
                    variant="ghost" 
                    onClick={() => setOpen(false)} 
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      borderRadius: '0.75rem',
                      fontWeight: 700,
                      border: '1px solid var(--outline-variant)',
                      background: 'transparent',
                      color: 'var(--on-surface-variant)',
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </Button>
                  
                  <Button 
                    type="submit" 
                    loading={loading} 
                    style={{
                      flex: 1,
                      background: 'linear-gradient(135deg, #0060ad, #0076db)',
                      color: '#ffffff',
                      fontWeight: 700,
                      padding: '0.75rem',
                      borderRadius: '0.75rem',
                      border: 'none',
                      boxShadow: '0 4px 12px rgba(0, 96, 173, 0.25)',
                      transition: 'all 200ms ease',
                      cursor: 'pointer',
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.transform = 'translateY(-1px)';
                      e.currentTarget.style.boxShadow = '0 6px 16px rgba(0, 96, 173, 0.35)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 96, 173, 0.25)';
                    }}
                  >
                    {loading ? 'Creating...' : 'Create Account'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
