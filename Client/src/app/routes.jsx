import AuthGuard from 'app/auth/AuthGuard';
import chartsRoute from 'app/views/charts/ChartsRoute';
import dashboardRoutes from 'app/views/dashboard/DashboardRoutes';
import materialRoutes from 'app/views/material-kit/MaterialRoutes';
import NotFound from 'app/views/sessions/NotFound';
import sessionRoutes from 'app/views/sessions/SessionRoutes';
import ZonaConsulta from 'app/views/public/ZonaConsulta';
import MisReportes from 'app/views/public/MisReportes';
import { Navigate } from 'react-router-dom';
import MatxLayout from './components/MatxLayout/MatxLayout';
import Reciclar from 'app/views/public/Reciclar';
import AdminPlaceholder from 'app/views/admin/AdminPlaceholder';
import ZonasAdmin from 'app/views/admin/ZonasAdmin';
import UsuariosAdmin from 'app/views/admin/UsuariosAdmin';
import ReportesAdmin from 'app/views/admin/ReportesAdmin';

const routes = [
  { path: '/consulta', element: <ZonaConsulta /> },
  { path: '/reciclar', element: <Reciclar /> },
  { path: '/mis-reportes', element: <MisReportes /> },
  {
    element: (
      <AuthGuard>
        <MatxLayout />
      </AuthGuard>
    ),
    children: [
      ...dashboardRoutes,
      ...chartsRoute,
      ...materialRoutes,
      { path: 'admin/usuarios', element: <UsuariosAdmin /> },
      { path: 'admin/zonas', element: <ZonasAdmin /> },
      { path: 'admin/reportes', element: <ReportesAdmin /> },
    ],
  },
  ...sessionRoutes,
  { path: '/', element: <Navigate to="dashboard/default" /> },
  { path: '*', element: <NotFound /> },
];

export default routes;