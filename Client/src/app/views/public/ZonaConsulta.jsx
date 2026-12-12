import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Card, CardContent, Chip, Box,
  CircularProgress, Button,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';

const API = 'http://localhost:8000/api/v1';

const useStyles = makeStyles((theme) => ({
  hero: {
    background: 'linear-gradient(135deg, #2d6a4f 0%, #40916c 50%, #52b788 100%)',
    color: 'white',
    padding: theme.spacing(8, 4),
    textAlign: 'center',
    marginBottom: theme.spacing(4),
  },
  heroTitle: {
    fontSize: '3rem',
    fontWeight: 800,
    marginBottom: theme.spacing(2),
  },
  heroSubtitle: {
    fontSize: '1.25rem',
    opacity: 0.95,
  },
  zoneCard: {
    borderRadius: 16,
    boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
    border: '1px solid #e8f5e9',
    marginBottom: theme.spacing(3),
  },
  zoneHeader: {
    background: 'linear-gradient(135deg, #f1f8e9 0%, #e8f5e9 100%)',
    padding: theme.spacing(3),
  },
  scheduleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing(1.5, 0),
    borderBottom: '1px solid #f0f0f0',
  },
  alertBox: {
    background: 'linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)',
    borderLeft: '5px solid #e65100',
    borderRadius: 12,
    padding: theme.spacing(2.5),
    margin: theme.spacing(3, 0),
  },
  reportSection: {
    background: 'linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%)',
    borderRadius: 16,
    padding: theme.spacing(4),
    textAlign: 'center',
    marginTop: theme.spacing(4),
  },
  reportButton: {
    background: 'linear-gradient(135deg, #1565c0 0%, #1976d2 100%)',
    color: 'white',
    padding: theme.spacing(1.5, 4),
    fontSize: '1rem',
    fontWeight: 700,
    borderRadius: 30,
    textTransform: 'none',
    boxShadow: '0 4px 14px rgba(21, 101, 192, 0.4)',
    '&:hover': {
      background: 'linear-gradient(135deg, #0d47a1 0%, #1565c0 100%)',
    },
  },
  chipNormal: {
    background: '#2d6a4f',
    color: 'white',
    fontWeight: 700,
  },
  footer: {
    marginTop: theme.spacing(6),
    padding: theme.spacing(4),
    textAlign: 'center',
    color: '#666',
    borderTop: '1px solid #eee',
  },
}));

export default function ZonaConsulta() {
  const classes = useStyles();
  const [zona, setZona] = useState(null);
  const [horarios, setHorarios] = useState([]);
  const [alertas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/zones`)
      .then((res) => res.json())
      .then((data) => {
        console.log("ZONES DATA:", data);
        
        // Manejar array o objeto
        const zones = Array.isArray(data) ? data : [data];
        const zonaActual = zones[0];
        
        console.log("ZONA:", zonaActual);
        console.log("SCHEDULES:", zonaActual?.schedules);
        
        setZona(zonaActual || null);
        setHorarios(zonaActual?.schedules || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error:", err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={10}>
        <CircularProgress style={{ color: '#2d6a4f' }} size={60} />
      </Box>
    );
  }

  return (
    <Box>
      {/* HERO */}
      <Box className={classes.hero}>
        <Typography variant="h2" className={classes.heroTitle}>
          ♻️ CommunityClean 2.0
        </Typography>
        <Typography variant="h5" className={classes.heroSubtitle}>
          Consulta ciudadana — sin necesidad de crear cuenta
        </Typography>
      </Box>

      <Container maxWidth="md">
        {/* CARD DE ZONA */}
        {zona ? (
          <Card className={classes.zoneCard}>
            <Box className={classes.zoneHeader}>
              <Typography variant="h4" style={{ color: '#1b5e20', fontWeight: 700 }}>
                📍 {zona.name || 'Zona no especificada'}
              </Typography>
              <Typography variant="subtitle1" style={{ color: '#555', marginTop: 8 }}>
                {zona.description || 'Sin descripción'}
              </Typography>
              <Typography variant="body2" style={{ color: '#777', marginTop: 8 }}>
                Institución: {zona.institution?.name || 'Servicios Comunales'}
              </Typography>
            </Box>

            <CardContent>
              {/* HORARIOS */}
              <Typography variant="h6" style={{ color: '#1b5e20', fontWeight: 700, marginBottom: 16 }}>
                📅 Horarios de recogida
              </Typography>
              
              {horarios.length > 0 ? (
                horarios.map((h, i) => (
                  <Box key={i} className={classes.scheduleRow}>
                    <Typography variant="body1" style={{ fontWeight: 600 }}>
                      {h.dayOfWeek || h.day || 'Día no especificado'}
                    </Typography>
                    <Typography variant="body1">🕐 {h.time || '06:00'}</Typography>
                    <Chip label="NORMAL" className={classes.chipNormal} size="small" />
                  </Box>
                ))
              ) : (
                <Typography variant="body2" style={{ color: '#999' }}>
                  No hay horarios disponibles
                </Typography>
              )}

              {/* ALERTA */}
              {alertas.length > 0 && (
                <Box className={classes.alertBox}>
                  <Typography variant="h6" style={{ color: '#e65100', fontWeight: 700 }}>
                    ⚠️ Alerta sanitaria
                  </Typography>
                  {alertas.map((a, i) => (
                    <Typography key={i} variant="body1" style={{ marginTop: 8, color: '#333' }}>
                      {a.description || 'Acumulación de residuos detectada'}
                    </Typography>
                  ))}
                </Box>
              )}

              {/* REPORTAR */}
              <Box className={classes.reportSection}>
                <Typography variant="h5" style={{ color: '#0d47a1', fontWeight: 700, marginBottom: 8 }}>
                  📸 Reportar acumulación
                </Typography>
                <Typography variant="body1" style={{ color: '#555', marginBottom: 24 }}>
                  Contenedor desbordado en calle Heredia, Los Hoyos, Santiago de Cuba
                </Typography>
                <Button variant="contained" className={classes.reportButton}>
                  REPORTAR CON FOTO Y UBICACIÓN
                </Button>
              </Box>
            </CardContent>
          </Card>
        ) : (
          <Box textAlign="center" py={5}>
            <Typography variant="h6" style={{ color: '#999' }}>
              No se pudo cargar la información de la zona
            </Typography>
          </Box>
        )}

        {/* FOOTER */}
        <Box className={classes.footer}>
          <Typography variant="body2">
            © 2026 CommunityClean 2.0 — Proyecto de Ingeniería en Sistemas
          </Typography>
          <Typography variant="caption" style={{ color: '#999' }}>
            Santiago de Cuba, Cuba
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}