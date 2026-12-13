import React, { useState } from 'react';
import {
  Box, Button, Card, CardContent, TextField, Typography, Alert,
} from '@mui/material';
import { LockReset, Email, Send, ArrowBack, CheckCircle } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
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
  stepIndicator: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: theme.spacing(3),
  },
  step: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    fontSize: '0.75rem',
    color: '#666',
  },
  stepActive: {
    color: '#2d6a4f',
    fontWeight: 'bold',
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: '50%',
    background: '#e0e0e0',
    color: '#666',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing(0.5),
    fontSize: '0.75rem',
  },
  stepNumberActive: {
    background: '#2d6a4f',
    color: '#fff',
  },
}));

export default function ForgotPassword() {
  const classes = useStyles();
  const navigate = useNavigate();
  
  const [step, setStep] = useState(1); // 1: email, 2: code + new password
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' }); // type: 'success' | 'error'
  const [resetToken, setResetToken] = useState(''); // Para demo, guardar el token recibido

  const showMessage = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  const handleStep1Submit = async (e) => {
    e.preventDefault();
    if (!email) {
      showMessage('Por favor ingrese su correo electrónico', 'error');
      return;
    }

    setLoading(true);
    setMessage({ text: '', type: '' });

    try {
      const res = await fetch(`${API}/users/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Error al solicitar restablecimiento');
      }

      // Para demo: guardar el token si viene en la respuesta
      if (data.resetToken) {
        setResetToken(data.resetToken);
        showMessage(
          `Código enviado a su correo (Demo: ${data.resetToken})`,
          'success'
        );
      } else {
        showMessage(
          'Si el correo existe, se ha enviado un código de restablecimiento',
          'success'
        );
      }

      setStep(2);
    } catch (err) {
      showMessage(err.message || 'Error al procesar la solicitud', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleStep2Submit = async (e) => {
    e.preventDefault();

    if (!resetCode) {
      showMessage('Por favor ingrese el código de verificación', 'error');
      return;
    }

    if (!newPassword || !confirmPassword) {
      showMessage('Por favor complete ambos campos de contraseña', 'error');
      return;
    }

    if (newPassword.length < 6) {
      showMessage('La contraseña debe tener al menos 6 caracteres', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      showMessage('Las contraseñas no coinciden', 'error');
      return;
    }

    // Para demo: verificar que el código coincida con el token generado
    if (resetToken && resetCode !== resetToken) {
      showMessage('Código de verificación incorrecto', 'error');
      return;
    }

    setLoading(true);
    setMessage({ text: '', type: '' });

    try {
      // Usar el token almacenado o el código ingresado
      const tokenToUse = resetToken || resetCode;
      const res = await fetch(`${API}/users/reset-password/${tokenToUse}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Error al restablecer contraseña');
      }

      showMessage('Contraseña restablecida exitosamente', 'success');

      setTimeout(() => {
        navigate('/session/signin');
      }, 2000);
    } catch (err) {
      showMessage(err.message || 'Error al restablecer contraseña', 'error');
    } finally {
      setLoading(false);
    }
  };

  const goBack = () => {
    if (step === 2) {
      setStep(1);
      setMessage({ text: '', type: '' });
    } else {
      navigate('/session/signin');
    }
  };

  return (
    <Box className={classes.root}>
      <Card className={classes.card}>
        <Box className={classes.iconBox}>
          {step === 1 ? (
            <LockReset className={classes.icon} />
          ) : (
            <CheckCircle className={classes.icon} />
          )}
        </Box>
        <Typography variant="h5" className={classes.title}>
          {step === 1 ? '¿Olvidó su contraseña?' : 'Restablecer contraseña'}
        </Typography>
        <Typography variant="body2" className={classes.subtitle}>
          {step === 1
            ? 'Ingrese su correo electrónico para recibir un código de restablecimiento'
            : 'Ingrese el código de verificación y su nueva contraseña'}
        </Typography>

        {/* Step indicator */}
        <Box className={classes.stepIndicator}>
          <Box className={classes.step}>
            <Box className={classes.stepNumber + (step === 1 ? ' ' + classes.stepNumberActive : '')}>
              1
            </Box>
            <Typography variant="caption" className={step === 1 ? classes.stepActive : ''}>
              Correo
            </Typography>
          </Box>
          <Box className={classes.step}>
            <Box className={classes.stepNumber + (step === 2 ? ' ' + classes.stepNumberActive : '')}>
              2
            </Box>
            <Typography variant="caption" className={step === 2 ? classes.stepActive : ''}>
              Nueva contraseña
            </Typography>
          </Box>
        </Box>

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

        <form onSubmit={step === 1 ? handleStep1Submit : handleStep2Submit}>
          {step === 1 && (
            <TextField
              fullWidth
              label="Correo electrónico"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              margin="normal"
              InputProps={{
                startAdornment: <Email style={{ color: '#666' }} />,
              }}
            />
          )}
          {step === 2 && (
            <>
              <TextField
                fullWidth
                label="Código de verificación (6 dígitos)"
                name="resetCode"
                type="text"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                required
                margin="normal"
                inputProps={{ maxLength: 6 }}
                helperText={
                  resetToken
                    ? `Código de demostración: ${resetToken}`
                    : 'Código enviado a su correo'
                }
              />
              <TextField
                fullWidth
                label="Nueva contraseña"
                name="password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                margin="normal"
              />
              <TextField
                fullWidth
                label="Confirmar contraseña"
                name="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                margin="normal"
              />
            </>
          )}
          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            disabled={loading}
            className={classes.button}
            startIcon={<Send />}
          >
            {loading
              ? 'Procesando...'
              : step === 1
              ? 'Enviar código de restablecimiento'
              : 'Restablecer contraseña'}
          </Button>
        </form>

        <Box className={classes.link}>
          <a href="#" className={classes.linkHover} onClick={(e) => { e.preventDefault(); goBack(); }}>
            {step === 2 ? '← Volver al correo' : '← Volver al inicio de sesión'}
          </a>
        </Box>
      </Card>
    </Box>
  );
}