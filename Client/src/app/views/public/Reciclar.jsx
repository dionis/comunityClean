import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Card, CardContent, Grid, Chip, Box,
  CircularProgress, Button, TextField, Select, MenuItem, FormControl,
  InputLabel, IconButton,
} from '@material-ui/core';
import { Close, PhotoCamera } from '@material-ui/icons';

const API = 'http://localhost:8000/api/v1';

export default function Reciclar() {
  const [mipymes, setMipymes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [formData, setFormData] = useState({
    foto: null,           // File object
    fotoPreview: null,    // Object URL para preview
    ubicacion: '',
    residuos_detectados: '',
    mipymeDestinoId: '',
  });
  const [submitting, setSubmitting] = useState(false);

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
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validar tipo y tamaño (5MB)
    if (!file.type.startsWith('image/')) {
      setMsg('❌ Solo se permiten imágenes');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMsg('❌ La imagen no debe superar 5 MB');
      return;
    }

    const preview = URL.createObjectURL(file);
    setFormData({ ...formData, foto: file, fotoPreview: preview });
    setMsg('');
  };

  const clearFoto = () => {
    if (formData.fotoPreview) URL.revokeObjectURL(formData.fotoPreview);
    setFormData({ ...formData, foto: null, fotoPreview: null });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg('');

    try {
      const formDataToSend = new FormData();
      if (formData.foto) formDataToSend.append('foto', formData.foto);
      formDataToSend.append('ubicacion', formData.ubicacion);
      formDataToSend.append('residuos_detectados', formData.residuos_detectados);
      if (formData.mipymeDestinoId) formDataToSend.append('mipymeDestinoId', formData.mipymeDestinoId);
      // Coordenadas fijas Santiago de Cuba
      formDataToSend.append('latitude', '20.0169');
      formDataToSend.append('longitude', '-75.8233');

      const res = await fetch(`${API}/reciclaje`, {
        method: 'POST',
        body: formDataToSend, // NO poner Content-Type, el browser lo hace con boundary
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setMsg(`✅ Reporte creado. Puntos ganados: ${data.puntos_ganados}`);
      setFormData({
        foto: null,
        fotoPreview: null,
        ubicacion: '',
        residuos_detectados: '',
        mipymeDestinoId: '',
      });
    } catch (err) {
      setMsg(`❌ Error: ${err.message}`);
    } finally {
      setSubmitting(false);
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
            {/* Campo de archivo con preview */}
            <Box mb={2}>
              <input
                type="file"
                accept="image/*"
                id="foto-input"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <label htmlFor="foto-input" style={{ cursor: 'pointer', display: 'block' }}>
                {formData.fotoPreview ? (
                  <Box position="relative" style={{ maxWidth: 300, borderRadius: 8, overflow: 'hidden', border: '2px solid #2d6a4f' }}>
                    <img
                      src={formData.fotoPreview}
                      alt="Preview"
                      style={{ width: '100%', height: 'auto', display: 'block' }}
                    />
                    <IconButton
                      size="small"
                      onClick={(e) => { e.preventDefault(); clearFoto(); }}
                      style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.6)', color: 'white' }}
                    >
                      <Close fontSize="small" />
                    </IconButton>
                  </Box>
                ) : (
                  <Box
                    onClick={() => document.getElementById('foto-input').click()}
                    style={{
                      border: '2px dashed #2d6a4f',
                      borderRadius: 8,
                      padding: 40,
                      textAlign: 'center',
                      cursor: 'pointer',
                      background: '#f1f8e9',
                      transition: 'background 0.2s',
                    }}
                    onMouseEnter={(e) => e.target.style.background = '#e8f5e9'}
                    onMouseLeave={(e) => e.target.style.background = '#f1f8e9'}
                  >
                    <PhotoCamera style={{ fontSize: 48, color: '#2d6a4f', marginBottom: 16 }} />
                    <Typography variant="body1" color="textSecondary">
                      Click o arrastra para subir una foto<br />
                      <small>(JPG, PNG, máx. 5 MB)</small>
                    </Typography>
                  </Box>
                )}
              </label>
            </Box>

            <TextField
              fullWidth
              label="Ubicación (ej: Calle Heredia #123)"
              name="ubicacion"
              value={formData.ubicacion}
              onChange={handleChange}
              margin="normal"
              required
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
            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              size="large"
              disabled={submitting}
              style={{ marginTop: 16 }}
            >
              {submitting ? 'Enviando...' : 'Enviar reporte de reciclaje'}
            </Button>
          </form>
          {msg && (
            <Box
              sx={{
                mt: 2, p: 2, borderRadius: 2,
                bgcolor: msg.includes('✅') ? '#d8f3dc' : '#ffe5e5',
                color: msg.includes('✅') ? '#1b4332' : '#c1121f',
                borderLeft: `4px solid ${msg.includes('✅') ? '#2d6a4f' : '#e63946'}`,
              }}
            >
              <Typography variant="body2">{msg}</Typography>
            </Box>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}