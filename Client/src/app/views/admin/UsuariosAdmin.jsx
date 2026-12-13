import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Card, CardContent, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, IconButton, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions, FormControl,
  InputLabel, Select, MenuItem, Chip, Box, CircularProgress, Grid, TablePagination,
} from '@material-ui/core';
import { Snackbar, Alert } from '@mui/material';
import { Add, Edit, Delete, Close } from '@material-ui/icons';
import { makeStyles } from '@material-ui/core/styles';
import { Navigate, useNavigate } from 'react-router-dom';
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
    minWidth: 500,
  },
  chipCiudadano: { background: '#2d6a4f', color: 'white' },
  chipInstitucion: { background: '#1565c0', color: 'white' },
  chipAdmin: { background: '#6a1b9a', color: 'white' },
}));

const roleOptions = [
  { value: 1, label: 'Ciudadano' },
  { value: 2, label: 'Institución' },
  { value: 3, label: 'Administrador' },
];

const getRoleChipClass = (rolNum, classes) => {
  const map = {
    1: classes.chipCiudadano,
    2: classes.chipInstitucion,
    3: classes.chipAdmin,
  };
  return map[rolNum] || '';
};

const getRoleLabel = (rolNum) => {
  const map = { 1: 'Ciudadano', 2: 'Institución', 3: 'Administrador' };
  return map[rolNum] || 'Desconocido';
};

export default function UsuariosAdmin() {
  const classes = useStyles();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    last_name: '',
    email: '',
    username: '',
    ci: '',
    phoneNumber: '',
    rolNum: 1,
    password: '',
  });
  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState({ open: false, msg: '', severity: 'success' });
  const [pagination, setPagination] = useState({ page: 0, rowsPerPage: 10 });

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/users`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setUsers(data);
      }
    } catch (err) {
      console.error('Error cargando usuarios:', err);
      showSnack('Error al cargar usuarios', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showSnack = (msg, severity = 'success') => {
    setSnack({ open: true, msg, severity });
  };

  const handleOpenDialog = (user = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        name: user.name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        username: user.username || '',
        ci: user.ci || '',
        phoneNumber: user.phoneNumber || '',
        rolNum: user.rolNum || 1,
        password: '',
      });
    } else {
      setEditingUser(null);
      setFormData({
        name: '', last_name: '', email: '', username: '',
        ci: '', phoneNumber: '', rolNum: 1, password: '',
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingUser(null);
    setFormData({
      name: '', last_name: '', email: '', username: '',
      ci: '', phoneNumber: '', rolNum: 1, password: '',
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.username || !formData.ci) {
      showSnack('Nombre, email, username y CI son requeridos', 'error');
      return;
    }
    if (!editingUser && !formData.password) {
      showSnack('Contraseña es requerida para nuevos usuarios', 'error');
      return;
    }

    setSaving(true);
    try {
      const url = editingUser
        ? `${API}/users/${editingUser.id}`
        : `${API}/users/register`;
      const method = editingUser ? 'PUT' : 'POST';

      const body = {
        name: formData.name,
        last_name: formData.last_name,
        email: formData.email,
        username: formData.username,
        ci: formData.ci,
        phoneNumber: parseInt(formData.phoneNumber) || 0,
        rolNum: parseInt(formData.rolNum),
      };
      if (formData.password) body.password = formData.password;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (data.error || data.errors) throw new Error(data.error || data.errors[0]?.msg || 'Error al guardar');

      showSnack(editingUser ? 'Usuario actualizado' : 'Usuario creado', 'success');
      handleCloseDialog();
      loadUsers();
    } catch (err) {
      showSnack(err.message || 'Error al guardar', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`¿Eliminar usuario "${user.name} ${user.last_name}"?`)) return;

    try {
      const res = await fetch(`${API}/users/${user.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      showSnack('Usuario eliminado', 'success');
      loadUsers();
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

  const displayedUsers = users.slice(
    pagination.page * pagination.rowsPerPage,
    pagination.page * pagination.rowsPerPage + pagination.rowsPerPage
  );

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
        <Typography variant="h4">👥 Gestión de Usuarios</Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Add />}
          onClick={() => handleOpenDialog()}
        >
          Nuevo usuario
        </Button>
      </Box>

      <Card>
        <CardContent>
          <TableContainer className={classes.root}>
            <Table className={classes.table} size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Nombre</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Username</TableCell>
                  <TableCell>CI</TableCell>
                  <TableCell>Rol</TableCell>
                  <TableCell align="right">Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {displayedUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" style={{ padding: 32 }}>
                      <Typography color="textSecondary">No hay usuarios registrados</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  displayedUsers.map((user) => (
                    <TableRow key={user.id} hover>
                      <TableCell>
                        <Typography variant="body2" style={{ fontWeight: 600 }}>
                          {user.name} {user.last_name}
                        </Typography>
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.username}</TableCell>
                      <TableCell>{user.ci}</TableCell>
                      <TableCell>
                        <Chip
                          label={getRoleLabel(user.rolNum)}
                          size="small"
                          className={getRoleChipClass(user.rolNum, classes)}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Box className={classes.actionButtons}>
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleOpenDialog(user)}
                            aria-label="Editar"
                          >
                            <Edit fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDelete(user)}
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
              count={users.length}
              rowsPerPage={pagination.rowsPerPage}
              page={pagination.page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          </TableContainer>
        </CardContent>
      </Card>

      {/* Dialog Nuevo/Editar Usuario */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
        PaperProps={{ className: classes.dialogForm }}
      >
        <DialogTitle>
          {editingUser ? '✏️ Editar usuario' : '➕ Nuevo usuario'}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2} style={{ padding: 16 }}>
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
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Apellidos *"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Email *"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Username *"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="CI *"
                  name="ci"
                  value={formData.ci}
                  onChange={handleChange}
                  required
                  helperText="11 dígitos"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Teléfono"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  type="number"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
                  <InputLabel>Rol *</InputLabel>
                  <Select
                    name="rolNum"
                    value={formData.rolNum}
                    onChange={handleChange}
                    label="Rol"
                  >
                    {roleOptions.map((r) => (
                      <MenuItem key={r.value} value={r.value}>{r.label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label={editingUser ? 'Nueva contraseña (opcional)' : 'Contraseña *'}
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  required={!editingUser}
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
              {saving ? <CircularProgress size={20} color="inherit" /> : (editingUser ? 'Guardar cambios' : 'Crear usuario')}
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