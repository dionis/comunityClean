import { Box, Typography, Card, CardContent, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { styled } from '@mui/system';

const PageContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  minHeight: '60vh',
  padding: theme.spacing(4),
}));

const InfoCard = styled(Card)(({ theme }) => ({
  maxWidth: 500,
  width: '100%',
  textAlign: 'center',
  padding: theme.spacing(4),
  borderRadius: 16,
  boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
}));

const AdminPlaceholder = () => {
  const navigate = useNavigate();

  return (
    <PageContainer>
      <InfoCard>
        <Typography variant="h3" gutterBottom style={{ color: '#667eea' }}>
          🚧 En construcción
        </Typography>
        <Typography variant="h5" gutterBottom>
          Panel de Administración
        </Typography>
        <Typography variant="body1" color="textSecondary" paragraph>
          Esta sección está en desarrollo. Próximamente podrás gestionar:
        </Typography>
        <Box sx={{ textAlign: 'left', mt: 3, mb: 3 }}>
          <Typography variant="body1" sx={{ mb: 1 }}>👥 <strong>Usuarios</strong> - Gestión completa de cuentas</Typography>
          <Typography variant="body1" sx={{ mb: 1 }}>📍 <strong>Zonas</strong> - Configuración de áreas de servicio</Typography>
          <Typography variant="body1" sx={{ mb: 1 }}>📊 <strong>Reportes</strong> - Visualización y gestión de incidencias</Typography>
          <Typography variant="body1" sx={{ mb: 1 }}>🏪 <strong>MIPYMES</strong> - Gestión de recicladoras</Typography>
        </Box>
        <Button
          variant="contained"
          color="primary"
          size="large"
          onClick={() => navigate('/dashboard/default')}
          startIcon="←"
        >
          Volver al Dashboard
        </Button>
      </InfoCard>
    </PageContainer>
  );
};

export default AdminPlaceholder;