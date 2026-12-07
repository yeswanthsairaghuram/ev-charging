/* ==========================================================================
   VoltGrid EV Charging Station Management System — Core Shared Module
   ========================================================================== */

(function () {
  const KEYS = {
    USERS: 'evcs_users',
    SESSION: 'evcs_session',
    VEHICLES: 'evcs_vehicles',
    SELECTED_VEHICLE: 'evcs_selected_vehicle_id',
    STATIONS: 'evcs_stations',
    RESERVATIONS: 'evcs_reservations',
    ACTIVE_SESSION: 'evcs_active_session',
    SESSIONS: 'evcs_sessions',
    PAYMENTS: 'evcs_payments',
    NOTIFICATIONS: 'evcs_notifications',
    SEEDED: 'evcs_seeded_v1'
  };

  const VEHICLE_TYPES = [
    'Electric Car',
    'Electric Bike',
    'Electric Scooter',
    'Electric Three-Wheeler',
    'Electric Bus',
    'Electric Commercial Vehicle'
  ];

  const CONNECTOR_TYPES = [
    'Type 1',
    'Type 2',
    'CCS1',
    'CCS2',
    'CHAdeMO',
    'GB/T',
    'Bharat AC-001',
    'Bharat DC-001'
  ];

  // Inline Lucide-style crisp 24x24 SVG icons (works offline & online with zero delay)
  const ICONS = {
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    mapPin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    bike: '<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
    scooter: '<circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M8.5 17H14l2-9h-3"/><path d="M15 5h3l1 3"/>',
    threeWheeler: '<circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M4 14h15v-4l-3-4H7L4 10v4z"/><path d="M10 6v8"/>',
    bus: '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
    batteryCharging: '<path d="M15 7h1a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2"/><path d="M6 7H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h1"/><path d="m11 7-3 5h4l-3 5"/><line x1="22" x2="22" y1="11" y2="13"/>',
    barChart: '<line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/>',
    creditCard: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    alertTriangle: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    xCircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    plug: '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    smartphone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'
  };

  function icon(name, size = 18, className = '') {
    const body = ICONS[name] || ICONS.zap;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${className}">${body}</svg>`;
  }

  function vehicleIcon(type, size = 22) {
    const map = {
      'Electric Car': 'car',
      'Electric Bike': 'bike',
      'Electric Scooter': 'scooter',
      'Electric Three-Wheeler': 'threeWheeler',
      'Electric Bus': 'bus',
      'Electric Commercial Vehicle': 'truck'
    };
    return icon(map[type] || 'car', size);
  }

  // =========================================================================
  // Generic LocalStorage CRUD Helpers
  // =========================================================================
  function getStorage(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function setStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function updateArrayItem(key, id, updater) {
    const arr = getStorage(key, []);
    const idx = arr.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    const updated = typeof updater === 'function' ? updater(arr[idx]) : { ...arr[idx], ...updater };
    arr[idx] = updated;
    setStorage(key, arr);
    return updated;
  }

  function deleteArrayItem(key, id) {
    const arr = getStorage(key, []);
    const next = arr.filter((item) => item.id !== id);
    setStorage(key, next);
    return next;
  }

  function generateId(prefix = 'ID') {
    const rand = Math.floor(1000 + Math.random() * 9000);
    const ts = Date.now().toString(36).slice(-4).toUpperCase();
    return `${prefix}-${ts}${rand}`;
  }

  // =========================================================================
  // Date, Time & Currency Formatters
  // =========================================================================
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(amount) {
    const num = Number(amount) || 0;
    return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function offsetDateISO(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatDateDisplay(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatDateTimeDisplay(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatDurationMins(mins) {
    const total = Math.round(Number(mins) || 0);
    const h = Math.floor(total / 60);
    const m = total % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  }

  function formatSecondsClock(secs) {
    const s = Math.max(0, Math.floor(secs));
    const h = String(Math.floor(s / 3600)).padStart(2, '0');
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${h}:${m}:${sec}`;
  }

  // =========================================================================
  // Seed Realistic Indian EV Demo Data
  // =========================================================================
  function seedDemoDataIfNeeded() {
    if (localStorage.getItem(KEYS.SEEDED)) return;

    const demoUserId = 'USR-DEMO01';

    const users = [
      {
        id: demoUserId,
        fullName: 'Aarav Sharma',
        email: 'demo@voltgrid.in',
        phone: '+91 98765 43210',
        password: 'Demo@123',
        city: 'Bengaluru',
        createdAt: new Date(Date.now() - 86400000 * 45).toISOString()
      }
    ];

    const vehicles = [
      {
        id: 'VEH-101',
        userId: demoUserId,
        type: 'Electric Car',
        brand: 'Tata',
        model: 'Nexon EV Max',
        regNumber: 'KA 01 EV 4821',
        batteryCapacity: 40.5,
        connectorType: 'CCS2',
        nickname: 'City Cruiser',
        year: '2024',
        isDefault: true,
        createdAt: new Date(Date.now() - 86400000 * 40).toISOString()
      },
      {
        id: 'VEH-102',
        userId: demoUserId,
        type: 'Electric Scooter',
        brand: 'Ather',
        model: '450X Gen 3',
        regNumber: 'KA 03 EV 9104',
        batteryCapacity: 3.7,
        connectorType: 'Type 2',
        nickname: 'Daily Zip',
        year: '2024',
        isDefault: false,
        createdAt: new Date(Date.now() - 86400000 * 30).toISOString()
      },
      {
        id: 'VEH-103',
        userId: demoUserId,
        type: 'Electric Bike',
        brand: 'Ultraviolette',
        model: 'F77 Mach 2',
        regNumber: 'KA 05 EV 7702',
        batteryCapacity: 10.3,
        connectorType: 'Type 2',
        nickname: 'Track Bolt',
        year: '2025',
        isDefault: false,
        createdAt: new Date(Date.now() - 86400000 * 22).toISOString()
      },
      {
        id: 'VEH-104',
        userId: demoUserId,
        type: 'Electric Three-Wheeler',
        brand: 'Mahindra',
        model: 'Treo Zor',
        regNumber: 'DL 1E EV 3340',
        batteryCapacity: 7.37,
        connectorType: 'Bharat AC-001',
        nickname: 'Cargo Trike',
        year: '2023',
        isDefault: false,
        createdAt: new Date(Date.now() - 86400000 * 18).toISOString()
      },
      {
        id: 'VEH-105',
        userId: demoUserId,
        type: 'Electric Commercial Vehicle',
        brand: 'Tata',
        model: 'Ace EV',
        regNumber: 'MH 04 EV 6190',
        batteryCapacity: 21.3,
        connectorType: 'CCS2',
        nickname: 'Fleet Van',
        year: '2024',
        isDefault: false,
        createdAt: new Date(Date.now() - 86400000 * 12).toISOString()
      },
      {
        id: 'VEH-106',
        userId: demoUserId,
        type: 'Electric Bus',
        brand: 'Olectra',
        model: 'K9 Electric',
        regNumber: 'TS 09 EV 1122',
        batteryCapacity: 320,
        connectorType: 'GB/T',
        nickname: 'Metro Shuttle',
        year: '2024',
        isDefault: false,
        createdAt: new Date(Date.now() - 86400000 * 7).toISOString()
      }
    ];

    const stations = [
      {
        id: 'STN-01',
        name: 'VoltGrid Hub — Indiranagar 100ft Rd',
        city: 'Bengaluru',
        address: '412, 100 Feet Road, Indiranagar, Bengaluru 560038',
        distanceKm: 1.8,
        mapX: 28,
        mapY: 32,
        rating: 4.9,
        operatingHours: '24/7 Open',
        amenities: ['Cafe', 'Wi-Fi', 'Restroom', '24/7 Security'],
        supportedVehicleTypes: ['Electric Car', 'Electric Bike', 'Electric Scooter', 'Electric Commercial Vehicle'],
        points: [
          { pointId: 'CP-IND-01', label: 'Bay A1', connectorType: 'CCS2', chargerType: 'DC', speedCategory: 'Rapid Charging', powerKw: 60, pricePerKwh: 21, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-IND-02', label: 'Bay A2', connectorType: 'CCS2', chargerType: 'DC', speedCategory: 'Fast Charging', powerKw: 30, pricePerKwh: 18, status: 'Occupied', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-IND-03', label: 'Bay B1', connectorType: 'Type 2', chargerType: 'AC', speedCategory: 'Fast Charging', powerKw: 22, pricePerKwh: 14, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-IND-04', label: 'Bay B2', connectorType: 'CHAdeMO', chargerType: 'DC', speedCategory: 'Rapid Charging', powerKw: 50, pricePerKwh: 20, status: 'Under Maintenance', lastUpdated: new Date().toISOString() }
        ]
      },
      {
        id: 'STN-02',
        name: 'VoltGrid SuperPlaza — Koramangala',
        city: 'Bengaluru',
        address: '80 Feet Road, 4th Block, Koramangala, Bengaluru 560034',
        distanceKm: 3.4,
        mapX: 64,
        mapY: 42,
        rating: 4.8,
        operatingHours: '24/7 Open',
        amenities: ['Lounge', 'Wi-Fi', 'EV Accessories', 'Parking'],
        supportedVehicleTypes: ['Electric Car', 'Electric Bike', 'Electric Scooter', 'Electric Three-Wheeler', 'Electric Commercial Vehicle'],
        points: [
          { pointId: 'CP-KOR-01', label: 'Bay K1', connectorType: 'CCS2', chargerType: 'DC', speedCategory: 'Rapid Charging', powerKw: 120, pricePerKwh: 23, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-KOR-02', label: 'Bay K2', connectorType: 'Type 2', chargerType: 'AC', speedCategory: 'Slow Charging', powerKw: 7.4, pricePerKwh: 12, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-KOR-03', label: 'Bay K3', connectorType: 'Bharat AC-001', chargerType: 'AC', speedCategory: 'Slow Charging', powerKw: 3.3, pricePerKwh: 10, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-KOR-04', label: 'Bay K4', connectorType: 'Bharat DC-001', chargerType: 'DC', speedCategory: 'Fast Charging', powerKw: 15, pricePerKwh: 16, status: 'Occupied', lastUpdated: new Date().toISOString() }
        ]
      },
      {
        id: 'STN-03',
        name: 'GreenPulse TechPark — Whitefield',
        city: 'Bengaluru',
        address: 'ITPL Main Road, Brookefield, Whitefield, Bengaluru 560066',
        distanceKm: 8.7,
        mapX: 80,
        mapY: 22,
        rating: 4.7,
        operatingHours: '06:00 AM – 11:30 PM',
        amenities: ['Food Court', 'Wi-Fi', 'CCTV'],
        supportedVehicleTypes: ['Electric Car', 'Electric Bus', 'Electric Commercial Vehicle', 'Electric Bike'],
        points: [
          { pointId: 'CP-WHT-01', label: 'Bay W1', connectorType: 'CCS2', chargerType: 'DC', speedCategory: 'Rapid Charging', powerKw: 60, pricePerKwh: 20, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-WHT-02', label: 'Bay W2', connectorType: 'GB/T', chargerType: 'DC', speedCategory: 'Rapid Charging', powerKw: 120, pricePerKwh: 19, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-WHT-03', label: 'Bay W3', connectorType: 'Type 1', chargerType: 'AC', speedCategory: 'Slow Charging', powerKw: 7.4, pricePerKwh: 12, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-WHT-04', label: 'Bay W4', connectorType: 'CCS1', chargerType: 'DC', speedCategory: 'Fast Charging', powerKw: 50, pricePerKwh: 21, status: 'Occupied', lastUpdated: new Date().toISOString() }
        ]
      },
      {
        id: 'STN-04',
        name: 'MetroCharge Terminal — Bandra Kurla',
        city: 'Mumbai',
        address: 'G Block BKC, Bandra East, Mumbai 400051',
        distanceKm: 5.2,
        mapX: 22,
        mapY: 70,
        rating: 4.8,
        operatingHours: '24/7 Open',
        amenities: ['Valet', 'Cafe', 'Restroom', 'Fast Wi-Fi'],
        supportedVehicleTypes: ['Electric Car', 'Electric Scooter', 'Electric Bike', 'Electric Three-Wheeler'],
        points: [
          { pointId: 'CP-BKC-01', label: 'Bay M1', connectorType: 'CCS2', chargerType: 'DC', speedCategory: 'Rapid Charging', powerKw: 90, pricePerKwh: 22, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-BKC-02', label: 'Bay M2', connectorType: 'Type 2', chargerType: 'AC', speedCategory: 'Fast Charging', powerKw: 22, pricePerKwh: 15, status: 'Occupied', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-BKC-03', label: 'Bay M3', connectorType: 'Bharat AC-001', chargerType: 'AC', speedCategory: 'Slow Charging', powerKw: 3.3, pricePerKwh: 11, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-BKC-04', label: 'Bay M4', connectorType: 'CHAdeMO', chargerType: 'DC', speedCategory: 'Fast Charging', powerKw: 50, pricePerKwh: 20, status: 'Available', lastUpdated: new Date().toISOString() }
        ]
      },
      {
        id: 'STN-05',
        name: 'Highway Express — CyberHub Gurugram',
        city: 'Delhi NCR',
        address: 'DLF Cyber City Phase II, Gurugram, Haryana 122002',
        distanceKm: 11.4,
        mapX: 74,
        mapY: 76,
        rating: 4.6,
        operatingHours: '24/7 Open',
        amenities: ['Mall Access', 'Cafe', 'Security'],
        supportedVehicleTypes: ['Electric Car', 'Electric Bus', 'Electric Commercial Vehicle'],
        points: [
          { pointId: 'CP-GGN-01', label: 'Bay D1', connectorType: 'CCS2', chargerType: 'DC', speedCategory: 'Rapid Charging', powerKw: 120, pricePerKwh: 22, status: 'Occupied', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-GGN-02', label: 'Bay D2', connectorType: 'GB/T', chargerType: 'DC', speedCategory: 'Rapid Charging', powerKw: 80, pricePerKwh: 19, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-GGN-03', label: 'Bay D3', connectorType: 'Bharat DC-001', chargerType: 'DC', speedCategory: 'Fast Charging', powerKw: 15, pricePerKwh: 16, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-GGN-04', label: 'Bay D4', connectorType: 'CCS1', chargerType: 'DC', speedCategory: 'Fast Charging', powerKw: 50, pricePerKwh: 20, status: 'Under Maintenance', lastUpdated: new Date().toISOString() }
        ]
      },
      {
        id: 'STN-06',
        name: 'EcoDrive Station — Hitech City',
        city: 'Hyderabad',
        address: 'Madhapur Main Rd, Hitech City, Hyderabad 500081',
        distanceKm: 6.5,
        mapX: 46,
        mapY: 20,
        rating: 4.7,
        operatingHours: '05:00 AM – 12:00 AM',
        amenities: ['Solar Canopy', 'Wi-Fi', 'Restroom'],
        supportedVehicleTypes: ['Electric Car', 'Electric Bike', 'Electric Scooter', 'Electric Three-Wheeler', 'Electric Bus'],
        points: [
          { pointId: 'CP-HYD-01', label: 'Bay H1', connectorType: 'CCS2', chargerType: 'DC', speedCategory: 'Fast Charging', powerKw: 50, pricePerKwh: 19, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-HYD-02', label: 'Bay H2', connectorType: 'Type 2', chargerType: 'AC', speedCategory: 'Slow Charging', powerKw: 7.4, pricePerKwh: 13, status: 'Available', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-HYD-03', label: 'Bay H3', connectorType: 'Type 1', chargerType: 'AC', speedCategory: 'Slow Charging', powerKw: 7.4, pricePerKwh: 13, status: 'Under Maintenance', lastUpdated: new Date().toISOString() },
          { pointId: 'CP-HYD-04', label: 'Bay H4', connectorType: 'GB/T', chargerType: 'DC', speedCategory: 'Rapid Charging', powerKw: 100, pricePerKwh: 20, status: 'Available', lastUpdated: new Date().toISOString() }
        ]
      }
    ];

    const reservations = [
      {
        id: 'RES-2401',
        userId: demoUserId,
        userName: 'Aarav Sharma',
        vehicleId: 'VEH-101',
        vehicleName: 'Tata Nexon EV Max',
        vehicleReg: 'KA 01 EV 4821',
        connectorType: 'CCS2',
        stationId: 'STN-01',
        stationName: 'VoltGrid Hub — Indiranagar 100ft Rd',
        pointId: 'CP-IND-01',
        pointLabel: 'Bay A1 (CCS2)',
        date: offsetDateISO(1),
        startTime: '10:00',
        durationMins: 60,
        estimatedKwh: 28.0,
        estimatedCost: 588.0,
        status: 'Upcoming',
        createdAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'RES-2402',
        userId: demoUserId,
        userName: 'Aarav Sharma',
        vehicleId: 'VEH-102',
        vehicleName: 'Ather 450X Gen 3',
        vehicleReg: 'KA 03 EV 9104',
        connectorType: 'Type 2',
        stationId: 'STN-02',
        stationName: 'VoltGrid SuperPlaza — Koramangala',
        pointId: 'CP-KOR-02',
        pointLabel: 'Bay K2 (Type 2)',
        date: offsetDateISO(2),
        startTime: '17:30',
        durationMins: 30,
        estimatedKwh: 3.1,
        estimatedCost: 37.2,
        status: 'Upcoming',
        createdAt: new Date(Date.now() - 43200000).toISOString()
      },
      {
        id: 'RES-2398',
        userId: demoUserId,
        userName: 'Aarav Sharma',
        vehicleId: 'VEH-101',
        vehicleName: 'Tata Nexon EV Max',
        vehicleReg: 'KA 01 EV 4821',
        connectorType: 'CCS2',
        stationId: 'STN-02',
        stationName: 'VoltGrid SuperPlaza — Koramangala',
        pointId: 'CP-KOR-01',
        pointLabel: 'Bay K1 (CCS2)',
        date: offsetDateISO(-4),
        startTime: '14:00',
        durationMins: 45,
        estimatedKwh: 24.5,
        estimatedCost: 563.5,
        status: 'Completed',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
      }
    ];

    const sessions = [
      {
        id: 'CHG-8801',
        userId: demoUserId,
        vehicleId: 'VEH-101',
        vehicleName: 'Tata Nexon EV Max',
        vehicleReg: 'KA 01 EV 4821',
        stationId: 'STN-01',
        stationName: 'VoltGrid Hub — Indiranagar 100ft Rd',
        pointId: 'CP-IND-01',
        connectorType: 'CCS2',
        date: offsetDateISO(-1),
        startTime: '18:15',
        durationMinutes: 42,
        energyKwh: 26.4,
        pricePerKwh: 21,
        totalCost: 554.4,
        startBatteryPct: 22,
        endBatteryPct: 87,
        status: 'Completed',
        paymentStatus: 'Pending'
      },
      {
        id: 'CHG-8800',
        userId: demoUserId,
        vehicleId: 'VEH-102',
        vehicleName: 'Ather 450X Gen 3',
        vehicleReg: 'KA 03 EV 9104',
        stationId: 'STN-01',
        stationName: 'VoltGrid Hub — Indiranagar 100ft Rd',
        pointId: 'CP-IND-03',
        connectorType: 'Type 2',
        date: offsetDateISO(-2),
        startTime: '09:30',
        durationMinutes: 28,
        energyKwh: 2.9,
        pricePerKwh: 14,
        totalCost: 40.6,
        startBatteryPct: 18,
        endBatteryPct: 96,
        status: 'Completed',
        paymentStatus: 'Paid'
      },
      {
        id: 'CHG-8799',
        userId: demoUserId,
        vehicleId: 'VEH-101',
        vehicleName: 'Tata Nexon EV Max',
        vehicleReg: 'KA 01 EV 4821',
        stationId: 'STN-02',
        stationName: 'VoltGrid SuperPlaza — Koramangala',
        pointId: 'CP-KOR-01',
        connectorType: 'CCS2',
        date: offsetDateISO(-4),
        startTime: '14:05',
        durationMinutes: 38,
        energyKwh: 24.5,
        pricePerKwh: 23,
        totalCost: 563.5,
        startBatteryPct: 24,
        endBatteryPct: 85,
        status: 'Completed',
        paymentStatus: 'Paid'
      },
      {
        id: 'CHG-8798',
        userId: demoUserId,
        vehicleId: 'VEH-105',
        vehicleName: 'Tata Ace EV',
        vehicleReg: 'MH 04 EV 6190',
        stationId: 'STN-04',
        stationName: 'MetroCharge Terminal — Bandra Kurla',
        pointId: 'CP-BKC-01',
        connectorType: 'CCS2',
        date: offsetDateISO(-6),
        startTime: '11:10',
        durationMinutes: 50,
        energyKwh: 16.8,
        pricePerKwh: 22,
        totalCost: 369.6,
        startBatteryPct: 15,
        endBatteryPct: 94,
        status: 'Completed',
        paymentStatus: 'Paid'
      },
      {
        id: 'CHG-8797',
        userId: demoUserId,
        vehicleId: 'VEH-103',
        vehicleName: 'Ultraviolette F77 Mach 2',
        vehicleReg: 'KA 05 EV 7702',
        stationId: 'STN-01',
        stationName: 'VoltGrid Hub — Indiranagar 100ft Rd',
        pointId: 'CP-IND-03',
        connectorType: 'Type 2',
        date: offsetDateISO(-10),
        startTime: '16:40',
        durationMinutes: 35,
        energyKwh: 7.4,
        pricePerKwh: 14,
        totalCost: 103.6,
        startBatteryPct: 20,
        endBatteryPct: 92,
        status: 'Completed',
        paymentStatus: 'Paid'
      },
      {
        id: 'CHG-8796',
        userId: demoUserId,
        vehicleId: 'VEH-101',
        vehicleName: 'Tata Nexon EV Max',
        vehicleReg: 'KA 01 EV 4821',
        stationId: 'STN-03',
        stationName: 'GreenPulse TechPark — Whitefield',
        pointId: 'CP-WHT-01',
        connectorType: 'CCS2',
        date: offsetDateISO(-18),
        startTime: '13:20',
        durationMinutes: 46,
        energyKwh: 29.2,
        pricePerKwh: 20,
        totalCost: 584.0,
        startBatteryPct: 14,
        endBatteryPct: 86,
        status: 'Completed',
        paymentStatus: 'Paid'
      }
    ];

    const payments = [
      {
        id: 'PAY-9004',
        userId: demoUserId,
        sessionId: 'CHG-8800',
        vehicleName: 'Ather 450X Gen 3',
        stationName: 'VoltGrid Hub — Indiranagar 100ft Rd',
        energyKwh: 2.9,
        pricePerKwh: 14,
        amount: 40.6,
        method: 'UPI',
        methodDetail: 'aarav.sharma@okicici',
        status: 'Success',
        timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
        receiptNo: 'RCPT-2026-8800'
      },
      {
        id: 'PAY-9003',
        userId: demoUserId,
        sessionId: 'CHG-8799',
        vehicleName: 'Tata Nexon EV Max',
        stationName: 'VoltGrid SuperPlaza — Koramangala',
        energyKwh: 24.5,
        pricePerKwh: 23,
        amount: 563.5,
        method: 'Credit Card',
        methodDetail: 'HDFC Visa •••• 4829',
        status: 'Success',
        timestamp: new Date(Date.now() - 86400000 * 4).toISOString(),
        receiptNo: 'RCPT-2026-8799'
      },
      {
        id: 'PAY-9002',
        userId: demoUserId,
        sessionId: 'CHG-8798',
        vehicleName: 'Tata Ace EV',
        stationName: 'MetroCharge Terminal — Bandra Kurla',
        energyKwh: 16.8,
        pricePerKwh: 22,
        amount: 369.6,
        method: 'Digital Wallet',
        methodDetail: 'VoltWallet Pay',
        status: 'Success',
        timestamp: new Date(Date.now() - 86400000 * 6).toISOString(),
        receiptNo: 'RCPT-2026-8798'
      },
      {
        id: 'PAY-9001',
        userId: demoUserId,
        sessionId: 'CHG-8796',
        vehicleName: 'Tata Nexon EV Max',
        stationName: 'GreenPulse TechPark — Whitefield',
        energyKwh: 29.2,
        pricePerKwh: 20,
        amount: 584.0,
        method: 'Debit Card',
        methodDetail: 'ICICI RuPay •••• 1104',
        status: 'Success',
        timestamp: new Date(Date.now() - 86400000 * 18).toISOString(),
        receiptNo: 'RCPT-2026-8796'
      }
    ];

    const notifications = [
      {
        id: 'NTF-501',
        userId: demoUserId,
        type: 'Charging Completion',
        title: 'Charging Session Completed (CHG-8801)',
        description: 'Tata Nexon EV Max charged 26.4 kWh at VoltGrid Hub — Indiranagar. Pending payment of ₹554.40.',
        timestamp: new Date(Date.now() - 3600000 * 3).toISOString(),
        read: false
      },
      {
        id: 'NTF-502',
        userId: demoUserId,
        type: 'Reservation Reminder',
        title: 'Upcoming Slot Tomorrow at 10:00 AM',
        description: 'Bay A1 (CCS2) at VoltGrid Hub — Indiranagar is reserved for Tata Nexon EV Max.',
        timestamp: new Date(Date.now() - 3600000 * 8).toISOString(),
        read: false
      },
      {
        id: 'NTF-503',
        userId: demoUserId,
        type: 'Station Availability Update',
        title: 'Bay B2 Under Maintenance',
        description: 'CHAdeMO point CP-IND-04 at Indiranagar Hub is temporarily under scheduled maintenance.',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        read: false
      },
      {
        id: 'NTF-504',
        userId: demoUserId,
        type: 'Payment Confirmation',
        title: 'Payment Received — ₹40.60',
        description: 'Receipt RCPT-2026-8800 generated via UPI for Ather 450X Gen 3.',
        timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
        read: true
      }
    ];

    setStorage(KEYS.USERS, users);
    setStorage(KEYS.VEHICLES, vehicles);
    setStorage(KEYS.SELECTED_VEHICLE, 'VEH-101');
    setStorage(KEYS.STATIONS, stations);
    setStorage(KEYS.RESERVATIONS, reservations);
    setStorage(KEYS.SESSIONS, sessions);
    setStorage(KEYS.PAYMENTS, payments);
    setStorage(KEYS.NOTIFICATIONS, notifications);
    setStorage(KEYS.ACTIVE_SESSION, null);
    localStorage.setItem(KEYS.SEEDED, 'true');
  }

  // =========================================================================
  // Auth & User Helpers
  // =========================================================================
  function getSession() {
    return getStorage(KEYS.SESSION, null);
  }

  function getCurrentUser() {
    const session = getSession();
    if (!session || !session.userId) return null;
    const users = getStorage(KEYS.USERS, []);
    return users.find((u) => u.id === session.userId) || null;
  }

  function requireAuth() {
    seedDemoDataIfNeeded();
    const user = getCurrentUser();
    if (!user) {
      window.location.href = 'login.html';
      return null;
    }
    return user;
  }

  function redirectIfAuthenticated() {
    seedDemoDataIfNeeded();
    const user = getCurrentUser();
    if (user) {
      window.location.href = 'dashboard.html';
    }
  }

  function logout() {
    localStorage.removeItem(KEYS.SESSION);
    window.location.href = 'login.html';
  }

  // =========================================================================
  // Vehicle & Compatibility Helpers
  // =========================================================================
  function getUserVehicles() {
    const user = getCurrentUser();
    if (!user) return [];
    const all = getStorage(KEYS.VEHICLES, []);
    return all.filter((v) => v.userId === user.id);
  }

  function getDefaultVehicle() {
    const list = getUserVehicles();
    if (!list.length) return null;
    return list.find((v) => v.isDefault) || list[0];
  }

  function getSelectedVehicle() {
    const list = getUserVehicles();
    if (!list.length) return null;
    const selId = getStorage(KEYS.SELECTED_VEHICLE, null);
    return list.find((v) => v.id === selId) || getDefaultVehicle();
  }

  function setSelectedVehicle(vehicleId) {
    setStorage(KEYS.SELECTED_VEHICLE, vehicleId);
  }

  function isPointCompatible(point, vehicle) {
    if (!vehicle) return true;
    return point.connectorType === vehicle.connectorType;
  }

  function isStationCompatible(station, vehicle) {
    if (!vehicle) return true;
    return station.points.some((p) => p.connectorType === vehicle.connectorType);
  }

  // =========================================================================
  // Notification Helpers
  // =========================================================================
  function getUserNotifications() {
    const user = getCurrentUser();
    if (!user) return [];
    const all = getStorage(KEYS.NOTIFICATIONS, []);
    return all
      .filter((n) => n.userId === user.id)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  function getUnreadCount() {
    return getUserNotifications().filter((n) => !n.read).length;
  }

  function addNotification(type, title, description) {
    const user = getCurrentUser();
    if (!user) return null;
    const all = getStorage(KEYS.NOTIFICATIONS, []);
    const item = {
      id: generateId('NTF'),
      userId: user.id,
      type,
      title,
      description,
      timestamp: new Date().toISOString(),
      read: false
    };
    all.unshift(item);
    setStorage(KEYS.NOTIFICATIONS, all);
    refreshNotificationBadges();
    return item;
  }

  function markNotificationRead(id) {
    updateArrayItem(KEYS.NOTIFICATIONS, id, { read: true });
    refreshNotificationBadges();
  }

  function markAllNotificationsRead() {
    const user = getCurrentUser();
    if (!user) return;
    const all = getStorage(KEYS.NOTIFICATIONS, []).map((n) =>
      n.userId === user.id ? { ...n, read: true } : n
    );
    setStorage(KEYS.NOTIFICATIONS, all);
    refreshNotificationBadges();
  }

  function deleteNotification(id) {
    deleteArrayItem(KEYS.NOTIFICATIONS, id);
    refreshNotificationBadges();
  }

  function getNotificationStyle(type) {
    const map = {
      'Charging Completion': { icon: 'batteryCharging', bg: '#DCFCE7', color: '#16A34A' },
      'Reservation Reminder': { icon: 'calendar', bg: '#E0F2FE', color: '#0284C7' },
      'Payment Confirmation': { icon: 'creditCard', bg: '#DCFCE7', color: '#15803D' },
      'Charging Session Started': { icon: 'zap', bg: '#FEF3C7', color: '#D97706' },
      'Charging Session Stopped': { icon: 'checkCircle', bg: '#E2E8F0', color: '#0F172A' },
      'Reservation Cancellation': { icon: 'xCircle', bg: '#FEE2E2', color: '#DC2626' },
      'Station Availability Update': { icon: 'alertTriangle', bg: '#FFEDD5', color: '#EA580C' }
    };
    return map[type] || { icon: 'bell', bg: '#F1F5F9', color: '#475569' };
  }

  // =========================================================================
  // Toast, Modal & Confirmation Helpers
  // =========================================================================
  function ensureToastContainer() {
    let container = document.getElementById('evcs-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'evcs-toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  function toast(title, message = '', type = 'success', duration = 3800) {
    const container = ensureToastContainer();
    const iconName =
      type === 'error' ? 'xCircle' : type === 'warning' ? 'alertTriangle' : type === 'info' ? 'info' : 'checkCircle';

    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `
      <div class="toast-icon">${icon(iconName, 20)}</div>
      <div class="toast-content">
        <div class="toast-title">${escapeHtml(title)}</div>
        ${message ? `<div class="toast-message">${escapeHtml(message)}</div>` : ''}
      </div>
      <button type="button" class="toast-close" aria-label="Close notification">${icon('x', 16)}</button>
    `;

    el.querySelector('.toast-close').addEventListener('click', () => el.remove());
    container.appendChild(el);

    if (duration > 0) {
      setTimeout(() => {
        if (el.parentNode) el.remove();
      }, duration);
    }
  }

  function closeModal() {
    const existing = document.getElementById('evcs-modal-backdrop');
    if (existing) existing.remove();
  }

  function openModal({ title, bodyHtml, footerHtml = '', size = '' }) {
    closeModal();
    const backdrop = document.createElement('div');
    backdrop.id = 'evcs-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-dialog ${size}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${escapeHtml(title)}</h3>
          <button type="button" class="modal-close" aria-label="Close dialog">${icon('x', 18)}</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    `;

    backdrop.querySelector('.modal-close').addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });
    document.body.appendChild(backdrop);
    return backdrop;
  }

  function confirmDialog({ title = 'Confirm Action', message, confirmText = 'Confirm', danger = false, onConfirm }) {
    const backdrop = openModal({
      title,
      size: 'modal-sm',
      bodyHtml: `<p style="color: var(--text); font-size: 0.94rem;">${escapeHtml(message)}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-outline" id="evcs-confirm-cancel">Cancel</button>
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="evcs-confirm-ok">${escapeHtml(confirmText)}</button>
      `
    });
    backdrop.querySelector('#evcs-confirm-cancel').addEventListener('click', closeModal);
    backdrop.querySelector('#evcs-confirm-ok').addEventListener('click', () => {
      closeModal();
      if (typeof onConfirm === 'function') onConfirm();
    });
  }

  // =========================================================================
  // App Shell (Sidebar + Header + Notification Dropdown)
  // =========================================================================
  function refreshNotificationBadges() {
    const unread = getUnreadCount();
    const sidebarBadge = document.getElementById('sidebar-notif-badge');
    const headerDot = document.getElementById('header-notif-dot');

    if (sidebarBadge) {
      sidebarBadge.textContent = unread;
      sidebarBadge.classList.toggle('hidden', unread === 0);
    }
    if (headerDot) {
      headerDot.textContent = unread > 9 ? '9+' : unread;
      headerDot.classList.toggle('hidden', unread === 0);
    }
    renderNotifDropdown();
  }

  function renderNotifDropdown() {
    const listEl = document.getElementById('header-notif-list');
    if (!listEl) return;
    const notifs = getUserNotifications().slice(0, 6);
    if (!notifs.length) {
      listEl.innerHTML = `<div class="empty-state" style="padding: 28px 16px;"><p>No notifications yet.</p></div>`;
      return;
    }
    listEl.innerHTML = notifs
      .map((n) => {
        const st = getNotificationStyle(n.type);
        return `
        <div class="notif-dropdown-item ${n.read ? '' : 'unread'}" data-notif-id="${n.id}">
          <div class="notif-type-icon" style="width:34px;height:34px;border-radius:10px;background:${st.bg};color:${st.color};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            ${icon(st.icon, 16)}
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:0.82rem;font-weight:700;color:var(--secondary);">${escapeHtml(n.title)}</div>
            <div style="font-size:0.76rem;color:var(--text-muted);margin-top:2px;">${escapeHtml(n.description)}</div>
            <div style="font-size:0.7rem;color:var(--text-light);margin-top:4px;">${formatDateTimeDisplay(n.timestamp)}</div>
          </div>
        </div>`;
      })
      .join('');

    listEl.querySelectorAll('.notif-dropdown-item').forEach((el) => {
      el.addEventListener('click', () => {
        markNotificationRead(el.dataset.notifId);
      });
    });
  }

  function initShell(activeKey, pageTitle = 'Dashboard') {
    const user = requireAuth();
    if (!user) return null;

    const navItems = [
      { key: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: 'dashboard' },
      { key: 'stations', label: 'Find Charging Stations', href: 'stations.html', icon: 'mapPin' },
      { key: 'availability', label: 'Station Availability', href: 'availability.html', icon: 'activity' },
      { key: 'vehicles', label: 'My Vehicles', href: 'vehicles.html', icon: 'car' },
      { key: 'reservations', label: 'My Reservations', href: 'reservations.html', icon: 'calendar' },
      { key: 'charging', label: 'Charging Sessions', href: 'charging.html', icon: 'batteryCharging' },
      { key: 'energy', label: 'Energy Consumption', href: 'energy.html', icon: 'barChart' },
      { key: 'payments', label: 'Payments', href: 'payments.html', icon: 'creditCard' },
      { key: 'notifications', label: 'Notifications', href: 'notifications.html', icon: 'bell', hasBadge: true },
      { key: 'profile', label: 'My Profile', href: 'profile.html', icon: 'user' }
    ];

    const sidebarEl = document.getElementById('app-sidebar');
    const headerEl = document.getElementById('app-header');
    const unread = getUnreadCount();

    if (sidebarEl) {
      sidebarEl.innerHTML = `
        <div class="sidebar-brand">
          <a href="dashboard.html" class="sidebar-brand-link">
            <span class="brand-logo-icon" style="width:34px;height:34px;border-radius:9px;">${icon('zap', 19)}</span>
            <span>VoltGrid EV</span>
          </a>
          <button type="button" class="sidebar-close-btn" id="sidebar-close-btn" aria-label="Close navigation">
            ${icon('x', 20)}
          </button>
        </div>
        <nav class="sidebar-nav" aria-label="Main Navigation">
          <div class="nav-section-label">EV Platform</div>
          ${navItems
            .map(
              (item) => `
            <a href="${item.href}" class="nav-link ${item.key === activeKey ? 'active' : ''}">
              ${icon(item.icon, 18)}
              <span>${item.label}</span>
              ${
                item.hasBadge
                  ? `<span id="sidebar-notif-badge" class="nav-badge ${unread === 0 ? 'hidden' : ''}">${unread}</span>`
                  : ''
              }
            </a>`
            )
            .join('')}
        </nav>
        <div class="sidebar-footer">
          <button type="button" class="nav-link nav-link-logout" id="sidebar-logout-btn">
            ${icon('logout', 18)}
            <span>Logout</span>
          </button>
        </div>
      `;
    }

    const activeVeh = getSelectedVehicle();
    const initials = user.fullName
      .split(' ')
      .map((p) => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    const todayLabel = new Date().toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    if (headerEl) {
      headerEl.innerHTML = `
        <div class="header-left">
          <button type="button" class="icon-btn mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu">
            ${icon('menu', 20)}
          </button>
          <div class="header-greeting">
            <h1>Welcome back, ${escapeHtml(user.fullName.split(' ')[0])}</h1>
            <p>${escapeHtml(pageTitle)} • ${todayLabel}</p>
          </div>
        </div>
        <form class="header-search" id="global-station-search-form">
          ${icon('search', 16)}
          <input type="search" id="global-station-search-input" placeholder="Search stations, city, connector..." />
        </form>
        <div class="header-right">
          <a href="vehicles.html" class="active-vehicle-chip" title="Active EV for compatibility filtering">
            ${vehicleIcon(activeVeh ? activeVeh.type : 'Electric Car', 16)}
            <span class="chip-label">${
              activeVeh ? `${escapeHtml(activeVeh.brand)} ${escapeHtml(activeVeh.model)} (${escapeHtml(activeVeh.connectorType)})` : 'Add EV'
            }</span>
          </a>
          <div class="notif-wrapper">
            <button type="button" class="icon-btn" id="header-notif-btn" aria-label="Notifications">
              ${icon('bell', 19)}
              <span id="header-notif-dot" class="notif-count-dot ${unread === 0 ? 'hidden' : ''}">${unread > 9 ? '9+' : unread}</span>
            </button>
            <div class="notif-dropdown" id="header-notif-dropdown">
              <div class="notif-dropdown-head">
                <strong style="font-size:0.9rem;">Notifications</strong>
                <button type="button" class="link-primary text-xs" id="header-mark-all-read">Mark all read</button>
              </div>
              <div class="notif-dropdown-list" id="header-notif-list"></div>
              <div class="notif-dropdown-foot">
                <a href="notifications.html" class="link-primary text-xs">View all notifications →</a>
              </div>
            </div>
          </div>
          <a href="profile.html" class="user-pill" title="My Profile">
            <div class="avatar-circle">${escapeHtml(initials)}</div>
            <div class="user-pill-info">
              <span class="user-pill-name">${escapeHtml(user.fullName)}</span>
              <span class="user-pill-role">${escapeHtml(user.city || 'EV Owner')}</span>
            </div>
          </a>
        </div>
      `;
    }

    // Backdrop for mobile drawer
    let backdrop = document.getElementById('sidebar-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'sidebar-backdrop';
      backdrop.className = 'sidebar-backdrop';
      document.body.appendChild(backdrop);
    }

    const closeSidebar = () => {
      if (sidebarEl) sidebarEl.classList.remove('open');
      backdrop.classList.remove('show');
    };

    const mobileBtn = document.getElementById('mobile-menu-btn');
    const closeBtn = document.getElementById('sidebar-close-btn');
    if (mobileBtn) {
      mobileBtn.addEventListener('click', () => {
        sidebarEl.classList.add('open');
        backdrop.classList.add('show');
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
    backdrop.addEventListener('click', closeSidebar);

    const logoutBtn = document.getElementById('sidebar-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        confirmDialog({
          title: 'Sign Out',
          message: 'Are you sure you want to log out of your VoltGrid EV account?',
          confirmText: 'Logout',
          danger: true,
          onConfirm: logout
        });
      });
    }

    // Header search redirect
    const searchForm = document.getElementById('global-station-search-form');
    if (searchForm) {
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = document.getElementById('global-station-search-input').value.trim();
        window.location.href = `stations.html${q ? '?q=' + encodeURIComponent(q) : ''}`;
      });
    }

    // Notification dropdown toggle
    const notifBtn = document.getElementById('header-notif-btn');
    const notifDropdown = document.getElementById('header-notif-dropdown');
    if (notifBtn && notifDropdown) {
      notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        renderNotifDropdown();
        notifDropdown.classList.toggle('open');
      });
      document.addEventListener('click', (e) => {
        if (!notifDropdown.contains(e.target) && e.target !== notifBtn) {
          notifDropdown.classList.remove('open');
        }
      });
    }

    const markAllBtn = document.getElementById('header-mark-all-read');
    if (markAllBtn) {
      markAllBtn.addEventListener('click', () => {
        markAllNotificationsRead();
        toast('Notifications cleared', 'All notifications marked as read.', 'info');
      });
    }

    renderNotifDropdown();
    return user;
  }

  // Reusable Vehicle Selector Bar inside feature pages
  function renderVehicleContextBar(containerId, onChange) {
    const el = document.getElementById(containerId);
    if (!el) return null;

    const vehicles = getUserVehicles();
    const selected = getSelectedVehicle();

    if (!vehicles.length) {
      el.innerHTML = `
        <div class="vehicle-context-bar">
          <div class="vehicle-context-info">
            <div class="vehicle-context-icon">${icon('car', 22)}</div>
            <div>
              <strong>No Electric Vehicle Registered</strong>
              <p class="text-sm" style="color:#CBD5E1;">Add your EV to filter compatible charging points automatically.</p>
            </div>
          </div>
          <a href="vehicles.html" class="btn btn-primary btn-sm">${icon('plus', 16)} Add Vehicle</a>
        </div>
      `;
      return null;
    }

    el.innerHTML = `
      <div class="vehicle-context-bar">
        <div class="vehicle-context-info">
          <div class="vehicle-context-icon">${vehicleIcon(selected.type, 24)}</div>
          <div>
            <div style="font-size:0.75rem;color:#94A3B8;text-transform:uppercase;letter-spacing:0.05em;">Active Vehicle Filter</div>
            <strong>${escapeHtml(selected.nickname || selected.model)} — ${escapeHtml(selected.brand)} ${escapeHtml(selected.model)}</strong>
            <div style="font-size:0.8rem;color:#86EFAC;margin-top:2px;">
              ${escapeHtml(selected.type)} • Connector: <strong>${escapeHtml(selected.connectorType)}</strong> • ${selected.batteryCapacity} kWh • ${escapeHtml(selected.regNumber)}
            </div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <select id="${containerId}-select" aria-label="Select active electric vehicle">
            ${vehicles
              .map(
                (v) =>
                  `<option value="${v.id}" ${v.id === selected.id ? 'selected' : ''}>${escapeHtml(v.brand)} ${escapeHtml(v.model)} (${escapeHtml(v.connectorType)})${v.isDefault ? ' ★' : ''}</option>`
              )
              .join('')}
          </select>
          <a href="vehicles.html" class="btn btn-outline btn-sm" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.2);">Manage EVs</a>
        </div>
      </div>
    `;

    const selEl = document.getElementById(`${containerId}-select`);
    if (selEl) {
      selEl.addEventListener('change', (e) => {
        setSelectedVehicle(e.target.value);
        const updated = getSelectedVehicle();
        renderVehicleContextBar(containerId, onChange);
        // Update header chip text
        const chipLabel = document.querySelector('.active-vehicle-chip .chip-label');
        if (chipLabel && updated) {
          chipLabel.textContent = `${updated.brand} ${updated.model} (${updated.connectorType})`;
        }
        if (typeof onChange === 'function') onChange(updated);
      });
    }
    return selected;
  }

  // Expose global API
  window.EVApp = {
    KEYS,
    VEHICLE_TYPES,
    CONNECTOR_TYPES,
    icon,
    vehicleIcon,
    getStorage,
    setStorage,
    updateArrayItem,
    deleteArrayItem,
    generateId,
    escapeHtml,
    formatINR,
    todayISO,
    offsetDateISO,
    formatDateDisplay,
    formatDateTimeDisplay,
    formatDurationMins,
    formatSecondsClock,
    seedDemoDataIfNeeded,
    getSession,
    getCurrentUser,
    requireAuth,
    redirectIfAuthenticated,
    logout,
    getUserVehicles,
    getDefaultVehicle,
    getSelectedVehicle,
    setSelectedVehicle,
    isPointCompatible,
    isStationCompatible,
    getUserNotifications,
    getUnreadCount,
    addNotification,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    getNotificationStyle,
    refreshNotificationBadges,
    toast,
    openModal,
    closeModal,
    confirmDialog,
    initShell,
    renderVehicleContextBar
  };

  // Auto-seed on script load
  seedDemoDataIfNeeded();
})();
