export const navigations = [
  { name: 'Dashboard', path: '/dashboard/default', icon: 'dashboard' },
  
  { label: 'Ciudadano', type: 'label' },
  {
    name: 'Mis Reportes',
    path: '/mis-reportes',
    icon: 'assignment',
    iconText: 'MR',
  },
  { name: 'Solicitar Recogida', path: '/material/form', iconText: 'SR' },
  { name: 'EcoRuta / Reciclar', path: '/reciclar', iconText: '♻' },
  { name: 'Consulta Zonas', path: '/consulta', iconText: '📍' },

  { label: 'Administración', type: 'label' },
  {
    name: 'Admin',
    icon: 'admin_panel_settings',
    badge: { color: 'secondary' },
    children: [
      { name: 'Zonas', path: '/admin/zonas', iconText: '📍' },
      { name: 'Usuarios', path: '/admin/usuarios', iconText: '👥' },
      { name: 'Reportes', path: '/admin/reportes', iconText: '📊' },
    ],
  },
];
