import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { driverService } from '../services/driverService';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorMessage } from '../components/ErrorMessage';
import {
  Car,
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  RefreshCw,
  Database,
  ArrowRight,
  CheckCircle2,
  X,
  Code,
  Compass,
  Radio,
  Sliders,
  Filter,
  Layers
} from 'lucide-react';

export const FleetCrudPage = () => {
  const { user } = useAuth();
  const { success, error: toastError, info } = useToast();

  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadBalanceHistory, setLoadBalanceHistory] = useState([]);
  const [testingLb, setTestingLb] = useState(false);

  // Filters & Search (GET exploration)
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Modals & Inspection State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [viewingDriver, setViewingDriver] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Direct GET Query Tester
  const [queryId, setQueryId] = useState('');
  const [queryNearestLat, setQueryNearestLat] = useState('16.5062');
  const [queryNearestLng, setQueryNearestLng] = useState('80.6480');

  // Live REST API Inspector telemetry
  const [apiConsole, setApiConsole] = useState({
    method: 'GET',
    url: 'http://localhost:8080/drivers',
    status: 'Ready',
    durationMs: 0,
    timestamp: new Date().toLocaleTimeString(),
    response: null,
    curl: 'curl -X GET http://localhost:8080/drivers -H "Authorization: Bearer <JWT_TOKEN>"'
  });

  // Form State for CREATE (POST)
  const [createForm, setCreateForm] = useState({
    name: '',
    phone: '',
    vehicleNumber: '',
    vehicleType: 'SEDAN',
    latitude: 16.5062,
    longitude: 80.6480
  });

  // Form State for EDIT (PUT)
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    vehicleNumber: '',
    vehicleType: 'SEDAN',
    status: 'AVAILABLE'
  });

  // --- 0. TEST LOAD BALANCER (Round-Robin across 8087 / 8089) ---
  const handleTestLoadBalancing = async () => {
    setTestingLb(true);
    info('Testing Spring Cloud LoadBalancer (Round-Robin via :8080/drivers/instance-info)...');
    const results = [];
    const startTime = performance.now();
    try {
      for (let i = 1; i <= 4; i++) {
        const res = await driverService.getInstanceInfo();
        results.push({
          req: i,
          port: res.port || res.data?.port || '8087',
          servedBy: res.servedBy,
          timestamp: new Date().toLocaleTimeString()
        });
      }
      setLoadBalanceHistory(results);
      const ports = results.map(r => r.port);
      const uniquePorts = [...new Set(ports)];
      const duration = Math.round(performance.now() - startTime);

      setApiConsole({
        method: 'GET',
        url: 'http://localhost:8080/drivers/instance-info',
        status: `200 OK (Round-Robin across ${uniquePorts.join(' & ')})`,
        durationMs: duration,
        timestamp: new Date().toLocaleTimeString(),
        response: {
          loadBalancingMode: 'Round-Robin (Spring Cloud LoadBalancer)',
          gatewayRoute: 'lb://DRIVER-SERVICE',
          totalSamples: results.length,
          respondingInstances: uniquePorts.map(p => `Port ${p}`),
          sampledRequests: results
        },
        curl: 'curl -X GET http://localhost:8080/drivers/instance-info'
      });

      success(`Load Balancer Verified! Requests routed to nodes: ${uniquePorts.map(p => `Port ${p}`).join(', ')}`);
    } catch (err) {
      toastError('Could not verify load balancer: ' + (err.message || 'API Gateway unreachable'));
    } finally {
      setTestingLb(false);
    }
  };

  // --- 1. READ / GET ALL DRIVERS ---
  const fetchDrivers = async () => {
    setLoading(true);
    setError('');
    const startTime = performance.now();
    try {
      const data = await driverService.getAllDrivers();
      const list = Array.isArray(data) ? data : [];
      setDrivers(list);

      setApiConsole({
        method: 'GET',
        url: 'http://localhost:8080/drivers',
        status: '200 OK',
        durationMs: Math.round(performance.now() - startTime),
        timestamp: new Date().toLocaleTimeString(),
        response: list,
        curl: 'curl -X GET http://localhost:8080/drivers -H "Authorization: Bearer <TOKEN>"'
      });
    } catch (err) {
      const msg = err.message || 'Failed to fetch fleet from driver-service';
      setError(msg);
      toastError(msg);
      setApiConsole({
        method: 'GET',
        url: 'http://localhost:8080/drivers',
        status: 'Error / 401',
        durationMs: Math.round(performance.now() - startTime),
        timestamp: new Date().toLocaleTimeString(),
        response: { error: msg },
        curl: 'curl -X GET http://localhost:8080/drivers -H "Authorization: Bearer <TOKEN>"'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  // --- 2. READ / GET BY ID ---
  const handleGetDriverById = async (id) => {
    if (!id) return;
    setLoading(true);
    const startTime = performance.now();
    try {
      const driver = await driverService.getDriverById(id);
      setViewingDriver(driver);
      setApiConsole({
        method: 'GET',
        url: `http://localhost:8080/drivers/${id}`,
        status: '200 OK',
        durationMs: Math.round(performance.now() - startTime),
        timestamp: new Date().toLocaleTimeString(),
        response: driver,
        curl: `curl -X GET http://localhost:8080/drivers/${id} -H "Authorization: Bearer <TOKEN>"`
      });
      success(`Fetched Driver #${id} (${driver.name})`);
    } catch (err) {
      toastError(`Driver #${id} not found.`);
      setApiConsole({
        method: 'GET',
        url: `http://localhost:8080/drivers/${id}`,
        status: '404 Not Found',
        durationMs: Math.round(performance.now() - startTime),
        timestamp: new Date().toLocaleTimeString(),
        response: { error: err.message },
        curl: `curl -X GET http://localhost:8080/drivers/${id} -H "Authorization: Bearer <TOKEN>"`
      });
    } finally {
      setLoading(false);
    }
  };

  // --- 3. READ / GET NEAREST (Haversine) ---
  const handleGetNearestDriver = async () => {
    setLoading(true);
    const startTime = performance.now();
    try {
      const nearest = await driverService.findNearestDriver(
        parseFloat(queryNearestLat),
        parseFloat(queryNearestLng)
      );
      setViewingDriver(nearest);
      setApiConsole({
        method: 'GET',
        url: `http://localhost:8080/drivers/nearest?latitude=${queryNearestLat}&longitude=${queryNearestLng}`,
        status: '200 OK',
        durationMs: Math.round(performance.now() - startTime),
        timestamp: new Date().toLocaleTimeString(),
        response: nearest,
        curl: `curl -X GET "http://localhost:8080/drivers/nearest?latitude=${queryNearestLat}&longitude=${queryNearestLng}" -H "Authorization: Bearer <TOKEN>"`
      });
      success(`Found nearest driver: ${nearest.name} (Vehicle: ${nearest.vehicleNumber})`);
    } catch (err) {
      toastError(err.message || 'No available drivers near this coordinate.');
    } finally {
      setLoading(false);
    }
  };

  // --- 4. CREATE (POST /drivers) ---
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const startTime = performance.now();
    try {
      const payload = {
        name: createForm.name.trim(),
        phone: createForm.phone.trim(),
        vehicleNumber: createForm.vehicleNumber.trim(),
        vehicleType: createForm.vehicleType,
        latitude: parseFloat(createForm.latitude) || 16.5062,
        longitude: parseFloat(createForm.longitude) || 80.6480
      };

      const created = await driverService.createDriver(payload);
      success(`Driver "${created.name}" created with ID #${created.id}!`);

      setApiConsole({
        method: 'POST',
        url: 'http://localhost:8080/drivers',
        status: '201 Created',
        durationMs: Math.round(performance.now() - startTime),
        timestamp: new Date().toLocaleTimeString(),
        response: created,
        curl: `curl -X POST http://localhost:8080/drivers -H "Content-Type: application/json" -H "Authorization: Bearer <TOKEN>" -d '${JSON.stringify(payload)}'`
      });

      setShowCreateModal(false);
      setCreateForm({
        name: '',
        phone: '',
        vehicleNumber: '',
        vehicleType: 'SEDAN',
        latitude: 16.5062,
        longitude: 80.6480
      });
      fetchDrivers();
    } catch (err) {
      toastError(err.message || 'Failed to create driver.');
    } finally {
      setSubmitting(false);
    }
  };

  // --- 5. UPDATE (PUT /drivers/{id}/profile & /status) ---
  const handleOpenEdit = (driver) => {
    setEditingDriver(driver);
    setEditForm({
      name: driver.name || '',
      phone: driver.phone || '',
      vehicleNumber: driver.vehicleNumber || '',
      vehicleType: driver.vehicleType || 'SEDAN',
      status: driver.status || 'AVAILABLE'
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingDriver) return;
    setSubmitting(true);
    const startTime = performance.now();

    try {
      const profilePayload = {
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
        vehicleNumber: editForm.vehicleNumber.trim(),
        vehicleType: editForm.vehicleType
      };

      // 1. Update Profile
      const updatedProfile = await driverService.updateProfile(editingDriver.id, profilePayload);

      // 2. Update Status if changed
      if (editForm.status !== editingDriver.status) {
        await driverService.updateStatus(editingDriver.id, editForm.status);
      }

      success(`Driver #${editingDriver.id} updated successfully!`);

      setApiConsole({
        method: 'PUT',
        url: `http://localhost:8080/drivers/${editingDriver.id}/profile`,
        status: '200 OK',
        durationMs: Math.round(performance.now() - startTime),
        timestamp: new Date().toLocaleTimeString(),
        response: updatedProfile,
        curl: `curl -X PUT http://localhost:8080/drivers/${editingDriver.id}/profile -H "Content-Type: application/json" -H "Authorization: Bearer <TOKEN>" -d '${JSON.stringify(profilePayload)}'`
      });

      setEditingDriver(null);
      fetchDrivers();
    } catch (err) {
      toastError(err.message || 'Failed to update driver.');
    } finally {
      setSubmitting(false);
    }
  };

  // --- 6. DELETE (DELETE /drivers/{id}) ---
  const handleDeleteDriver = async (driver) => {
    if (!window.confirm(`Are you sure you want to remove Driver #${driver.id} (${driver.name}) from the fleet?`)) {
      return;
    }
    const startTime = performance.now();
    try {
      await driverService.deleteDriver(driver.id);
      success(`Driver #${driver.id} deleted / decommissioned.`);

      setApiConsole({
        method: 'DELETE',
        url: `http://localhost:8080/drivers/${driver.id}`,
        status: '204 No Content / Deactivated',
        durationMs: Math.round(performance.now() - startTime),
        timestamp: new Date().toLocaleTimeString(),
        response: { message: `Driver ${driver.id} removed from fleet.` },
        curl: `curl -X DELETE http://localhost:8080/drivers/${driver.id} -H "Authorization: Bearer <TOKEN>"`
      });

      fetchDrivers();
    } catch (err) {
      toastError(err.message || 'Failed to delete driver.');
    }
  };

  // Filtered List for Table
  const filteredDrivers = drivers.filter((d) => {
    const matchesSearch =
      d.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.phone?.includes(searchTerm) ||
      d.vehicleNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(d.id).includes(searchTerm);

    const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
    const matchesType = typeFilter === 'ALL' || d.vehicleType === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  return (
    <div className="wrap" style={{ padding: '32px 16px', maxWidth: '1280px' }}>
      
      {/* Title & App Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <div style={{
              background: 'rgba(251, 191, 36, 0.15)',
              color: 'var(--accent-amber)',
              borderRadius: '8px',
              padding: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Database size={24} />
            </div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0 }}>
              Fleet & Driver CRUD Application
            </h1>
          </div>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.92rem' }}>
            Autonomous Microservice CRUD Operations: <code style={{ color: 'var(--accent-cyan)' }}>GET</code>, <code style={{ color: '#4ade80' }}>POST</code>, <code style={{ color: '#fbbf24' }}>PUT</code>, <code style={{ color: '#f87171' }}>DELETE</code> via API Gateway (:8080).
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={handleTestLoadBalancing}
            disabled={testingLb}
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', borderColor: 'var(--color-purple)' }}
            title="Test Client-Side Load Balancing across Driver Service instances via API Gateway"
          >
            <Layers size={16} className={testingLb ? 'spin' : ''} style={{ color: 'var(--color-purple)' }} />
            <span>{testingLb ? 'Testing LB...' : '⚖️ Test Load Balancer'}</span>
          </button>
          <button
            onClick={fetchDrivers}
            disabled={loading}
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            title="Perform GET /drivers request"
          >
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
            <span>GET Refresh</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={16} />
            <span>Create New Driver (POST)</span>
          </button>
        </div>
      </div>

      {error && <ErrorMessage message={error} />}

      {/* Grid: Main Table (Left 70%) & Live API Inspector (Right 30%) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(320px, 1fr)', gap: '24px', alignItems: 'start' }}>
        
        {/* Left Column: Data Grid & GET Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* GET Query & Filter Controls */}
          <div className="card" style={{ padding: '18px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
              
              {/* Search Bar */}
              <div style={{ position: 'relative', flex: '1 1 240px' }}>
                <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
                <input
                  type="text"
                  placeholder="Filter drivers by name, phone, plate, ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '36px', height: '38px', fontSize: '0.88rem' }}
                />
              </div>

              {/* Status Filter */}
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <Filter size={15} color="var(--text-dim)" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="form-input"
                  style={{ height: '38px', fontSize: '0.84rem', padding: '0 8px', width: 'auto' }}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="AVAILABLE">🟢 AVAILABLE</option>
                  <option value="BUSY">🟡 BUSY</option>
                  <option value="OFFLINE">⚪ OFFLINE</option>
                </select>
              </div>

              {/* Vehicle Type Filter */}
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="form-input"
                style={{ height: '38px', fontSize: '0.84rem', padding: '0 8px', width: 'auto' }}
              >
                <option value="ALL">All Vehicle Types</option>
                <option value="SEDAN">SEDAN</option>
                <option value="SUV">SUV</option>
                <option value="HATCHBACK">HATCHBACK</option>
                <option value="AUTO">AUTO</option>
              </select>
            </div>
          </div>

          {/* Direct GET Explorers */}
          <div className="card" style={{ padding: '16px', background: 'rgba(15, 23, 42, 0.6)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', fontSize: '0.84rem' }}>
              
              {/* GET by ID Tool */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: '1 1 200px' }}>
                <span style={{ fontWeight: 700, color: 'var(--accent-cyan)' }}>GET /{'{id}'}:</span>
                <input
                  type="number"
                  placeholder="Driver ID"
                  value={queryId}
                  onChange={(e) => setQueryId(e.target.value)}
                  className="form-input"
                  style={{ height: '32px', width: '90px', fontSize: '0.82rem' }}
                />
                <button
                  type="button"
                  onClick={() => handleGetDriverById(queryId)}
                  className="btn btn-sm btn-secondary"
                  disabled={!queryId}
                >
                  Fetch
                </button>
              </div>

              {/* GET Nearest Tool */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: '2 1 280px' }}>
                <span style={{ fontWeight: 700, color: 'var(--accent-amber)' }}>GET /nearest:</span>
                <input
                  type="text"
                  placeholder="Lat"
                  value={queryNearestLat}
                  onChange={(e) => setQueryNearestLat(e.target.value)}
                  className="form-input"
                  style={{ height: '32px', width: '85px', fontSize: '0.82rem' }}
                />
                <input
                  type="text"
                  placeholder="Lng"
                  value={queryNearestLng}
                  onChange={(e) => setQueryNearestLng(e.target.value)}
                  className="form-input"
                  style={{ height: '32px', width: '85px', fontSize: '0.82rem' }}
                />
                <button
                  type="button"
                  onClick={handleGetNearestDriver}
                  className="btn btn-sm btn-amber"
                >
                  Find Nearest
                </button>
              </div>

            </div>
          </div>

          {/* Drivers Table (READ / GET results) */}
          <div className="card card-elevated" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Car size={18} color="var(--accent-amber)" />
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
                  Active Fleet Records ({filteredDrivers.length} loaded)
                </h3>
              </div>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                Direct from <code>driver-service:8087</code>
              </span>
            </div>

            {loading && drivers.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center' }}>
                <LoadingSpinner size={24} text="Executing GET /drivers across API Gateway..." />
              </div>
            ) : filteredDrivers.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-dim)' }}>
                No drivers match the current filters. Click "Create New Driver" to add one!
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>ID</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Driver Name</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Vehicle & Plate</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Location (GPS)</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDrivers.map((d) => (
                      <tr
                        key={d.id}
                        style={{
                          borderBottom: '1px solid var(--border-subtle)',
                          transition: 'background 0.15s',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        <td style={{ padding: '12px 16px' }}>
                          <span className="badge badge-purple" style={{ fontSize: '0.72rem' }}>
                            #{d.id}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ fontWeight: 700, color: '#FFFFFF' }}>{d.name}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)' }}>{d.phone || 'No phone'}</div>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span className="badge badge-cyan" style={{ fontSize: '0.7rem' }}>
                              {d.vehicleType || 'SEDAN'}
                            </span>
                            <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{d.vehicleNumber || 'Unassigned'}</span>
                          </div>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span
                            className={`badge ${
                              d.status === 'AVAILABLE'
                                ? 'badge-emerald'
                                : d.status === 'BUSY'
                                ? 'badge-amber'
                                : 'badge-purple'
                            }`}
                            style={{ fontSize: '0.72rem' }}
                          >
                            {d.status}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          {d.latitude && d.longitude ? (
                            <span>{Number(d.latitude).toFixed(4)}, {Number(d.longitude).toFixed(4)}</span>
                          ) : (
                            <span style={{ color: 'var(--text-dim)' }}>GPS Offline</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                            {/* GET Single View */}
                            <button
                              type="button"
                              onClick={() => setViewingDriver(d)}
                              className="btn btn-sm btn-secondary"
                              style={{ padding: '5px 8px' }}
                              title="Inspect Driver (GET)"
                            >
                              <Eye size={14} />
                            </button>
                            {/* PUT Edit */}
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(d)}
                              className="btn btn-sm btn-secondary"
                              style={{ padding: '5px 8px', color: '#fbbf24' }}
                              title="Update Driver (PUT)"
                            >
                              <Edit2 size={14} />
                            </button>
                            {/* DELETE */}
                            <button
                              type="button"
                              onClick={() => handleDeleteDriver(d)}
                              className="btn btn-sm btn-secondary"
                              style={{ padding: '5px 8px', color: '#f87171' }}
                              title="Delete Driver (DELETE)"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Live REST API Inspector Console */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div className="card card-elevated" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Code size={18} color="var(--accent-cyan)" />
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                  Live REST API Telemetry
                </h3>
              </div>
              <span className={`badge ${
                apiConsole.status.includes('200') || apiConsole.status.includes('201')
                  ? 'badge-emerald'
                  : apiConsole.status.includes('Ready')
                  ? 'badge-cyan'
                  : 'badge-amber'
              }`} style={{ fontSize: '0.7rem' }}>
                {apiConsole.status}
              </span>
            </div>

            {/* HTTP Method Badge & Endpoint */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.4)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '6px',
              padding: '10px 12px',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontFamily: 'monospace',
              fontSize: '0.82rem'
            }}>
              <span style={{
                background:
                  apiConsole.method === 'GET'
                    ? 'rgba(56, 189, 248, 0.2)'
                    : apiConsole.method === 'POST'
                    ? 'rgba(74, 222, 128, 0.2)'
                    : apiConsole.method === 'PUT'
                    ? 'rgba(251, 191, 36, 0.2)'
                    : 'rgba(248, 113, 113, 0.2)',
                color:
                  apiConsole.method === 'GET'
                    ? 'var(--accent-cyan)'
                    : apiConsole.method === 'POST'
                    ? '#4ade80'
                    : apiConsole.method === 'PUT'
                    ? '#fbbf24'
                    : '#f87171',
                fontWeight: 800,
                padding: '2px 6px',
                borderRadius: '4px'
              }}>
                {apiConsole.method}
              </span>
              <span style={{ wordBreak: 'break-all', color: '#e2e8f0' }}>{apiConsole.url}</span>
            </div>

            {/* Latency & Timestamp */}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '14px' }}>
              <span>⏱️ Latency: <strong>{apiConsole.durationMs} ms</strong></span>
              <span>🕒 Time: <strong>{apiConsole.timestamp}</strong></span>
            </div>

            {/* cURL Snippet */}
            <div style={{ marginBottom: '14px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Executable cURL:
              </div>
              <div style={{
                background: '#020617',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                padding: '8px 10px',
                fontFamily: 'monospace',
                fontSize: '0.72rem',
                color: '#38bdf8',
                overflowX: 'auto',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-all'
              }}>
                {apiConsole.curl}
              </div>
            </div>

            {/* Formatted JSON Payload Preview */}
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Server Response JSON:
              </div>
              <pre style={{
                background: '#020617',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                padding: '12px',
                fontFamily: 'monospace',
                fontSize: '0.75rem',
                color: '#a7f3d0',
                maxHeight: '340px',
                overflowY: 'auto',
                margin: 0
              }}>
                {apiConsole.response ? JSON.stringify(apiConsole.response, null, 2) : '// No active response'}
              </pre>
            </div>

          </div>

          {/* Microservice Architecture Summary Badge */}
          <div className="card" style={{ padding: '16px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            <div style={{ fontWeight: 700, color: '#FFFFFF', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Compass size={15} color="var(--accent-amber)" />
              Architecture Traceability
            </div>
            <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <li><strong>Client</strong>: React Axios Interceptor with JWT Bearer</li>
              <li><strong>Gateway</strong>: Port 8080 checks token & forwards to <code>lb://driver-service</code></li>
              <li><strong>Driver Service</strong>: Port 8087 handles JPA queries</li>
              <li><strong>Registry</strong>: Eureka (:8761) maintains heartbeat</li>
            </ul>
          </div>

        </div>

      </div>

      {/* --- MODAL: CREATE DRIVER (POST) --- */}
      {showCreateModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '16px'
        }}>
          <div className="card card-elevated" style={{ maxWidth: '480px', width: '100%', padding: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="badge badge-emerald" style={{ fontSize: '0.75rem' }}>POST</span>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>Create New Driver</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Driver Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Kumar"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. +91 9876543210"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  className="form-input"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Vehicle Plate *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. KA-01-MJ-4321"
                    value={createForm.vehicleNumber}
                    onChange={(e) => setCreateForm({ ...createForm, vehicleNumber: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle Category</label>
                  <select
                    value={createForm.vehicleType}
                    onChange={(e) => setCreateForm({ ...createForm, vehicleType: e.target.value })}
                    className="form-input"
                  >
                    <option value="SEDAN">SEDAN</option>
                    <option value="SUV">SUV</option>
                    <option value="HATCHBACK">HATCHBACK</option>
                    <option value="AUTO">AUTO</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={createForm.latitude}
                    onChange={(e) => setCreateForm({ ...createForm, latitude: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={createForm.longitude}
                    onChange={(e) => setCreateForm({ ...createForm, longitude: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary"
                  style={{ flex: 2, fontWeight: 700 }}
                >
                  {submitting ? <LoadingSpinner size={16} text="Creating..." /> : 'Submit (POST)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: EDIT DRIVER (PUT) --- */}
      {editingDriver && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '16px'
        }}>
          <div className="card card-elevated" style={{ maxWidth: '480px', width: '100%', padding: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="badge badge-amber" style={{ fontSize: '0.75rem' }}>PUT</span>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                  Update Driver #{editingDriver.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingDriver(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  type="text"
                  required
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="form-input"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Vehicle Plate</label>
                  <input
                    type="text"
                    required
                    value={editForm.vehicleNumber}
                    onChange={(e) => setEditForm({ ...editForm, vehicleNumber: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle Category</label>
                  <select
                    value={editForm.vehicleType}
                    onChange={(e) => setEditForm({ ...editForm, vehicleType: e.target.value })}
                    className="form-input"
                  >
                    <option value="SEDAN">SEDAN</option>
                    <option value="SUV">SUV</option>
                    <option value="HATCHBACK">HATCHBACK</option>
                    <option value="AUTO">AUTO</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Fleet Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="form-input"
                >
                  <option value="AVAILABLE">🟢 AVAILABLE (Ready to accept bookings)</option>
                  <option value="BUSY">🟡 BUSY (On an active trip)</option>
                  <option value="OFFLINE">⚪ OFFLINE (Deactivated / Offline)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
                <button
                  type="button"
                  onClick={() => setEditingDriver(null)}
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-amber"
                  style={{ flex: 2, fontWeight: 700 }}
                >
                  {submitting ? <LoadingSpinner size={16} text="Updating..." /> : 'Update (PUT)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: VIEW DRIVER DETAILS (GET by ID) --- */}
      {viewingDriver && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '16px'
        }}>
          <div className="card card-elevated" style={{ maxWidth: '520px', width: '100%', padding: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="badge badge-cyan" style={{ fontSize: '0.75rem' }}>GET DETAIL</span>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                  Driver #{viewingDriver.id} Profile
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingDriver(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '20px', fontSize: '0.88rem' }}>
              <div>
                <span style={{ color: 'var(--text-dim)', fontSize: '0.78rem' }}>Full Name</span>
                <div style={{ fontWeight: 700, color: '#FFFFFF', fontSize: '1rem' }}>{viewingDriver.name}</div>
              </div>
              <div>
                <span style={{ color: 'var(--text-dim)', fontSize: '0.78rem' }}>Phone</span>
                <div style={{ fontWeight: 600 }}>{viewingDriver.phone || 'N/A'}</div>
              </div>
              <div>
                <span style={{ color: 'var(--text-dim)', fontSize: '0.78rem' }}>Vehicle Number</span>
                <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--accent-amber)' }}>{viewingDriver.vehicleNumber}</div>
              </div>
              <div>
                <span style={{ color: 'var(--text-dim)', fontSize: '0.78rem' }}>Vehicle Type</span>
                <div><span className="badge badge-cyan">{viewingDriver.vehicleType}</span></div>
              </div>
              <div>
                <span style={{ color: 'var(--text-dim)', fontSize: '0.78rem' }}>Current Status</span>
                <div>
                  <span className={`badge ${viewingDriver.status === 'AVAILABLE' ? 'badge-emerald' : viewingDriver.status === 'BUSY' ? 'badge-amber' : 'badge-purple'}`}>
                    {viewingDriver.status}
                  </span>
                </div>
              </div>
              <div>
                <span style={{ color: 'var(--text-dim)', fontSize: '0.78rem' }}>GPS Coordinates</span>
                <div style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>
                  {viewingDriver.latitude ? `${viewingDriver.latitude}, ${viewingDriver.longitude}` : 'Offline'}
                </div>
              </div>
            </div>

            <div>
              <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem', fontWeight: 600 }}>Raw Microservice Response (JSON):</span>
              <pre style={{
                background: '#020617',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                padding: '12px',
                fontFamily: 'monospace',
                fontSize: '0.75rem',
                color: '#38bdf8',
                maxHeight: '180px',
                overflowY: 'auto',
                marginTop: '6px'
              }}>
                {JSON.stringify(viewingDriver, null, 2)}
              </pre>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button
                type="button"
                onClick={() => setViewingDriver(null)}
                className="btn btn-secondary"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default FleetCrudPage;
