import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Card, CardContent, Grid, Chip, Box,
  CircularProgress, Button, TextField, Select, MenuItem, FormControl,
  InputLabel,
} from '@material-ui/core';

const API = 'http://localhost:8000/api/v1';

export default function Reciclar() {
  const [mipymes, setMipymes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [formData, setFormData] = useState({
    foto_url: '',
    ubicacion: '',
    residuos_detectados: '',
    mipymeDestinoId: '',
  });

  useEffect(() => {
    fetch(`${API}/mipymes`)
      .then((res) => res.json())
      .then((data) => {
        setMipymes(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/reciclaje`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          mipymeDestinoId: formData.mipymeDestinoId ? parseInt(formData.mipymeDestinoId) : null,
          latitude: 20.0169,
          longitude: -75.8233,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setMsg(`✅ Reporte creado. Puntos ganados: ${data.puntos_ganados}`);
      setFormData({ foto_url: '', ubicacion: '', residuos_detectados: '', mipymeDestinoId: '' });
    } catch (err) {
      setMsg(`❌ Error: ${err.message}`);
    }
  };

  if (loading) {
    return <Box display="flex" justifyContent="center" mt={10}><CircularProgress /></Box>;
  }

  return (
    <Container maxWidth="md" style={{ marginTop: 40, marginBottom: 40 }}>
      <Typography variant="h4" gutterBottom>♻️ EcoRuta - Reciclaje</Typography>
      <Typography variant="subtitle1" color="textSecondary" gutterBottom>
        Separa tus residuos valorizables y llévalos a las MIPYMES recicladoras
      </Typography>

      {/* Lista de MIPYMES */}
      <Typography variant="h6" style={{ marginTop: 30 }}>📍 MIPYMES recicladoras cercanas</Typography>
      <Grid container spacing={3} style={{ marginTop: 16 }}>
        {mipymes.map((m) => (
          <Grid item xs={12} md={4} key={m.id}>
            <Card>
              <CardContent>
                <Typography variant="h6">{m.nombre}</Typography>
                <Typography variant="body2" color="textSecondary">{m.tipo_negocio}</Typography>
                <Typography variant="body2" style={{ marginTop: 8 }}>{m.direccion}</Typography>
                <Typography variant="body2">🕐 {m.horario_atencion}</Typography>
                <Typography variant="body2">📞 {m.contacto}</Typography>
                
                <Typography variant="subtitle2" style={{ marginTop: 12 }}>Acepta:</Typography>
                {m.acepta && m.acepta.map((r) => (
                  <Chip
                    key={r.id}
                    label={`${r.tipo_residuo} - $${r.precio_por_kg}/kg`}
                    color="primary"
                    size="small"
                    style={{ margin: '4px 2px' }}
                  />
                ))}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Formulario de reporte */}
      <Card style={{ marginTop: 30 }}>
        <CardContent>
          <Typography variant="h6">📸 Reportar reciclaje</Typography>
          <form onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="URL de la foto (opcional)"
              name="foto_url"
              value={formData.foto_url}
              onChange={handleChange}
              margin="normal"
            />
            <TextField
              fullWidth
              label="Ubicación (ej: Calle Heredia #123)"
              name="ubicacion"
              value={formData.ubicacion}
              onChange={handleChange}
              margin="normal"
            />
            <TextField
              fullWidth
              label="Tipos de residuos (ej: plastico, carton)"
              name="residuos_detectados"
              value={formData.residuos_detectados}
              onChange={handleChange}
              margin="normal"
              helperText="Separados por coma: plastico, vidrio, metal, carton, aluminio"
            />
            <FormControl fullWidth margin="normal">
              <InputLabel>MIPYME destino (opcional)</InputLabel>
              <Select
                name="mipymeDestinoId"
                value={formData.mipymeDestinoId}
                onChange={handleChange}
              >
                <MenuItem value="">Ninguna</MenuItem>
                {mipymes.map((m) => (
                  <MenuItem key={m.id} value={m.id}>{m.nombre}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button type="submit" variant="contained" color="primary" style={{ marginTop: 16 }}>
              Enviar reporte de reciclaje
            </Button>
          </form>
          {msg && (
  <Box style={{
    marginTop: 16,
    padding: '12px 16px',
    borderRadius: 8,
    background: msg.includes('✅') ? '#d8f3dc' : '#ffe5e5',
    color: msg.includes('✅') ? '#1b4332' : '#c1121f',
    borderLeft: `4px solid ${msg.includes('✅') ? '#2d6a4f' : '#e63946'}`,
  }}>
    <Typography variant="body2">{msg}</Typography>
  </Box>
)}
        </CardContent>
      </Card>
    </Container>
  );
}