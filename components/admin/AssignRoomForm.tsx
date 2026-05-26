'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Home, Trash2, Check, AlertCircle } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface RoomOption {
  id: string;
  roomNumber: string;
  floor: number;
  type: string;
  ac: boolean;
  rentAmount: number;
  occupancy: number;
  capacity: number;
  occupiedBeds?: string[];
  status?: string;
}

interface AssignRoomFormProps {
  studentId: string;
  currentRoomId: string | null;
  currentBed?: string | null;
  rooms: RoomOption[];
}

export default function AssignRoomForm({ studentId, currentRoomId, currentBed, rooms }: AssignRoomFormProps) {
  const [assignmentMode, setAssignmentMode] = useState<'existing' | 'new'>('existing');

  // Existing room state
  const [selectedRoomId, setSelectedRoomId] = useState(currentRoomId || '');
  const [selectedBed, setSelectedBed] = useState(currentBed || '');

  // New room fields state
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newAc, setNewAc] = useState<boolean>(false);
  const [newType, setNewType] = useState<'single' | 'double' | 'triple'>('single');
  const [newFloor, setNewFloor] = useState<number>(1);
  const [newRentAmount, setNewRentAmount] = useState<string>('6000');

  // UI state
  const [loading, setLoading] = useState(false);
  const [unassigning, setUnassigning] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isSubmitHovered, setIsSubmitHovered] = useState(false);

  // Available beds logic for existing room selection
  const selectedRoom = rooms.find(r => r.id === selectedRoomId);
  const totalBeds = selectedRoom 
    ? (selectedRoom.type === 'single' ? ['A'] : selectedRoom.type === 'double' ? ['A', 'B'] : ['A', 'B', 'C'])
    : [];
  const occupiedBeds = selectedRoom?.occupiedBeds || [];
  const availableBeds = totalBeds.filter(b => !occupiedBeds.includes(b) || b === currentBed);

  // Validation
  const isNewFormInvalid = !newRoomNumber.trim() || !newRentAmount || Number(newRentAmount) <= 0;
  const isExistingFormInvalid = !selectedRoomId || (totalBeds.length > 0 && !selectedBed);
  const isSubmitDisabled = assignmentMode === 'new' ? isNewFormInvalid : isExistingFormInvalid;

  const handleRoomChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newRoomId = e.target.value;
    setSelectedRoomId(newRoomId);
    if (newRoomId === currentRoomId) {
      setSelectedBed(currentBed || '');
    } else {
      setSelectedBed('');
    }
  };

  const updateDefaultRent = (ac: boolean, type: 'single' | 'double' | 'triple') => {
    if (ac) {
      if (type === 'single') return '8000';
      if (type === 'double') return '6000';
      return '5000';
    } else {
      if (type === 'single') return '6000';
      if (type === 'double') return '4500';
      return '3500';
    }
  };

  const handleAcChange = (acValue: boolean) => {
    setNewAc(acValue);
    setNewRentAmount(updateDefaultRent(acValue, newType));
  };

  const handleTypeChange = (typeValue: 'single' | 'double' | 'triple') => {
    setNewType(typeValue);
    setNewRentAmount(updateDefaultRent(newAc, typeValue));
  };

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    if (assignmentMode === 'new') {
      const roomNumTrimmed = newRoomNumber.trim();
      if (!roomNumTrimmed) {
        setMessage({ text: 'Please enter a room number', type: 'error' });
        return;
      }

      // Check client-side duplicate room number
      const duplicateExists = rooms.some(r => r.roomNumber.toLowerCase() === roomNumTrimmed.toLowerCase());
      if (duplicateExists) {
        setMessage({ text: `Room number ${roomNumTrimmed} already exists`, type: 'error' });
        return;
      }

      const rentNum = Number(newRentAmount);
      if (isNaN(rentNum) || rentNum <= 0) {
        setMessage({ text: 'Please enter a valid rent amount greater than 0', type: 'error' });
        return;
      }

      setLoading(true);

      try {
        const res = await fetch(`/api/admin/students/${studentId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'create_and_assign',
            roomNumber: roomNumTrimmed,
            floor: newFloor,
            type: newType,
            ac: newAc,
            rentAmount: rentNum,
          }),
        });

        const data = await res.json();

        if (res.ok) {
          setMessage({ text: data.message || 'Room created and student assigned successfully!', type: 'success' });
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        } else {
          setMessage({ text: data.error || 'Failed to create room and assign student', type: 'error' });
        }
      } catch (err) {
        console.error(err);
        setMessage({ text: 'Network error. Please try again.', type: 'error' });
      } finally {
        setLoading(false);
      }
    } else {
      // Existing room assignment
      if (!selectedRoomId) {
        setMessage({ text: 'Please select a room first', type: 'error' });
        return;
      }

      const room = rooms.find(r => r.id === selectedRoomId);
      if (!room) {
        setMessage({ text: 'Selected room not found', type: 'error' });
        return;
      }

      if (room.status === 'maintenance' && room.id !== currentRoomId) {
        setMessage({ text: 'Selected room is currently under maintenance', type: 'error' });
        return;
      }

      if (room.occupancy >= room.capacity && room.id !== currentRoomId) {
        setMessage({ text: 'Selected room has reached full capacity', type: 'error' });
        return;
      }

      if (totalBeds.length > 0 && !selectedBed) {
        setMessage({ text: 'Please select a bed first', type: 'error' });
        return;
      }

      if (selectedBed && occupiedBeds.includes(selectedBed) && selectedBed !== currentBed) {
        setMessage({ text: `Bed ${selectedBed} is already occupied`, type: 'error' });
        return;
      }

      setLoading(true);

      try {
        const res = await fetch(`/api/admin/students/${studentId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomId: selectedRoomId, bed: selectedBed }),
        });

        const data = await res.json();

        if (res.ok) {
          setMessage({ text: data.message || 'Room and bed assigned successfully!', type: 'success' });
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        } else {
          setMessage({ text: data.error || 'Failed to assign room', type: 'error' });
        }
      } catch (err) {
        console.error(err);
        setMessage({ text: 'Network error. Please try again.', type: 'error' });
      } finally {
        setLoading(false);
      }
    }
  }

  async function handleUnassign() {
    if (!confirm('Are you sure you want to unassign this student from their room?')) {
      return;
    }

    setMessage(null);
    setUnassigning(true);

    try {
      const res = await fetch(`/api/admin/students/${studentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId: null, bed: null }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ text: data.message || 'Room unassigned successfully!', type: 'success' });
        setSelectedRoomId('');
        setSelectedBed('');
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        setMessage({ text: data.error || 'Failed to unassign room', type: 'error' });
      }
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Network error. Please try again.', type: 'error' });
    } finally {
      setUnassigning(false);
    }
  }

  return (
    <div style={{
      background: 'white',
      borderRadius: '16px',
      border: '1px solid rgba(0, 0, 0, 0.06)',
      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.04), 0 4px 6px -2px rgba(0, 0, 0, 0.02)',
      padding: '1.5rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '1.25rem'
    }}>
      {/* Dynamic Keyframe Slide-in Animation */}
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateY(-20px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}</style>

      {/* Floating Success / Error Toast Overlay */}
      {message && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '1rem 1.25rem',
          borderRadius: '12px',
          fontSize: '0.9rem',
          fontWeight: 600,
          background: message.type === 'success' ? '#ECFDF5' : '#FEF2F2',
          color: message.type === 'success' ? '#065F46' : '#991B1B',
          border: `1px solid ${message.type === 'success' ? '#A7F3D0' : '#FCA5A5'}`,
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          animation: 'slideIn 0.3s ease-out'
        }}>
          {message.type === 'success' ? <Check size={18} style={{ color: '#10B981' }} /> : <AlertCircle size={18} style={{ color: '#EF4444' }} />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Segmented control toggle */}
      <div style={{
        display: 'flex',
        background: '#F3F4F6',
        padding: '0.25rem',
        borderRadius: '10px',
        gap: '0.25rem',
        border: '1px solid #E5E7EB',
      }}>
        <button
          type="button"
          onClick={() => setAssignmentMode('existing')}
          style={{
            flex: 1,
            padding: '0.5rem',
            borderRadius: '8px',
            fontSize: '0.8rem',
            fontWeight: 600,
            border: 'none',
            cursor: 'pointer',
            background: assignmentMode === 'existing' ? 'white' : 'transparent',
            color: assignmentMode === 'existing' ? '#111827' : '#4B5563',
            boxShadow: assignmentMode === 'existing' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            transition: 'all 0.2s'
          }}
        >
          Select Existing Room
        </button>
        <button
          type="button"
          onClick={() => setAssignmentMode('new')}
          style={{
            flex: 1,
            padding: '0.5rem',
            borderRadius: '8px',
            fontSize: '0.8rem',
            fontWeight: 600,
            border: 'none',
            cursor: 'pointer',
            background: assignmentMode === 'new' ? 'white' : 'transparent',
            color: assignmentMode === 'new' ? '#111827' : '#4B5563',
            boxShadow: assignmentMode === 'new' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            transition: 'all 0.2s'
          }}
        >
          Create New Room
        </button>
      </div>

      {assignmentMode === 'new' ? (
        <form onSubmit={handleAssign} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label className="form-label" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#374151' }}>Room Number *</label>
              <input
                type="text"
                placeholder="e.g. 101, 204"
                value={newRoomNumber}
                onChange={(e) => setNewRoomNumber(e.target.value)}
                className="form-input"
                style={{
                  padding: '0.6rem 0.8rem',
                  borderRadius: '10px',
                  border: '2px solid #E5E7EB',
                  background: 'white',
                  fontSize: '0.9rem',
                  outline: 'none',
                  transition: 'border-color 0.2s'
                }}
                required
              />
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label className="form-label" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#374151' }}>Floor Number</label>
              <input
                type="number"
                min="0"
                value={newFloor}
                onChange={(e) => setNewFloor(Math.max(0, parseInt(e.target.value) || 0))}
                className="form-input"
                style={{
                  padding: '0.6rem 0.8rem',
                  borderRadius: '10px',
                  border: '2px solid #E5E7EB',
                  background: 'white',
                  fontSize: '0.9rem',
                  outline: 'none',
                  transition: 'border-color 0.2s'
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label className="form-label" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#374151' }}>Sharing Type *</label>
              <select
                value={newType}
                onChange={(e) => handleTypeChange(e.target.value as 'single' | 'double' | 'triple')}
                className="form-input"
                style={{
                  padding: '0.6rem 0.8rem',
                  borderRadius: '10px',
                  border: '2px solid #E5E7EB',
                  background: 'white',
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  outline: 'none'
                }}
              >
                <option value="single">Single (1 Bed)</option>
                <option value="double">Double (2 Beds)</option>
                <option value="triple">Triple (3 Beds)</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label className="form-label" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#374151' }}>Climate Control *</label>
              <select
                value={newAc ? 'ac' : 'non-ac'}
                onChange={(e) => handleAcChange(e.target.value === 'ac')}
                className="form-input"
                style={{
                  padding: '0.6rem 0.8rem',
                  borderRadius: '10px',
                  border: '2px solid #E5E7EB',
                  background: 'white',
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  outline: 'none'
                }}
              >
                <option value="non-ac">Non-AC</option>
                <option value="ac">AC</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label className="form-label" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#374151' }}>Monthly Rent (₹) *</label>
            <input
              type="number"
              min="1"
              value={newRentAmount}
              onChange={(e) => setNewRentAmount(e.target.value)}
              className="form-input"
              style={{
                padding: '0.6rem 0.8rem',
                borderRadius: '10px',
                border: '2px solid #E5E7EB',
                background: 'white',
                fontSize: '0.9rem',
                outline: 'none'
              }}
              required
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem' }}>
            <Button
              type="submit"
              loading={loading}
              disabled={isSubmitDisabled || loading || unassigning}
              style={{
                background: isSubmitDisabled 
                  ? '#E5E7EB'
                  : (isSubmitHovered 
                      ? 'linear-gradient(135deg, #4338ca, #7e22ce)' 
                      : 'linear-gradient(135deg, #4f46e5, #9333ea)'),
                color: isSubmitDisabled ? '#9CA3AF' : 'white',
                boxShadow: isSubmitDisabled 
                  ? 'none' 
                  : (isSubmitHovered 
                      ? '0 10px 15px -3px rgba(79, 70, 229, 0.4), 0 4px 6px -2px rgba(79, 70, 229, 0.1)' 
                      : '0 4px 6px -1px rgba(79, 70, 229, 0.2), 0 2px 4px -1px rgba(79, 70, 229, 0.1)'),
                transform: (isSubmitHovered && !isSubmitDisabled && !loading) ? 'translateY(-1.5px)' : 'none',
                transition: 'all 0.2s ease-in-out',
                opacity: loading ? 0.8 : 1,
                cursor: (isSubmitDisabled || loading) ? 'not-allowed' : 'pointer',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '0.875rem',
                border: 'none',
                flex: 1,
                padding: '0.75rem 1.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
              }}
              onMouseEnter={() => setIsSubmitHovered(true)}
              onMouseLeave={() => setIsSubmitHovered(false)}
            >
              <Home size={16} />
              Create Room & Assign
            </Button>
          </div>
        </form>
      ) : (
        rooms.length === 0 ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '1rem',
            borderRadius: '12px',
            background: '#FFFBEB',
            color: '#B45309',
            border: '1px solid #FEF3C7',
            fontSize: '0.875rem',
            fontWeight: 600
          }}>
            <AlertCircle size={18} />
            <span>No rooms available. Please create rooms first.</span>
          </div>
        ) : (
          <form onSubmit={handleAssign} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label className="form-label" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#374151' }}>Select Room</label>
              <select
                value={selectedRoomId}
                onChange={handleRoomChange}
                className="form-input"
                style={{
                  padding: '0.6rem 0.8rem',
                  borderRadius: '10px',
                  border: '2px solid #E5E7EB',
                  background: 'white',
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  outline: 'none'
                }}
              >
                <option value="">-- Choose an Available Room --</option>
                {rooms.map((room) => {
                  const bedsAvailable = room.capacity - room.occupancy;
                  const isMaintenance = room.status === 'maintenance';
                  const isFull = bedsAvailable <= 0;
                  const isDisabled = (isFull || isMaintenance) && room.id !== currentRoomId;
                  
                  let availabilityText = '';
                  if (isMaintenance) {
                    availabilityText = 'Under Maintenance';
                  } else if (isFull) {
                    availabilityText = 'Full';
                  } else {
                    availabilityText = `${bedsAvailable} Bed${bedsAvailable > 1 ? 's' : ''} Available`;
                  }

                  return (
                    <option 
                      key={room.id} 
                      value={room.id} 
                      disabled={isDisabled}
                    >
                      Room {room.roomNumber} • {room.ac ? 'AC' : 'Non-AC'} • {availabilityText}
                    </option>
                  );
                })}
              </select>
            </div>

            {selectedRoomId && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label className="form-label" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#374151' }}>Select Bed</label>
                <select
                  value={selectedBed}
                  onChange={(e) => setSelectedBed(e.target.value)}
                  className="form-input"
                  style={{
                    padding: '0.6rem 0.8rem',
                    borderRadius: '10px',
                    border: '2px solid #E5E7EB',
                    background: 'white',
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    outline: 'none'
                  }}
                >
                  <option value="">-- Choose a Bed --</option>
                  {availableBeds.map((bed) => (
                    <option key={bed} value={bed}>
                      Bed {bed} {bed === currentBed ? '(Current)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem' }}>
              <Button
                type="submit"
                loading={loading}
                disabled={isSubmitDisabled || loading || unassigning || (selectedRoomId === currentRoomId && selectedBed === currentBed)}
                style={{
                  background: isSubmitDisabled 
                    ? '#E5E7EB'
                    : (isSubmitHovered 
                        ? 'linear-gradient(135deg, #4338ca, #7e22ce)' 
                        : 'linear-gradient(135deg, #4f46e5, #9333ea)'),
                  color: isSubmitDisabled ? '#9CA3AF' : 'white',
                  boxShadow: isSubmitDisabled 
                    ? 'none' 
                    : (isSubmitHovered 
                        ? '0 10px 15px -3px rgba(79, 70, 229, 0.4), 0 4px 6px -2px rgba(79, 70, 229, 0.1)' 
                        : '0 4px 6px -1px rgba(79, 70, 229, 0.2), 0 2px 4px -1px rgba(79, 70, 229, 0.1)'),
                  transform: (isSubmitHovered && !isSubmitDisabled && !loading) ? 'translateY(-1.5px)' : 'none',
                  transition: 'all 0.2s ease-in-out',
                  opacity: loading ? 0.8 : 1,
                  cursor: (isSubmitDisabled || loading) ? 'not-allowed' : 'pointer',
                  borderRadius: '12px',
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  border: 'none',
                  flex: 1,
                  padding: '0.75rem 1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                }}
                onMouseEnter={() => setIsSubmitHovered(true)}
                onMouseLeave={() => setIsSubmitHovered(false)}
              >
                <Home size={16} />
                Assign Room & Bed
              </Button>

              {currentRoomId && (
                <Button
                  type="button"
                  variant="outline"
                  loading={unassigning}
                  disabled={loading || unassigning}
                  onClick={handleUnassign}
                  style={{
                    borderColor: '#FCA5A5',
                    color: '#B91C1C',
                    background: '#FEF2F2',
                    padding: '0.75rem 1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    borderRadius: '12px',
                    transition: 'all 0.2s',
                    cursor: 'pointer'
                  }}
                >
                  <Trash2 size={16} />
                  Unassign
                </Button>
              )}
            </div>
          </form>
        )
      )}
    </div>
  );
}
