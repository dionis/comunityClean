import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Card, CardContent, Table, TableBody,
  TableCell, TableRow, Chip, Box, CircularProgress, Button,
} from '@material-ui/core';

const API = 'http://localhost:8000/api/v1';

export default function ZonaConsulta() {
  const [zona, setZona] = useState(null);
  const [reportes, setReportes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const cargar = async () => {
    setLoading(true);
    try {
      const r = await fetch(`${API}/zones/Z01`);
      const d = await r.json();
      setZona(d);
      const rl = await fetch(`${API}/reports/Z01`);
      const list = await rl.json();
      setReportes(Array.isArray(list) ? list : []);
    } catch (e) {
      setMsg('No se pudo cargar. ¿El servidor está corriendo en :8000?');
    }
    setLoading(false);
  };

  useEffect(() => { cargar(); }, []);

  const reportar = async () => {
    try {
      await fetch(`${API}/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zoneCode: 'Z01',
          description: 'Contenedor desbordado en calle Heredia, riesgo de dengue',
          image_url: 'https://ejemplo.cu/foto-santiago.jpg',
          locations: 'Calle Heredia y San Basilio, Los Hoyos',
          latitude: 20.0169, longitude: -75.8233, amountGarbage: 5,
        }),
      });
      await cargar();
      setMsg('✅ Reporte enviado correctamente');
    } catch (e) {
      setMsg('❌ Error al enviar el reporte');
    }
  };

  if (loading)
    return <Box display="flex" justifyContent="center" mt={10}><CircularProgress /></Box>;
  if (!zona)
    return <Container style={{ marginTop: 40 }}><Typography color="error">{msg}</Typography></Container>;

  return (
    <Container maxWidth="sm" style={{ marginTop: 40, marginBottom: 40 }}>
      <Typography variant="h4" gutterBottom>♻️ ComunityClean 2.0</Typography>
      <Typography variant="subtitle1" color="textSecondary" gutterBottom>
        Consulta ciudadana — sin necesidad de crear cuenta
      </Typography>

      <Card style={{ marginTop: 16 }}>
        <CardContent>
          <Typography variant="h6">📍 {zona.name}</Typography>
          <Typography variant="body2" color="textSecondary">{zona.description}</Typography>
          <Typography variant="body2" style={{ marginTop: 8 }}>
            <b>Institución:</b> {zona.institution && zona.institution.name}
          </Typography>

          <Typography variant="subtitle1" style={{ marginTop: 16 }}>🗓️ Horarios de recogida</Typography>
          <Table size="small">
            <TableBody>
              {zona.schedules && zona.schedules.map((s, i) => (
                <TableRow key={i}>
                  <TableCell>{s.dayOfWeek}</TableCell>
                  <TableCell>⏰ {s.time}</TableCell>
                  <TableCell><Chip label={s.containerState} size="small" color="primary" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {zona.alerts && zona.alerts.length > 0 && (
            <Box style={{ background: '#fff0f0', borderLeft: '4px solid #e63946', padding: 12, marginTop: 16, borderRadius: 8 }}>
              <Typography variant="body2"><b>⚠️ Alerta sanitaria:</b> {zona.alerts[0].message}</Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      <Card style={{ marginTop: 16 }}>
        <CardContent>
          <Typography variant="h6">📸 Reportar acumulación (caso Mariela)</Typography>
          <Typography variant="body2" color="textSecondary">
            Contenedor desbordado en calle Heredia, Los Hoyos, Santiago de Cuba
          </Typography>
          <Button variant="contained" color="primary" onClick={reportar} style={{ marginTop: 12 }}>
            Reportar con foto y ubicación
          </Button>
          {msg && <Typography variant="body2" style={{ marginTop: 12 }}>{msg}</Typography>}
        </CardContent>
      </Card>

      {reportes.length > 0 && (
        <Card style={{ marginTop: 16 }}>
          <CardContent>
            <Typography variant="h6">📋 Reportes de la zona (vista institución)</Typography>
            {reportes.map((r) => (
              <Box key={r.id} style={{ borderBottom: '1px solid #eee', padding: '8px 0' }}>
                <Typography variant="body2"><b>{r.locations && r.locations.split('|')[0]}</b></Typography>
                <Chip label={r.status} size="small" style={{ marginRight: 8 }} />
                <Chip label={`📍 ${r.latitude}, ${r.longitude}`} size="small" color="secondary" />
              </Box>
            ))}
          </CardContent>
        </Card>
      )}
    </Container>
  );
}