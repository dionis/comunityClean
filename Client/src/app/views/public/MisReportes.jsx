import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Card, CardContent, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, Chip, Box,
  CircularProgress, Grid,
} from '@material-ui/core';
import { Snackbar, Alert } from '@mui/material';
import { makeStyles } from '@material-ui/core/styles';
import { Navigate } from 'react-router-dom';
import useAuth from 'app/hooks/useAuth';

const API = 'http://localhost:8000/api/v1';

const useStyles = makeStyles(() => ({
  root: {
    width: '100%',
    overflowX: 'auto',
    marginTop: 16,
  },
  table: {
    minWidth: 750,
  },
  emptyState: {
    textAlign: 'center',
    padding: 48,
  },
  sectionTitle: {
    marginTop: 32,
    marginBottom: 16,
    color: '#1b5e20',
  },
  card: {
    marginBottom: 24,
    borderRadius: 12,
    boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
  },
}));

const statusLabels = {
  PENDIENTE: '⏳ Pendiente',
  EN_GESTION: '🔧 En gestión',
  ATENDIDO: '✅ Atendido',
  RECHAZADO: '❌ Rechazado',
  pendiente: '⏳ Pendiente',
  entregado: '✅ Entregado',
};

const priorityLabels = {
  BAJA: '🟢 Baja',
  MEDIA: '🟡 Media',
  ALTA: '🟠 Alta',
  URGENTE: '🔴 Urgente',
};

const getStatusColor = (status) => {
  const colors = {
    PENDIENTE: '#fff3e0',
    EN_GESTION: '#e3f2fd',
    ATENDIDO: '#d8f3dc',
    RECHAZADO: '#ffe5e5',
    pendiente: '#fff3e0',
    entregado: '#d8f3dc',
  };
  const textColors = {
    PENDIENTE: '#e65100',
    EN_GESTION: '#1565c0',
    ATENDIDO: '#1b4332',
    RECHAZADO: '#c1121f',
    pendiente: '#e65100',
    entregado: '#1b4332',
  };
  return { background: colors[status] || '#f5f5f5', color: textColors[status] || '#333' };
};

export default function MisReportes() {
  const classes = useStyles();
  const { user, isAuthenticated } = useAuth();
  const [basuraReports, setBasuraReports] = useState([]);
  const [reciclajeReports, setReciclajeReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [snack, setSnack] = useState({ open: false, msg: '', severity: 'success' });
  const [activeTab, setActiveTab] = useState('basura');

  // useEffect SIEMPRE se ejecuta (regla de hooks)
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      loadReports();
    }
  }, [isAuthenticated, user?.id]);

  // Early return DESPUÉS de los hooks
  if (!isAuthenticated) {
    return <Navigate to="/session/signin" replace />;
  }

  const loadReports = async () => {
    if (!user?.id) return;
    
    try {
      setLoading(true);
      const [basuraRes, reciclajeRes] = await Promise.all([
        fetch(`${API}/requests/user/${user.id}`).then(r => r.json()).catch(() => []),
        fetch(`${API}/reciclaje?ciudadanoId=${user.id}`).then(r => r.json()).catch(() => []),
      ]);
      
      setBasuraReports(Array.isArray(basuraRes) ? basuraRes : []);
      setReciclajeReports(Array.isArray(reciclajeRes) ? reciclajeRes : []);
    } catch (err) {
      console.error('Error cargando reportes:', err);
      showSnack('Error al cargar tus reportes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showSnack = (msg, severity = 'success') => {
    setSnack({ open: true, msg, severity });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('es-ES', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const getStatusChipStyle = (status) => {
    const style = getStatusColor(status);
    return {
      backgroundColor: style.background,
      color: style.color,
      fontWeight: 600,
    };
  };

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Box display="flex" justifyContent="center" mt={10}>
          <CircularProgress color="primary" size={50} />
        </Box>
      </Container>
    );
  }

  const currentReports = activeTab === 'basura' ? basuraReports : reciclajeReports;
  const isBasura = activeTab === 'basura';

  return (
    <Container maxWidth="lg">
      <Box mb={4}>
        <Typography variant="h4" gutterBottom>📋 Mis Reportes</Typography>
        <Typography variant="subtitle1" color="textSecondary">
          Hola {user?.name}, aquí puedes ver el estado de tus solicitudes
        </Typography>
      </Box>

      {/* Tabs */}
      <Box style={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Button
          variant={activeTab === 'basura' ? 'contained' : 'outlined'}
          color="primary"
          onClick={() => setActiveTab('basura')}
          startIcon="🗑️"
        >
          Reportes de Basura ({basuraReports.length})
        </Button>
        <Button
          variant={activeTab === 'reciclaje' ? 'contained' : 'outlined'}
          color="secondary"
          onClick={() => setActiveTab('reciclaje')}
          startIcon="♻️"
        >
          Reportes de Reciclaje ({reciclajeReports.length})
        </Button>
      </Box>

      {/* Reportes de Basura */}
      {isBasura && (
        <Card className={classes.card}>
          <CardContent>
            <Typography variant="h6" className={classes.sectionTitle}>
              🗑️ Reportes de Acumulación de Basura
            </Typography>
            
            {currentReports.length === 0 ? (
              <Box className={classes.emptyState}>
                <Typography variant="h6" color="textSecondary" gutterBottom>
                  No tienes reportes de basura
                </Typography>
                <Typography variant="body2" color="textSecondary" paragraph>
                  Usa la página "Consulta Zonas" para reportar acumulación de basura en tu zona
                </Typography>
                <Button 
                  variant="contained" 
                  color="primary" 
                  href="/consulta"
                  style={{ marginTop: 16 }}
                >
                  Ir a Consulta Zonas
                </Button>
              </Box>
            ) : (
              <TableContainer className={classes.root}>
                <Table className={classes.table} size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Fecha</TableCell>
                      <TableCell>Zona</TableCell>
                      <TableCell>Ubicación</TableCell>
                      <TableCell>Estado</TableCell>
                      <TableCell>Prioridad</TableCell>
                      <TableCell>Imagen</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {currentReports.map((report) => (
                      <TableRow key={report.id} hover>
                        <TableCell>{formatDate(report.createdAt)}</TableCell>
                        <TableCell>
                          <Typography variant="body2" style={{ fontWeight: 600 }}>
                            {report.zone?.name || 'Sin zona'}
                          </Typography>
                          {report.zone?.institution && (
                            <Typography variant="caption" color="textSecondary">
                              {report.zone.institution.name}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {report.locations || 'Sin detalles'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={statusLabels[report.status] || report.status}
                            size="small"
                            style={getStatusChipStyle(report.status)}
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={priorityLabels[report.priority] || report.priority}
                            size="small"
                            variant="outlined"
                            color={report.priority === 'URGENTE' ? 'error' : report.priority === 'ALTA' ? 'warning' : 'default'}
                          />
                        </TableCell>
                        <TableCell>
                          {report.image_url && (
                            <Button
                              size="small"
                              href={report.image_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              variant="outlined"
                              startIcon="🖼️"
                            >
                              Ver foto
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      )}

      {/* Reportes de Reciclaje */}
      {!isBasura && (
        <Card className={classes.card}>
          <CardContent>
            <Typography variant="h6" className={classes.sectionTitle}>
              ♻️ Reportes de Reciclaje (EcoRuta)
            </Typography>
            
            {currentReports.length === 0 ? (
              <Box className={classes.emptyState}>
                <Typography variant="h6" color="textSecondary" gutterBottom>
                  No tienes reportes de reciclaje
                </Typography>
                <Typography variant="body2" color="textSecondary" paragraph>
                  Usa la página "EcoRuta" para reportar tus reciclajes y ganar puntos
                </Typography>
                <Button 
                  variant="contained" 
                  color="secondary" 
                  href="/reciclar"
                  style={{ marginTop: 16 }}
                >
                  Ir a EcoRuta
                </Button>
              </Box>
            ) : (
              <TableContainer className={classes.root}>
                <Table className={classes.table} size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Fecha</TableCell>
                      <TableCell>Ubicación</TableCell>
                      <TableCell>Residuos</TableCell>
                      <TableCell>MIPYME Destino</TableCell>
                      <TableCell>Estado</TableCell>
                      <TableCell>Puntos</TableCell>
                      <TableCell>Imagen</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {currentReports.map((report) => (
                      <TableRow key={report.id} hover>
                        <TableCell>{formatDate(report.createdAt)}</TableCell>
                        <TableCell>
                          <Typography variant="body2">{report.ubicacion || 'Sin ubicación'}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{report.residuos_detectados || 'No especificados'}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {report.mipymeDestino?.nombre || 'Sin MIPYME asignada'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={statusLabels[report.estado] || report.estado}
                            size="small"
                            style={getStatusChipStyle(report.estado)}
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={`${report.puntos_ganados} pts`}
                            size="small"
                            color="primary"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          {report.foto_url && (
                            <Button
                              size="small"
                              href={report.foto_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              variant="outlined"
                              startIcon="🖼️"
                            >
                              Ver foto
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            
            {/* Resumen de puntos totales */}
            {reciclajeReports.length > 0 && (
              <Box style={{ marginTop: 24, padding: 16, background: '#f1f8e9', borderRadius: 8 }}>
                <Typography variant="h6" style={{ color: '#2d6a4f' }}>
                  🏆 Total puntos acumulados: {reciclajeReports.reduce((sum, r) => sum + (r.puntos_ganados || 0), 0)}
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      )}

      {/* Snackbar */}
      <Snackbar
        open={snack.open}
        autoHideDuration={3000}
        onClose={() => setSnack({ ...snack, open: false })}
      >
        <Alert severity={snack.severity} variant="filled" onClose={() => setSnack({ ...snack, open: false })}>
          {snack.msg}
        </Alert>
      </Snackbar>
    </Container>
  );
}