import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Card, CardContent, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, IconButton, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions, FormControl,
  InputLabel, Select, MenuItem, Chip, Box, CircularProgress, Grid,
} from '@material-ui/core';
import { Snackbar, Alert } from '@mui/material';
import { Add, Edit, Delete, Close } from '@material-ui/icons';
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
    minWidth: 750,
  },
  actionButtons: {
    display: 'flex',
    gap: 8,
  },
  dialogForm: {
    minWidth: 450,
  },
  formGroup: {
    marginBottom: 16,
  },
  chipNormal: { background: '#2d6a4f', color: 'white' },
  chipLleno: { background: '#f9a825', color: 'white' },
  chipDesbordado: { background: '#c62828', color: 'white' },
  chipSinServicio: { background: '#9e9e9e', color: 'white' },
  fab: {
    position: 'fixed',
    bottom: 24,
    right: 24,
    zIndex: 1000,
  },
}));

const dayOptions = [
  'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo',
];

const stateOptions = [
  { value: 'NORMAL', label: '✅ Normal' },
  { value: 'LLENO', label: '⚠️ Lleno' },
  { value: 'DESBORDADO', label: '🔴 Desbordado' },
  { value: 'SIN_SERVICIO', label: '⛔ Sin servicio' },
];

const getStateChipClass = (state, classes) => {
  const map = {
    NORMAL: classes.chipNormal,
    LLENO: classes.chipLleno,
    DESBORDADO: classes.chipDesbordado,
    SIN_SERVICIO: classes.chipSinServicio,
  };
  return map[state] || '';
};

export default function ZonasAdmin() {
  const classes = useStyles();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [zones, setZones] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    institutionId: '',
    latitude: '',
    longitude: '',
  });
  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState({ open: false, msg: '', severity: 'success' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [zonesRes, instRes] = await Promise.all([
        fetch(`${API}/zones`).then(r => r.json()),
        fetch(`${API}/institutions`).then(r => r.json()).catch(() => []),
      ]);
      setZones(Array.isArray(zonesRes) ? zonesRes : []);
      if (Array.isArray(instRes)) setInstitutions(instRes);
    } catch (err) {
      console.error('Error cargando datos:', err);
      showSnack('Error al cargar zonas', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showSnack = (msg, severity = 'success') => {
    setSnack({ open: true, msg, severity });
  };

  const handleOpenDialog = (zone = null) => {
    if (zone) {
      setEditingZone(zone);
      setFormData({
        code: zone.code,
        name: zone.name,
        description: zone.description || '',
        institutionId: zone.institutionId || '',
        latitude: zone.latitude || '',
        longitude: zone.longitude || '',
      });
    } else {
      setEditingZone(null);
      setFormData({ code: '', name: '', description: '', institutionId: '', latitude: '', longitude: '' });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingZone(null);
    setFormData({ code: '', name: '', description: '', institutionId: '', latitude: '', longitude: '' });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.code || !formData.name || !formData.institutionId) {
      showSnack('Código, nombre e institución son requeridos', 'error');
      return;
    }

    setSaving(true);
    try {
      const url = editingZone
        ? `${API}/zones/${editingZone.id}`
        : `${API}/zones`;
      const method = editingZone ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: formData.code.toUpperCase(),
          name: formData.name,
          description: formData.description,
          institutionId: parseInt(formData.institutionId),
          latitude: formData.latitude ? parseFloat(formData.latitude) : null,
          longitude: formData.longitude ? parseFloat(formData.longitude) : null,
        }),
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      showSnack(editingZone ? 'Zona actualizada' : 'Zona creada', 'success');
      handleCloseDialog();
      loadData();
    } catch (err) {
      showSnack(err.message || 'Error al guardar', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (zone) => {
    if (!window.confirm(`¿Eliminar zona "${zone.name}"?`)) return;

    try {
      const res = await fetch(`${API}/zones/${zone.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      showSnack('Zona eliminada', 'success');
      loadData();
    } catch (err) {
      showSnack(err.message || 'Error al eliminar', 'error');
    }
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
        <Typography variant="h4">📍 Gestión de Zonas</Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Add />}
          onClick={() => handleOpenDialog()}
        >
          Nueva zona
        </Button>
      </Box>

      <Card>
        <CardContent>
          <TableContainer className={classes.root}>
            <Table className={classes.table} size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Código</TableCell>
                  <TableCell>Nombre</TableCell>
                  <TableCell>Institución</TableCell>
                  <TableCell>Horarios</TableCell>
                  <TableCell align="right">Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {zones.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" style={{ padding: 32 }}>
                      <Typography color="textSecondary">No hay zonas registradas</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  zones.map((zone) => (
                    <TableRow key={zone.id} hover>
                      <TableCell>
                        <Chip label={zone.code} size="small" variant="outlined" color="primary" />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" style={{ fontWeight: 600 }}>
                          {zone.name}
                        </Typography>
                        {zone.description && (
                          <Typography variant="caption" color="textSecondary">
                            {zone.description}
                          </Typography>
                        )}
                        {zone.latitude && zone.longitude && (
                          <Typography variant="caption" color="primary">
                            📍 {zone.latitude.toFixed(4)}, {zone.longitude.toFixed(4)}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {zone.institution?.name || 'Sin institución'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {(zone.schedules || []).length > 0 ? (
                          (zone.schedules || []).map((s, i) => {
                            const state = s.containerState || 'NORMAL';
                            const stateColors = {
                              NORMAL: '#2d6a4f',
                              LLENO: '#f9a825',
                              DESBORDADO: '#c62828',
                              SIN_SERVICIO: '#9e9e9e',
                            };
                            const stateLabels = {
                              NORMAL: '✅ Normal',
                              LLENO: '⚠️ Lleno',
                              DESBORDADO: '🔴 Desbordado',
                              SIN_SERVICIO: '⛔ Sin servicio',
                            };
                            
                            return (
                              <Chip
                                key={i}
                                label={`${s.dayOfWeek} ${s.time}`}
                                size="small"
                                className={getStateChipClass(s.containerState, classes)}
                                variant="outlined"
                              />
                            );
                          })
                        ) : (
                          <Typography variant="caption" color="textSecondary">
                            Sin horarios
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Box className={classes.actionButtons}>
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleOpenDialog(zone)}
                            aria-label="Editar"
                          >
                            <Edit fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDelete(zone)}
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
          </TableContainer>
        </CardContent>
      </Card>

      {/* Dialog Nueva/Editar Zona */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
        PaperProps={{ className: classes.dialogForm }}
      >
        <DialogTitle>
          {editingZone ? '✏️ Editar zona' : '➕ Nueva zona'}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2} style={{ padding: 16 }}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Código *"
                  name="code"
                  value={formData.code}
                  onChange={handleChange}
                  required
                  disabled={!!editingZone}
                  helperText={editingZone ? 'El código no se puede modificar' : 'Ej: Z01, Z02...'}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Nombre *"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Descripción"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  multiline
                  rows={2}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
                  <InputLabel>Institución *</InputLabel>
                  <Select
                    name="institutionId"
                    value={formData.institutionId}
                    onChange={handleChange}
                    label="Institución"
                  >
                    {institutions.map((inst) => (
                      <MenuItem key={inst.id} value={inst.id}>
                        {inst.name} ({inst.type})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Latitud (opcional)"
                  name="latitude"
                  value={formData.latitude}
                  onChange={handleChange}
                  type="number"
                  step="0.0001"
                  inputProps={{ placeholder: '20.0247' }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Longitud (opcional)"
                  name="longitude"
                  value={formData.longitude}
                  onChange={handleChange}
                  type="number"
                  step="0.0001"
                  inputProps={{ placeholder: '-75.8219' }}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions style={{ padding: 16 }}>
            <Button onClick={handleCloseDialog} disabled={saving}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={saving}
            >
              {saving ? <CircularProgress size={20} color="inherit" /> : (editingZone ? 'Guardar cambios' : 'Crear zona')}
            </Button>
          </DialogActions>
        </form>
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