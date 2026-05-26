'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Building2, Users, Thermometer, Layers, Plus, Pencil, Trash2, X, CheckCircle, Info } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';

interface Student {
  id: string;
  name: string;
  email: string | null;
  studentId: string;
}

interface Room {
  id: string;
  roomNumber: string;
  floor: number;
  type: 'single' | 'double' | 'triple';
  ac: boolean;
  rentAmount: number;
  status: 'available' | 'partially_occupied' | 'full' | 'maintenance';
  description: string | null;
  amenities: string[] | null;
  students: Student[];
}

interface RoomsManagerProps {
  initialRooms: Room[];
}

export default function RoomsManager({ initialRooms }: RoomsManagerProps) {
  const [roomsList, setRoomsList] = useState<Room[]>(initialRooms);
  
  // Modals / forms state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  
  // Form fields
  const [roomNumber, setRoomNumber] = useState('');
  const [floor, setFloor] = useState(1);
  const [type, setType] = useState<'single' | 'double' | 'triple'>('single');
  const [ac, setAc] = useState(false);
  const [rentAmount, setRentAmount] = useState(5000);
  const [status, setStatus] = useState<'available' | 'partially_occupied' | 'full' | 'maintenance'>('available');
  const [description, setDescription] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAc, setFilterAc] = useState<'all' | 'ac' | 'non-ac'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'available' | 'partially_occupied' | 'full' | 'maintenance'>('all');
  const [filterType, setFilterType] = useState<'all' | 'single' | 'double' | 'triple'>('all');

  // Available amenities presets
  const amenitiesPresets = ['WiFi', 'Attached Bathroom', 'Study Table', 'Wardrobe', 'Daily Cleaning', 'Geyser', 'Balcony'];

  const typeCapacity = { single: 1, double: 2, triple: 3 };

  const filteredRooms = roomsList.filter(room => {
    // 1. Search Query
    const query = searchQuery.toLowerCase();
    const matchesSearch = searchQuery === '' || 
      room.roomNumber.toLowerCase().includes(query) ||
      (room.description && room.description.toLowerCase().includes(query)) ||
      room.students.some(s => s.name.toLowerCase().includes(query));

    // 2. AC Filter
    const matchesAc = filterAc === 'all' || 
      (filterAc === 'ac' && room.ac) || 
      (filterAc === 'non-ac' && !room.ac);

    // 3. Status Filter
    const matchesStatus = filterStatus === 'all' || room.status === filterStatus;

    // 4. Type Filter
    const matchesType = filterType === 'all' || room.type === filterType;

    return matchesSearch && matchesAc && matchesStatus && matchesType;
  });

  // Calculate summary metrics
  const totalRooms = roomsList.length;
  const available = roomsList.filter(r => r.status === 'available').length;
  const partiallyOccupied = roomsList.filter(r => r.status === 'partially_occupied').length;
  const full = roomsList.filter(r => r.status === 'full').length;
  const maintenance = roomsList.filter(r => r.status === 'maintenance').length;

  function openCreateModal() {
    setModalMode('create');
    setEditingRoomId(null);
    setRoomNumber('');
    setFloor(1);
    setType('single');
    setAc(false);
    setRentAmount(5000);
    setStatus('available');
    setDescription('');
    setSelectedAmenities([]);
    setFormError('');
    setIsModalOpen(true);
  }

  function openEditModal(room: Room) {
    setModalMode('edit');
    setEditingRoomId(room.id);
    setRoomNumber(room.roomNumber);
    setFloor(room.floor);
    setType(room.type);
    setAc(room.ac);
    setRentAmount(room.rentAmount);
    setStatus(room.status);
    setDescription(room.description || '');
    setSelectedAmenities(room.amenities || []);
    setFormError('');
    setIsModalOpen(true);
  }

  function handleAmenityToggle(amenity: string) {
    if (selectedAmenities.includes(amenity)) {
      setSelectedAmenities(selectedAmenities.filter(a => a !== amenity));
    } else {
      setSelectedAmenities([...selectedAmenities, amenity]);
    }
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setLoading(true);

    if (!roomNumber.trim()) {
      setFormError('Room number is required');
      setLoading(false);
      return;
    }

    const payload = {
      roomNumber,
      floor: Number(floor),
      type,
      ac,
      rentAmount: Number(rentAmount),
      status,
      description: description || null,
      amenities: selectedAmenities.length > 0 ? selectedAmenities : null,
    };

    try {
      const url = modalMode === 'create' ? '/api/admin/rooms' : `/api/admin/rooms/${editingRoomId}`;
      const method = modalMode === 'create' ? 'POST' : 'PATCH';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        setFeedback({ 
          text: data.message || (modalMode === 'create' ? 'Room created successfully!' : 'Room updated successfully!'), 
          type: 'success' 
        });
        
        // Refresh local room states
        setTimeout(() => {
          window.location.reload();
        }, 1000);
        
        setIsModalOpen(false);
      } else {
        setFormError(data.error || 'Failed to save room details');
      }
    } catch (err) {
      console.error(err);
      setFormError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteRoom(roomId: string, roomNum: string, occupantsCount: number) {
    if (occupantsCount > 0) {
      alert(`Cannot delete Room ${roomNum} because it currently has ${occupantsCount} resident(s). Please unassign them first from their student detail pages.`);
      return;
    }

    if (!confirm(`Are you sure you want to permanently delete Room ${roomNum}?`)) {
      return;
    }

    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/rooms/${roomId}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (res.ok) {
        setFeedback({ text: data.message || `Room ${roomNum} deleted successfully`, type: 'success' });
        setRoomsList(roomsList.filter(r => r.id !== roomId));
      } else {
        setFeedback({ text: data.error || 'Failed to delete room', type: 'error' });
      }
    } catch (err) {
      console.error(err);
      setFeedback({ text: 'Network error. Failed to delete room.', type: 'error' });
    }
  }

  return (
    <div className="p-4 md:p-8 max-w-[1200px] w-full mx-auto">
      {/* Top Feedback Banner */}
      {feedback && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          padding: '0.875rem 1.25rem',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.9rem',
          fontWeight: 600,
          background: feedback.type === 'success' ? '#d1fae5' : '#fee2e2',
          color: feedback.type === 'success' ? '#1a7f4e' : '#a83836',
          border: `1px solid ${feedback.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
          marginBottom: '1.5rem',
          animation: 'fadeIn 300ms ease'
        }}>
          {feedback.type === 'success' ? <CheckCircle size={18} /> : <Info size={18} />}
          <span>{feedback.text}</span>
          <button 
            onClick={() => setFeedback(null)} 
            style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 'bold' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--on-surface)', letterSpacing: '-0.03em' }}>Rooms Management</h1>
          <p style={{ color: 'var(--on-surface-variant)', marginTop: '0.25rem', fontSize: '0.9rem' }}>{totalRooms} total rooms registered</p>
        </div>
        <Button 
          onClick={openCreateModal}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.6rem 1.25rem',
            fontWeight: 700,
            borderRadius: '9999px',
            background: 'linear-gradient(135deg, var(--primary-light), var(--primary))',
            boxShadow: 'var(--shadow-card)'
          }}
        >
          <Plus size={16} />
          Create New Room
        </Button>
      </div>

      {/* Summary Bar */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        {[
          { label: 'Available', count: available, color: '#1a7f4e', bg: '#d1fae5' },
          { label: 'Partially Occupied', count: partiallyOccupied, color: '#0060ad', bg: '#dbeafe' },
          { label: 'Full', count: full, color: '#a83836', bg: '#fee2e2' },
          { label: 'Maintenance', count: maintenance, color: '#b45309', bg: '#fef3c7' },
        ].map(({ label, count, color, bg }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1rem', borderRadius: '9999px', background: bg, color }}>
            <span style={{ fontWeight: 800, fontSize: '1rem' }}>{count}</span>
            <span style={{ fontWeight: 600, fontSize: '0.8rem' }}>{label}</span>
          </div>
        ))}
      </div>

      {/* Search & Filters Controls */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1rem',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '2rem',
        background: 'var(--surface-low)',
        padding: '1.25rem',
        borderRadius: '1rem',
        border: '1px solid rgba(0,0,0,0.04)'
      }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1', minWidth: '260px', maxWidth: '400px' }}>
          <input
            className="form-input"
            placeholder="Search by Room Number or Resident Name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '1rem', background: 'white' }}
          />
        </div>

        {/* Filters Panel */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          {/* Status */}
          <select
            className="form-input"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            style={{ width: '170px', background: 'white', fontSize: '0.85rem' }}
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="partially_occupied">Partially Occupied</option>
            <option value="full">Full</option>
            <option value="maintenance">Maintenance</option>
          </select>

          {/* AC */}
          <select
            className="form-input"
            value={filterAc}
            onChange={(e) => setFilterAc(e.target.value as any)}
            style={{ width: '130px', background: 'white', fontSize: '0.85rem' }}
          >
            <option value="all">All Room Types</option>
            <option value="ac">AC Rooms</option>
            <option value="non-ac">Non-AC Rooms</option>
          </select>

          {/* Sharing Type */}
          <select
            className="form-input"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as any)}
            style={{ width: '140px', background: 'white', fontSize: '0.85rem' }}
          >
            <option value="all">All Capacities</option>
            <option value="single">Single Sharing</option>
            <option value="double">Double Sharing</option>
            <option value="triple">Triple Sharing</option>
          </select>
        </div>
      </div>

      {/* Rooms Grid */}
      {filteredRooms.length === 0 ? (
        <Card style={{ padding: '4rem 2rem', textAlign: 'center' }}>
          <Building2 size={48} style={{ color: 'var(--outline-variant)', margin: '0 auto 1rem' }} />
          <p style={{ fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.5rem' }}>No rooms matched your query</p>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem' }}>Try clearing filters or search queries above.</p>
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
          {filteredRooms.map((room) => {
            const capacity = typeCapacity[room.type] || 1;
            const occupancy = room.students.length;

            return (
              <div
                key={room.id}
                style={{ 
                  background: 'white', 
                  borderRadius: '1.25rem', 
                  overflow: 'hidden', 
                  boxShadow: 'var(--shadow-card)', 
                  border: '1px solid rgba(172,179,183,0.15)', 
                  transition: 'all 300ms ease',
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative'
                }}
              >
                {/* Color bar at top based on status */}
                <div style={{ 
                  height: 5, 
                  background: room.status === 'available' 
                    ? '#1a7f4e' 
                    : room.status === 'partially_occupied'
                    ? '#0060ad'
                    : room.status === 'full'
                    ? '#a83836' 
                    : '#b45309' 
                }} />
                
                <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  {/* Title and Badge */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div>
                      <Link href={`/admin/rooms/${room.id}`} style={{ textDecoration: 'none' }}>
                        <p style={{ fontWeight: 800, fontSize: '1.25rem', color: 'var(--on-surface)', cursor: 'pointer' }} className="gradient-text">
                          Room {room.roomNumber}
                        </p>
                      </Link>
                      <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', marginTop: '0.1rem', fontWeight: 600 }}>
                        Floor {room.floor}
                      </p>
                    </div>
                    <Badge variant={room.status as any}>{room.status.replace('_', ' ')}</Badge>
                  </div>

                  {/* Room metadata tags */}
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', padding: '0.2rem 0.5rem', background: 'var(--surface-low)', borderRadius: '9999px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>
                      <Users size={12} />
                      <span style={{ textTransform: 'capitalize' }}>{room.type} sharing</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', padding: '0.2rem 0.5rem', background: 'var(--surface-low)', borderRadius: '9999px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>
                      <Thermometer size={12} />
                      {room.ac ? 'AC' : 'Non-AC'}
                    </div>
                  </div>

                  {/* Occupancy Progress Bar */}
                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--on-surface-variant)' }}>
                      <span>Beds Assigned</span>
                      <span>{occupancy}/{capacity} Filled</span>
                    </div>
                    <div style={{ height: 6, background: 'var(--surface-low)', borderRadius: '9999px', overflow: 'hidden' }}>
                      <div style={{ 
                        height: '100%', 
                        width: `${(occupancy / capacity) * 100}%`, 
                        background: 'linear-gradient(135deg, var(--primary), var(--primary-light))', 
                        borderRadius: '9999px' 
                      }} />
                    </div>
                  </div>

                  {/* Bed Capacity explicit breakdown */}
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: '1fr 1fr 1fr', 
                    gap: '0.25rem', 
                    marginBottom: '1rem', 
                    background: 'var(--surface-low)', 
                    padding: '0.6rem', 
                    borderRadius: '0.75rem', 
                    textAlign: 'center', 
                    fontSize: '0.8rem' 
                  }}>
                    <div>
                      <p style={{ fontWeight: 700, color: 'var(--on-surface-variant)', fontSize: '0.65rem', textTransform: 'uppercase' }}>Total Beds</p>
                      <p style={{ fontWeight: 800, color: 'var(--on-surface)', fontSize: '0.9rem', marginTop: '0.15rem' }}>{capacity}</p>
                    </div>
                    <div>
                      <p style={{ fontWeight: 700, color: '#991b1b', fontSize: '0.65rem', textTransform: 'uppercase' }}>Occupied</p>
                      <p style={{ fontWeight: 800, color: '#7f1d1d', fontSize: '0.9rem', marginTop: '0.15rem' }}>{occupancy}</p>
                    </div>
                    <div>
                      <p style={{ fontWeight: 700, color: '#166534', fontSize: '0.65rem', textTransform: 'uppercase' }}>Vacant</p>
                      <p style={{ fontWeight: 800, color: '#14532d', fontSize: '0.9rem', marginTop: '0.15rem' }}>{Math.max(0, capacity - occupancy)}</p>
                    </div>
                  </div>

                  {/* Resident names */}
                  {room.students.length > 0 && (
                    <div style={{ marginBottom: '1.25rem', background: 'var(--surface-low)', padding: '0.6rem 0.8rem', borderRadius: '0.75rem' }}>
                      <p style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--on-surface-variant)', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Residents</p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                        {room.students.map((s) => (
                          <p key={s.id} style={{ fontSize: '0.8rem', color: 'var(--on-surface)', fontWeight: 700 }}>• {s.name}</p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Pricing and Action Buttons */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.875rem', borderTop: '1px solid var(--surface-low)', marginTop: 'auto' }}>
                    <span style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary)' }}>
                      {formatCurrency(room.rentAmount)}
                      <span style={{ fontSize: '0.7rem', fontWeight: 500, color: 'var(--on-surface-variant)' }}>/mo</span>
                    </span>
                    
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button 
                        onClick={() => openEditModal(room)}
                        title="Edit Room"
                        style={{
                          width: '1.8rem',
                          height: '1.8rem',
                          borderRadius: '0.4rem',
                          border: '1px solid var(--outline-variant)',
                          background: 'white',
                          color: 'var(--on-surface-variant)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transition: 'all 200ms ease'
                        }}
                      >
                        <Pencil size={12} />
                      </button>
                      <button 
                        onClick={() => handleDeleteRoom(room.id, room.roomNumber, occupancy)}
                        title="Delete Room"
                        style={{
                          width: '1.8rem',
                          height: '1.8rem',
                          borderRadius: '0.4rem',
                          border: '1px solid #fee2e2',
                          background: 'white',
                          color: '#a83836',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transition: 'all 200ms ease'
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE & EDIT DIALOG MODAL */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(10, 22, 40, 0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1.5rem',
          animation: 'fadeIn 200ms ease'
        }}>
          <div style={{
            background: 'white',
            borderRadius: 'var(--radius-xl)',
            width: '100%',
            maxWidth: '500px',
            boxShadow: 'var(--shadow-elevated)',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.8)',
            animation: 'fadeIn 300ms cubic-bezier(0.4, 0, 0.2, 1)'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid var(--surface-low)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'var(--gradient-hero)',
              color: 'white'
            }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                {modalMode === 'create' ? 'Create New Room' : 'Edit Room Details'}
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleFormSubmit} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {formError && (
                <div style={{ 
                  background: '#fee2e2', 
                  border: '1px solid #fecaca', 
                  color: '#a83836', 
                  padding: '0.75rem', 
                  borderRadius: 'var(--radius-md)', 
                  fontSize: '0.8rem', 
                  fontWeight: 600 
                }}>
                  {formError}
                </div>
              )}

              {/* Room Number & Floor */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  <label className="form-label">Room Number</label>
                  <input
                    type="text"
                    required
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="e.g. 101"
                    className="form-input"
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  <label className="form-label">Floor</label>
                  <select
                    value={floor}
                    onChange={(e) => setFloor(Number(e.target.value))}
                    className="form-input"
                    style={{ background: 'var(--surface-container)' }}
                  >
                    {[1, 2, 3, 4, 5].map(f => (
                      <option key={f} value={f}>Floor {f}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Type & AC */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  <label className="form-label">Sharing Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as 'single' | 'double' | 'triple')}
                    className="form-input"
                    style={{ background: 'var(--surface-container)' }}
                  >
                    <option value="single">Single Sharing</option>
                    <option value="double">Double Sharing</option>
                    <option value="triple">Triple Sharing</option>
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1.25rem' }}>
                  <input
                    type="checkbox"
                    id="ac-checkbox"
                    checked={ac}
                    onChange={(e) => setAc(e.target.checked)}
                    style={{ width: 16, height: 16, cursor: 'pointer' }}
                  />
                  <label htmlFor="ac-checkbox" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--on-surface)', cursor: 'pointer' }}>
                    Air Conditioned (AC)
                  </label>
                </div>
              </div>

              {/* Rent & Status */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  <label className="form-label">Monthly Rent (₹)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={rentAmount}
                    onChange={(e) => setRentAmount(Number(e.target.value))}
                    placeholder="e.g. 6500"
                    className="form-input"
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  <label className="form-label">Room Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="form-input"
                    style={{ background: 'var(--surface-container)' }}
                  >
                    <option value="available">Available</option>
                    <option value="partially_occupied">Partially Occupied</option>
                    <option value="full">Full</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                <label className="form-label">Description (Optional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Premium room with spacious attached balcony"
                  className="form-input"
                  rows={2}
                  style={{ resize: 'none', fontFamily: 'inherit' }}
                />
              </div>

              {/* Amenities */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label className="form-label">Amenities</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {amenitiesPresets.map((amenity) => {
                    const isSelected = selectedAmenities.includes(amenity);
                    return (
                      <button
                        key={amenity}
                        type="button"
                        onClick={() => handleAmenityToggle(amenity)}
                        style={{
                          padding: '0.3rem 0.75rem',
                          borderRadius: '9999px',
                          border: isSelected ? '1px solid var(--primary)' : '1px solid var(--outline-variant)',
                          background: isSelected ? 'rgba(0, 96, 173, 0.08)' : 'white',
                          color: isSelected ? 'var(--primary)' : 'var(--on-surface-variant)',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 150ms ease'
                        }}
                      >
                        {amenity}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer buttons */}
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem', borderTop: '1px solid var(--surface-low)', paddingTop: '1rem' }}>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                  style={{ flex: 1 }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={loading}
                  disabled={loading}
                  style={{ 
                    flex: 1,
                    background: 'linear-gradient(135deg, var(--primary-light), var(--primary))',
                    border: 'none',
                    fontWeight: 700 
                  }}
                >
                  {modalMode === 'create' ? 'Create Room' : 'Save Changes'}
                </Button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
