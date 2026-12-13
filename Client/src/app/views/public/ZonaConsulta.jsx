import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, Typography, Card, CardContent, Chip, Box,
  CircularProgress, Button, Paper,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';

// Leaflet imports
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix para iconos de Leaflet (evita error de imagen missing)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

const API = 'http://localhost:8000/api/v1';

// Coordenadas de Santiago de Cuba
const SANTIAGO_CENTER = [20.0247, -75.8219];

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
  mapCard: {
    borderRadius: 16,
    overflow: 'hidden',
    boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
    border: '1px solid #e8f5e9',
    marginBottom: theme.spacing(3),
  },
  mapContainer: {
    height: 400,
    width: '100%',
    [theme.breakpoints.down('sm')]: {
      height: 300,
    },
  },
  footer: {
    marginTop: theme.spacing(6),
    padding: theme.spacing(4),
    textAlign: 'center',
    color: '#666',
    borderTop: '1px solid #eee',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    marginRight: theme.spacing(2),
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: '50%',
    marginRight: theme.spacing(1),
  },
  legendContainer: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    background: 'rgba(255,255,255,0.95)',
    borderRadius: 8,
    padding: theme.spacing(1.5, 2),
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.spacing(1),
    zIndex: 1000,
    [theme.breakpoints.down('sm')]: {
      bottom: 8,
      left: 8,
      right: 8,
    },
  },
}));

/**
 * Crea un icono personalizado con L.divIcon (círculo de color)
 * Soluciona el problema de iconos por defecto de Leaflet
 */
const createColoredIcon = (color) => {
  return L.divIcon({
    className: 'custom-zone-marker',
    html: `
      <div style="
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: ${color};
        border: 3px solid white;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <span style="font-size: 10px; color: white; font-weight: bold;">📍</span>
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });
};

/**
 * Determina el color del marcador según el containerState más reciente
 */
const getMarkerColor = (schedules) => {
  if (!schedules || schedules.length === 0) return '#9e9e9e'; // gris por defecto
  
  // Tomar el schedule más reciente (último en el array)
  const latest = schedules[schedules.length - 1];
  const state = latest.containerState || 'NORMAL';
  
  const colors = {
    NORMAL: '#2d6a4f',      // verde
    LLENO: '#f9a825',       // amarillo
    DESBORDADO: '#c62828',  // rojo
    SIN_SERVICIO: '#9e9e9e', // gris
  };
  
  return colors[state] || '#9e9e9e';
};

/**
 * Formatea los horarios para el popup
 */
const formatSchedules = (schedules) => {
  if (!schedules || schedules.length === 0) return 'Sin horarios';
  
  const dayNames = {
    'Lunes': 'Lun', 'Martes': 'Mar', 'Miércoles': 'Mié',
    'Jueves': 'Jue', 'Viernes': 'Vie', 'Sábado': 'Sáb', 'Domingo': 'Dom',
  };
  
  return schedules.map(s => {
    const day = dayNames[s.dayOfWeek] || s.dayOfWeek || 'Día';
    const time = s.time || '06:00';
    const state = s.containerState || 'NORMAL';
    const stateLabels = {
      NORMAL: '✅ Normal',
      LLENO: '⚠️ Lleno',
      DESBORDADO: '🔴 Desbordado',
      SIN_SERVICIO: '⛔ Sin servicio',
    };
    return `${day} ${time} - ${stateLabels[state] || state}`;
  }).join('<br/>');
};

export default function ZonaConsulta() {
  const classes = useStyles();
  const navigate = useNavigate();
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchZones = () => {
    fetch(`${API}/zones`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        console.log("ZONES DATA:", data);
        const zonesArray = Array.isArray(data) ? data : [data];
        setZones(zonesArray);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error cargando zonas:", err);
        setError(err.message);
        setLoading(false);
      });
  };

  // Carga inicial
  useEffect(() => {
    fetchZones();

    // Auto-actualización cada 30 segundos (tiempo real)
    const interval = setInterval(fetchZones, 30000);

    return () => clearInterval(interval);
  }, []);

  // Memoizar marcadores para evitar recrearlos en cada render
  const markers = useMemo(() => {
    return zones.map((zona) => ({
      id: zona.id,
      position: [zona.latitude || SANTIAGO_CENTER[0], zona.longitude || SANTIAGO_CENTER[1]],
      name: zona.name || 'Zona sin nombre',
      description: zona.description || 'Sin descripción',
      institution: zona.institution?.name || 'Servicios Comunales',
      schedules: zona.schedules || [],
      color: getMarkerColor(zona.schedules),
    })).filter(z => z.position[0] && z.position[1]); // Solo zonas con coordenadas válidas
  }, [zones]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={10}>
        <CircularProgress style={{ color: '#2d6a4f' }} size={60} />
      </Box>
    );
  }

  if (error) {
    return (
      <Container maxWidth="md" style={{ marginTop: 40 }}>
        <Paper elevation={3} style={{ padding: 24, textAlign: 'center', background: '#fff3e0' }}>
          <Typography variant="h6" color="error" gutterBottom>
            ⚠️ Error al cargar zonas
          </Typography>
          <Typography variant="body1" color="textSecondary">
            {error}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Verifica que el servidor esté corriendo en puerto 8000
          </Typography>
        </Paper>
      </Container>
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
          Consulta ciudadana — Zonas de recogida en Santiago de Cuba
        </Typography>
      </Box>

      <Container maxWidth="lg">
        {/* MAPA - NUEVA SECCIÓN */}
        <Card className={classes.mapCard}>
          <CardContent style={{ padding: 0 }}>
            <Box style={{ position: 'relative' }}>
              <MapContainer
                center={SANTIAGO_CENTER}
                zoom={13}
                scrollWheelZoom={true}
                className={classes.mapContainer}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                
                {markers.length > 0 ? (
                  markers.map((marker) => (
                    <Marker
                      key={marker.id}
                      position={marker.position}
                      icon={createColoredIcon(marker.color)}
                    >
                      <Popup
                        maxWidth={300}
                        autoClose={true}
                        closeOnClick={true}
                      >
                        <div style={{ padding: 8 }}>
                          <Typography variant="h6" style={{ color: '#1b5e20', fontWeight: 700, margin: 0 }}>
                            📍 {marker.name}
                          </Typography>
                          <Typography variant="body2" style={{ color: '#555', marginTop: 4 }}>
                            {marker.description}
                          </Typography>
                          <Typography variant="caption" style={{ color: '#777', marginTop: 4 }}>
                            Institución: {marker.institution}
                          </Typography>
                          <Box style={{ marginTop: 8, borderTop: '1px solid #eee', paddingTop: 8 }}>
                            <Typography variant="subtitle2" style={{ fontWeight: 600, color: '#1b5e20' }}>
                              📅 Horarios:
                            </Typography>
                            <Typography variant="body2" style={{ marginTop: 4 }}>
                              {formatSchedules(marker.schedules)}
                            </Typography>
                          </Box>
                        </div>
                      </Popup>
                    </Marker>
                  ))
                ) : (
                  // Marcador por defecto en el centro de Santiago si no hay zonas con coordenadas
                  <Marker position={SANTIAGO_CENTER} icon={createColoredIcon('#2d6a4f')}>
                    <Popup>
                      <Typography variant="body2">Centro de Santiago de Cuba</Typography>
                    </Popup>
                  </Marker>
                )}
              </MapContainer>
              
              {/* Leyenda de colores */}
              <Box className={classes.legendContainer}>
                <Box className={classes.legendItem}>
                  <Box className={classes.legendDot} style={{ background: '#2d6a4f' }} />
                  <Typography variant="caption" style={{ fontWeight: 500 }}>Normal</Typography>
                </Box>
                <Box className={classes.legendItem}>
                  <Box className={classes.legendDot} style={{ background: '#f9a825' }} />
                  <Typography variant="caption" style={{ fontWeight: 500 }}>Lleno</Typography>
                </Box>
                <Box className={classes.legendItem}>
                  <Box className={classes.legendDot} style={{ background: '#c62828' }} />
                  <Typography variant="caption" style={{ fontWeight: 500 }}>Desbordado</Typography>
                </Box>
                <Box className={classes.legendItem}>
                  <Box className={classes.legendDot} style={{ background: '#9e9e9e' }} />
                  <Typography variant="caption" style={{ fontWeight: 500 }}>Sin servicio</Typography>
                </Box>
              </Box>
            </Box>
          </CardContent>
        </Card>

        {/* CARDS DE ZONAS (existentes, mejorados) */}
        {zones.length > 0 ? (
          zones.map((zona, idx) => (
            <Card key={idx} className={classes.zoneCard}>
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
                
                {(zona.schedules || []).length > 0 ? (
                  (zona.schedules || []).map((h, i) => {
                    const state = h.containerState || 'NORMAL';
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
                      <Box key={i} className={classes.scheduleRow}>
                        <Typography variant="body1" style={{ fontWeight: 600 }}>
                          {h.dayOfWeek || h.day || 'Día no especificado'}
                        </Typography>
                        <Typography variant="body1">🕐 {h.time || '06:00'}</Typography>
                        <Chip
                          label={stateLabels[state] || state}
                          size="small"
                          style={{
                            background: stateColors[state] || '#9e9e9e',
                            color: 'white',
                            fontWeight: 700,
                          }}
                        />
                      </Box>
                    );
                  })
                ) : (
                  <Typography variant="body2" style={{ color: '#999' }}>
                    No hay horarios disponibles
                  </Typography>
                )}

                {/* REPORTAR */}
                <Box className={classes.reportSection}>
                  <Typography variant="h5" style={{ color: '#0d47a1', fontWeight: 700, marginBottom: 8 }}>
                    📸 Reportar acumulación en {zona.name}
                  </Typography>
                  <Typography variant="body1" style={{ color: '#555', marginBottom: 24 }}>
                    Contenedor desbordado o problema en zona de servicio
                  </Typography>
                  <Button 
                    variant="contained" 
                    className={classes.reportButton}
                    onClick={() => navigate('/reciclar')}
                  >
                    REPORTAR CON FOTO Y UBICACIÓN
                  </Button>
                </Box>
              </CardContent>
            </Card>
          ))
        ) : (
          <Box textAlign="center" py={5}>
            <Typography variant="h6" style={{ color: '#999' }}>
              No hay zonas registradas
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