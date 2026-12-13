import React, { useState } from 'react';
import {
  Box, Button, Card, CardContent, TextField, Typography, Alert,
} from '@mui/material';
import { LockReset, Visibility, VisibilityOff } from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { makeStyles } from '@material-ui/core/styles';

const API = 'http://localhost:8000/api/v1';

const useStyles = makeStyles((theme) => ({
  root: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#1A2038',
    padding: theme.spacing(4),
  },
  card: {
    maxWidth: 450,
    width: '100%',
    padding: theme.spacing(4),
    borderRadius: 12,
    boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
  },
  title: {
    textAlign: 'center',
    marginBottom: theme.spacing(2),
    color: '#fff',
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: theme.spacing(3),
    color: '#aaa',
    fontSize: '0.875rem',
  },
  iconBox: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: theme.spacing(2),
  },
  icon: {
    fontSize: 64,
    color: '#2d6a4f',
  },
  button: {
    marginTop: theme.spacing(2),
    width: '100%',
  },
  link: {
    display: 'block',
    textAlign: 'center',
    marginTop: theme.spacing(2),
    color: '#2d6a4f',
    textDecoration: 'none',
    fontSize: '0.875rem',
  },
  linkHover: {
    '&:hover': {
      textDecoration: 'underline',
    },
  },
}));

export default function ResetPassword() {
  const classes = useStyles();
  const { token } = useParams();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!newPassword || !confirmPassword) {
      setMessage({ text: 'Por favor complete ambos campos', type: 'error' });
      return;
    }

    if (newPassword.length < 6) {
      setMessage({ text: 'La contraseña debe tener al menos 6 caracteres', type: 'error' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage({ text: 'Las contraseñas no coinciden', type: 'error' });
      return;
    }

    setLoading(true);
    setMessage({ text: '', type: '' });

    try {
      const res = await fetch(`${API}/users/reset-password/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Error al restablecer contraseña');
      }

      setMessage({
        text: data.message || 'Contraseña restablecida exitosamente',
        type: 'success',
      });

      // Redirect to login after 2 seconds on success
      if (res.ok) {
        setTimeout(() => {
          navigate('/session/signin');
        }, 2000);
      }
    } catch (err) {
      setMessage({ text: err.message || 'Error al restablecer contraseña', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box className={classes.root}>
      <Card className={classes.card}>
        <Box className={classes.iconBox}>
          <LockReset className={classes.icon} />
        </Box>
        <Typography variant="h5" className={classes.title}>
          Restablecer contraseña
        </Typography>
        <Typography variant="body2" className={classes.subtitle}>
          Ingrese su nueva contraseña
        </Typography>

        {message.text && (
          <Alert
            severity={message.type}
            variant="filled"
            onClose={() => setMessage({ text: '', type: '' })}
            style={{ marginBottom: 16 }}
          >
            {message.text}
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="Nueva contraseña"
            name="password"
            type={showNewPassword ? 'text' : 'password'}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            margin="normal"
            InputProps={{
              startAdornment: <LockReset style={{ color: '#666' }} />,
              endAdornment: (
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  {showNewPassword ? <VisibilityOff /> : <Visibility />}
                </button>
              ),
            }}
          />
          <TextField
            fullWidth
            label="Confirmar contraseña"
            name="confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            margin="normal"
            InputProps={{
              startAdornment: <LockReset style={{ color: '#666' }} />,
              endAdornment: (
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                </button>
              ),
            }}
          />
          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            disabled={loading}
            className={classes.button}
          >
            {loading ? 'Restableciendo...' : 'Restablecer contraseña'}
          </Button>
        </form>

        <Box className={classes.link}>
          <a href="#" className={classes.linkHover} onClick={(e) => { e.preventDefault(); navigate('/session/signin'); }}>
            ← Volver al inicio de sesión
          </a>
        </Box>
      </Card>
    </Box>
  );
}