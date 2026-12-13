import { Card, Grid, styled, Typography, Button } from '@mui/material';
import { Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuth from 'app/hooks/useAuth';

const ContentBox = styled('div')(({ theme }) => ({
  margin: '30px',
  [theme.breakpoints.down('sm')]: { margin: '16px' },
}));

const AdminCard = styled(Card)(({ theme }) => ({
  padding: theme.spacing(3),
  borderRadius: 12,
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  color: 'white',
  marginBottom: theme.spacing(2),
}));

const CitizenCard = styled(Card)(({ theme }) => ({
  padding: theme.spacing(3),
  borderRadius: 12,
  background: 'linear-gradient(135deg, #2d6a4f 0%, #40916c 100%)',
  color: 'white',
  marginBottom: theme.spacing(2),
}));

const ServiceCard = styled(Card)(({ theme }) => ({
  padding: theme.spacing(3),
  borderRadius: 12,
  textAlign: 'center',
  transition: 'transform 0.2s',
  '&:hover': { transform: 'translateY(-4px)' },
}));

const Analytics = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const isAdmin = user?.role === 'ADMIN' || user?.rolNum === 3;

  return (
    <Fragment>
      <ContentBox>
        {isAdmin ? (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <AdminCard>
                <Typography variant="h5" gutterBottom>
                  👨‍💼 Panel de Administración
                </Typography>
                <Typography variant="body1">
                  Bienvenido, {user?.name} {user?.last_name}. Tienes acceso completo al sistema.
                </Typography>
              </AdminCard>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <ServiceCard>
                <Typography variant="h4" gutterBottom>👥</Typography>
                <Typography variant="h6" gutterBottom>Usuarios</Typography>
                <Typography variant="body2" color="textSecondary">
                  Gestionar usuarios registrados
                </Typography>
                <Button 
                  variant="contained" 
                  color="primary" 
                  fullWidth 
                  sx={{ mt: 2 }}
                  onClick={() => navigate('/admin/usuarios')}
                >
                  Ver usuarios
                </Button>
              </ServiceCard>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <ServiceCard>
                <Typography variant="h4" gutterBottom>📍</Typography>
                <Typography variant="h6" gutterBottom>Zonas</Typography>
                <Typography variant="body2" color="textSecondary">
                  Gestionar zonas de recogida
                </Typography>
                <Button 
                  variant="contained" 
                  color="primary" 
                  fullWidth 
                  sx={{ mt: 2 }}
                  onClick={() => navigate('/admin/zonas')}
                >
                  Ver zonas
                </Button>
              </ServiceCard>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <ServiceCard>
                <Typography variant="h4" gutterBottom>📊</Typography>
                <Typography variant="h6" gutterBottom>Reportes</Typography>
                <Typography variant="body2" color="textSecondary">
                  Ver todos los reportes
                </Typography>
                <Button 
                  variant="contained" 
                  color="primary" 
                  fullWidth 
                  sx={{ mt: 2 }}
                  onClick={() => navigate('/admin/reportes')}
                >
                  Ver reportes
                </Button>
              </ServiceCard>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <ServiceCard>
                <Typography variant="h4" gutterBottom>🏪</Typography>
                <Typography variant="h6" gutterBottom>MIPYMES</Typography>
                <Typography variant="body2" color="textSecondary">
                  Gestionar recicladoras
                </Typography>
                <Button 
                  variant="contained" 
                  color="primary" 
                  fullWidth 
                  sx={{ mt: 2 }}
                  onClick={() => navigate('/reciclar')}
                >
                  Ver MIPYMES
                </Button>
              </ServiceCard>
            </Grid>
          </Grid>
        ) : (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <CitizenCard>
                <Typography variant="h5" gutterBottom>
                  👋 Bienvenido, {user?.name} {user?.last_name}
                </Typography>
                <Typography variant="body1">
                  Servicios disponibles para tu hogar
                </Typography>
              </CitizenCard>
            </Grid>

            <Grid item xs={12} md={4}>
              <ServiceCard>
                <Typography variant="h4" gutterBottom>🚛</Typography>
                <Typography variant="h6" gutterBottom>Recogida de basura</Typography>
                <Typography variant="body2" color="textSecondary">
                  Solicita la recogida de basura en tu hogar con un solo clic
                </Typography>
                <Button variant="contained" color="primary" fullWidth sx={{ mt: 2 }}>
                  SOLICITAR
                </Button>
              </ServiceCard>
            </Grid>

            <Grid item xs={12} md={4}>
              <ServiceCard>
                <Typography variant="h4" gutterBottom>🌳</Typography>
                <Typography variant="h6" gutterBottom>Poda de árboles</Typography>
                <Typography variant="body2" color="textSecondary">
                  Solicita la poda de árboles en tu hogar con un solo clic
                </Typography>
                <Button variant="contained" color="primary" fullWidth sx={{ mt: 2 }}>
                  SOLICITAR
                </Button>
              </ServiceCard>
            </Grid>

            <Grid item xs={12} md={4}>
              <ServiceCard>
                <Typography variant="h4" gutterBottom>♻️</Typography>
                <Typography variant="h6" gutterBottom>EcoRuta</Typography>
                <Typography variant="body2" color="textSecondary">
                  Recicla y gana puntos con las MIPYMES
                </Typography>
                <Button 
                  variant="contained" 
                  color="primary" 
                  fullWidth 
                  sx={{ mt: 2 }}
                  onClick={() => navigate('/reciclar')}
                >
                  IR A ECORUTA
                </Button>
              </ServiceCard>
            </Grid>
          </Grid>
        )}
      </ContentBox>
    </Fragment>
  );
};

export default Analytics;