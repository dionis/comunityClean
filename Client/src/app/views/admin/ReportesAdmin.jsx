import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Card, CardContent, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, IconButton, Chip, Box,
  CircularProgress, Dialog, DialogTitle, DialogContent,
  DialogActions, TablePagination, FormControl, InputLabel, Select, MenuItem, Grid,
} from '@material-ui/core';
import { Snackbar, Alert } from '@mui/material';
import { Edit, Delete, Visibility, Close } from '@material-ui/icons';
import { makeStyles } from '@material-ui/core/styles';
import { useNavigate } from 'react-router-dom';
import useAuth from 'app/hooks/useAuth';

const API = 'http://localhost:8000/api/v1';

const useStyles = makeStyles(() => ({
  root: {
    width: '100%',
    overflowX: 'auto',
    marginTop: 16,
  },
  table: {
    minWidth: 900,
  },
  actionButtons: {
    display: 'flex',
    gap: 8,
  },
  statusChip: {
    '&.PENDIENTE': { background: '#fff3e0', color: '#e65100' },
    '&.EN_GESTION': { background: '#e3f2fd', color: '#1565c0' },
    '&.ATENDIDO': { background: '#d8f3dc', color: '#1b4332' },
    '&.RECHAZADO': { background: '#ffe5e5', color: '#c1121f' },
  },
  priorityChip: {
    '&.BAJA': { background: '#e8f5e9', color: '#2d6a4f' },
    '&.MEDIA': { background: '#fff3e0', color: '#e65100' },
    '&.ALTA': { background: '#ffe0b2', color: '#ef6c00' },
    '&.URGENTE': { background: '#ffcdd2', color: '#c62828' },
  },
}));

const statusLabels = {
  PENDIENTE: '⏳ Pendiente',
  EN_GESTION: '🔧 En gestión',
  ATENDIDO: '✅ Atendido',
  RECHAZADO: '❌ Rechazado',
};

const priorityLabels = {
  BAJA: '🟢 Baja',
  MEDIA: '🟡 Media',
  ALTA: '🟠 Alta',
  URGENTE: '🔴 Urgente',
};

export default function ReportesAdmin() {
  const classes = useStyles();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState({ open: false, msg: '', severity: 'success' });
  const [pagination, setPagination] = useState({ page: 0, rowsPerPage: 10 });

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      setLoading(true);
      const [basuraRes, reciclajeRes] = await Promise.all([
        fetch(`${API}/requests`).then(r => r.json()).catch(() => []),
        fetch(`${API}/reciclaje`).then(r => r.json()).catch(() => []),
      ]);

      const basuraReports = (Array.isArray(basuraRes) ? basuraRes : []).map(r => ({
        ...r,
        tipo: 'basura',
        statusDisplay: statusLabels[r.status] || r.status,
        priorityDisplay: priorityLabels[r.priority] || r.priority,
        usuario: r.user ? `${r.user.name} ${r.user.last_name}` : 'Anónimo',
        fecha: r.createdAt,
      }));

      const reciclajeReports = (Array.isArray(reciclajeRes) ? reciclajeRes : []).map(r => ({
        ...r,
        tipo: 'reciclaje',
        statusDisplay: statusLabels[r.estado] || r.estado,
        priorityDisplay: '♻️ Reciclaje',
        usuario: r.ciudadano ? `${r.ciudadano.name} ${r.ciudadano.last_name}` : 'Anónimo',
        fecha: r.createdAt,
      }));

      const allReports = [...basuraReports, ...reciclajeReports]
        .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

      setReports(allReports);
    } catch (err) {
      console.error('Error cargando reportes:', err);
      showSnack('Error al cargar reportes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showSnack = (msg, severity = 'success') => {
    setSnack({ open: true, msg, severity });
  };

  const handleView = (report) => {
    setSelectedReport(report);
    setNewStatus(report.tipo === 'basura' ? report.status : report.estado);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedReport(null);
    setNewStatus('');
  };

  const handleStatusChange = async () => {
    if (!selectedReport || !newStatus) return;

    setSaving(true);
    try {
      let url, method, body;
      
      if (selectedReport.tipo === 'basura') {
        url = `${API}/requests/${selectedReport.id}`;
        method = 'PUT';
        body = { status: newStatus };
      } else {
        url = `${API}/reciclaje/${selectedReport.id}`;
        method = 'PUT';
        body = { estado: newStatus };
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      showSnack('Estado actualizado', 'success');
      handleCloseDialog();
      loadReports();
    } catch (err) {
      showSnack(err.message || 'Error al actualizar', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (report) => {
    if (!window.confirm(`¿Eliminar este reporte?`)) return;

    try {
      let url;
      if (report.tipo === 'basura') {
        url = `${API}/requests/${report.id}`;
      } else {
        url = `${API}/reciclaje/${report.id}`;
      }

      const res = await fetch(url, { method: 'DELETE' });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      showSnack('Reporte eliminado', 'success');
      loadReports();
    } catch (err) {
      showSnack(err.message || 'Error al eliminar', 'error');
    }
  };

  const handleChangePage = (event, newPage) => {
    setPagination({ ...pagination, page: newPage });
  };

  const handleChangeRowsPerPage = (event) => {
    setPagination({ ...pagination, rowsPerPage: parseInt(event.target.value), page: 0 });
  };

  const displayedReports = reports.slice(
    pagination.page * pagination.rowsPerPage,
    pagination.page * pagination.rowsPerPage + pagination.rowsPerPage
  );

  const getStatusChipClass = (status) => {
    return `statusChip ${status}`;
  };

  const getPriorityChipClass = (priority) => {
    return `priorityChip ${priority}`;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={5}>
        <CircularProgress color="primary" size={50} />
      </Box>
    );
  }

  return (
    <Container maxWidth="xl">
      <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">📊 Gestión de Reportes</Typography>
        <Typography variant="body2" color="textSecondary">
          Total: {reports.length} ({reports.filter(r => r.tipo === 'basura').length} basura, {reports.filter(r => r.tipo === 'reciclaje').length} reciclaje)
        </Typography>
      </Box>

      <Card>
        <CardContent>
          <TableContainer className={classes.root}>
            <Table className={classes.table} size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Tipo</TableCell>
                  <TableCell>Usuario</TableCell>
                  <TableCell>Ubicación / Zona</TableCell>
                  <TableCell>Estado</TableCell>
                  <TableCell>Prioridad</TableCell>
                  <TableCell>Fecha</TableCell>
                  <TableCell align="right">Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {displayedReports.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" style={{ padding: 32 }}>
                      <Typography color="textSecondary">No hay reportes</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  displayedReports.map((report) => (
                    <TableRow key={report.id} hover>
                      <TableCell>
                        <Chip
                          label={report.tipo === 'basura' ? '🗑️ Basura' : '♻️ Reciclaje'}
                          size="small"
                          variant="outlined"
                          color={report.tipo === 'basura' ? 'default' : 'primary'}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{report.usuario}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {report.tipo === 'basura' 
                            ? (report.locations || report.zone?.name || 'Sin ubicación')
                            : (report.ubicacion || 'Sin ubicación')
                          }
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={report.statusDisplay}
                          size="small"
                          className={getStatusChipClass(report.tipo === 'basura' ? report.status : report.estado)}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={report.priorityDisplay}
                          size="small"
                          className={getPriorityChipClass(report.tipo === 'basura' ? report.priority : 'MEDIA')}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {new Date(report.fecha).toLocaleDateString('es-ES', {
                            day: '2-digit', month: '2-digit', year: 'numeric',
                            hour: '2-digit', minute: '2-digit'
                          })}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Box className={classes.actionButtons}>
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleView(report)}
                            aria-label="Ver/Editar"
                          >
                            <Visibility fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDelete(report)}
                            aria-label="Eliminar"
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            <TablePagination
              rowsPerPageOptions={[5, 10, 25]}
              component="div"
              count={reports.length}
              rowsPerPage={pagination.rowsPerPage}
              page={pagination.page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          </TableContainer>
        </CardContent>
      </Card>

      {/* Dialog Ver/Editar Reporte */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          📋 Detalle de Reporte {selectedReport?.tipo === 'basura' ? '(Basura)' : '(Reciclaje)'}
        </DialogTitle>
        {selectedReport && (
          <DialogContent style={{ padding: 16 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="textSecondary">ID</Typography>
                <Typography variant="body2">{selectedReport.id}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="textSecondary">Tipo</Typography>
                <Typography variant="body2">
                  {selectedReport.tipo === 'basura' ? '🗑️ Basura' : '♻️ Reciclaje'}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="textSecondary">Usuario</Typography>
                <Typography variant="body2">{selectedReport.usuario}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="textSecondary">Email</Typography>
                <Typography variant="body2">{selectedReport.user?.email || selectedReport.ciudadano?.email || 'N/A'}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="body2" color="textSecondary">Ubicación</Typography>
                <Typography variant="body2">
                  {selectedReport.tipo === 'basura' 
                    ? (selectedReport.locations || selectedReport.zone?.name || 'Sin ubicación')
                    : (selectedReport.ubicacion || 'Sin ubicación')
                  }
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="textSecondary">Estado actual</Typography>
                <Chip
                  label={statusLabels[selectedReport.tipo === 'basura' ? selectedReport.status : selectedReport.estado]}
                  size="small"
                  className={getStatusChipClass(selectedReport.tipo === 'basura' ? selectedReport.status : selectedReport.estado)}
                  variant="outlined"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="textSecondary">Prioridad</Typography>
                <Chip
                  label={priorityLabels[selectedReport.tipo === 'basura' ? selectedReport.priority : 'MEDIA']}
                  size="small"
                  className={getPriorityChipClass(selectedReport.tipo === 'basura' ? selectedReport.priority : 'MEDIA')}
                  variant="outlined"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="textSecondary">Fecha</Typography>
                <Typography variant="body2">
                  {new Date(selectedReport.fecha).toLocaleString('es-ES')}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="textSecondary">Zona</Typography>
                <Typography variant="body2">{selectedReport.zone?.name || 'N/A'}</Typography>
              </Grid>
              {selectedReport.tipo === 'reciclaje' && (
                <Grid item xs={12}>
                  <Typography variant="body2" color="textSecondary">Residuos detectados</Typography>
                  <Typography variant="body2">{selectedReport.residuos_detectados || 'N/A'}</Typography>
                </Grid>
              )}
              {selectedReport.image_url && (
                <Grid item xs={12}>
                  <Typography variant="body2" color="textSecondary">Imagen</Typography>
                  <img src={selectedReport.image_url} alt="Reporte" style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8 }} />
                </Grid>
              )}
              <Grid item xs={12}>
                <Typography variant="body2" color="textSecondary" style={{ marginTop: 16 }}>
                  Cambiar estado:
                </Typography>
                <FormControl fullWidth>
                  <Select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    label="Nuevo estado"
                  >
                    {Object.entries(statusLabels).map(([key, label]) => (
                      <MenuItem key={key} value={key}>{label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
        )}
        <DialogActions style={{ padding: 16 }}>
          <Button onClick={handleCloseDialog} disabled={saving}>
            Cerrar
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleStatusChange}
            disabled={saving || !newStatus}
          >
            {saving ? <CircularProgress size={20} color="inherit" /> : 'Actualizar estado'}
          </Button>
        </DialogActions>
      </Dialog>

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