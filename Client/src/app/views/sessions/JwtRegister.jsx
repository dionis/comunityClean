import { useTheme } from "@emotion/react";
import { LoadingButton } from "@mui/lab";
import { Card, Checkbox, Grid, TextField, MenuItem, Alert, Snackbar } from "@mui/material";
import { Box, styled } from "@mui/system";
import { Paragraph } from "app/components/Typography";
import useAuth from "app/hooks/useAuth";
import { Formik } from "formik";
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import * as Yup from "yup";

const FlexBox = styled(Box)(() => ({ display: "flex", alignItems: "center" }));
const JustifyBox = styled(FlexBox)(() => ({ justifyContent: "center" }));
const ContentBox = styled(JustifyBox)(() => ({
    height: "100%",
    padding: "32px",
    background: "rgba(0, 0, 0, 0.01)",
}));
const JWTRegister = styled(JustifyBox)(() => ({
    background: "#1A2038",
    minHeight: "100vh !important",
    "& .card": {
        maxWidth: 850,
        minHeight: 450,
        margin: "1rem",
        display: "flex",
        borderRadius: 12,
        alignItems: "center",
    },
}));

const initialValues = {
    name: "",
    last_name: "",
    email: "",
    username: "",
    ci: "",
    phoneNumber: "",
    rolNum: 1,
    password: "",
    remember: true,
};

const validationSchema = Yup.object().shape({
    name: Yup.string().required("Nombre requerido"),
    last_name: Yup.string().required("Apellidos requeridos"),
    email: Yup.string().email("Email inválido").required("Email requerido"),
    username: Yup.string().required("Usuario requerido"),
    password: Yup.string().min(6, "Mínimo 6 caracteres").required("Contraseña requerida"),
});

const JwtRegister = () => {
    const theme = useTheme();
    const { register } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [snack, setSnack] = useState({ open: false, msg: "", type: "success" });

    const handleFormSubmit = async (values) => {
        setLoading(true);
        try {
            await register({
                name: values.name,
                last_name: values.last_name,
                email: values.email,
                username: values.username,
                ci: values.ci,
                phoneNumber: parseInt(values.phoneNumber) || 0,
                rolNum: parseInt(values.rolNum),
                password: values.password,
            });
            setSnack({ open: true, msg: "✅ Cuenta creada exitosamente", type: "success" });
            setTimeout(() => navigate("/"), 1200);
        } catch (e) {
            setSnack({ open: true, msg: "❌ " + (e.message || "Error al registrar"), type: "error" });
            setLoading(false);
        }
    };

    return (
        <JWTRegister>
            <Card className="card">
                <Grid container>
                    <Grid item sm={5} xs={12}>
                        <ContentBox>
                            <img width="100%" alt="Register" src="/assets/images/illustrations/posting_photo.svg" />
                        </ContentBox>
                    </Grid>
                    <Grid item sm={7} xs={12}>
                        <Box p={4} height="100%">
                            <Formik
                                onSubmit={handleFormSubmit}
                                initialValues={initialValues}
                                validationSchema={validationSchema}
                            >
                                {({ values, errors, touched, handleChange, handleBlur, handleSubmit }) => (
                                    <form onSubmit={handleSubmit}>
                                        <Grid container spacing={2}>
                                            <Grid item xs={12} sm={6}>
                                                <TextField fullWidth size="small" name="name" label="Nombre"
                                                    variant="outlined" value={values.name} onChange={handleChange}
                                                    onBlur={handleBlur} error={Boolean(errors.name && touched.name)}
                                                    helperText={touched.name && errors.name} />
                                            </Grid>
                                            <Grid item xs={12} sm={6}>
                                                <TextField fullWidth size="small" name="last_name" label="Apellidos"
                                                    variant="outlined" value={values.last_name} onChange={handleChange}
                                                    onBlur={handleBlur} error={Boolean(errors.last_name && touched.last_name)}
                                                    helperText={touched.last_name && errors.last_name} />
                                            </Grid>
                                            <Grid item xs={12}>
                                                <TextField fullWidth size="small" type="email" name="email" label="Email"
                                                    variant="outlined" value={values.email} onChange={handleChange}
                                                    onBlur={handleBlur} error={Boolean(errors.email && touched.email)}
                                                    helperText={touched.email && errors.email} />
                                            </Grid>
                                            <Grid item xs={12} sm={6}>
                                                <TextField fullWidth size="small" name="username" label="Usuario"
                                                    variant="outlined" value={values.username} onChange={handleChange}
                                                    onBlur={handleBlur} error={Boolean(errors.username && touched.username)}
                                                    helperText={touched.username && errors.username} />
                                            </Grid>
                                            <Grid item xs={12} sm={6}>
                                                <TextField fullWidth size="small" name="ci" label="Carnet de Identidad"
                                                    variant="outlined" value={values.ci} onChange={handleChange} />
                                            </Grid>
                                            <Grid item xs={12} sm={6}>
                                                <TextField fullWidth size="small" name="phoneNumber" label="Teléfono"
                                                    variant="outlined" value={values.phoneNumber} onChange={handleChange} />
                                            </Grid>
                                            <Grid item xs={12} sm={6}>
                                                <TextField fullWidth size="small" select name="rolNum" label="Rol"
                                                    variant="outlined" value={values.rolNum} onChange={handleChange}>
                                                    <MenuItem value={1}>Ciudadano</MenuItem>
                                                    <MenuItem value={2}>Institución</MenuItem>
                                                    <MenuItem value={3}>Administrador</MenuItem>
                                                </TextField>
                                            </Grid>
                                            <Grid item xs={12}>
                                                <TextField fullWidth size="small" name="password" type="password" label="Password"
                                                    variant="outlined" value={values.password} onChange={handleChange}
                                                    onBlur={handleBlur} error={Boolean(errors.password && touched.password)}
                                                    helperText={touched.password && errors.password} />
                                            </Grid>
                                        </Grid>

                                        <FlexBox gap={1} alignItems="center" sx={{ mt: 2 }}>
                                            <Checkbox size="small" name="remember" onChange={handleChange}
                                                checked={values.remember} sx={{ padding: 0 }} />
                                            <Paragraph fontSize={13}>Acepto los términos de servicio</Paragraph>
                                        </FlexBox>

                                        <LoadingButton type="submit" color="primary" loading={loading}
                                            variant="contained" sx={{ mb: 2, mt: 3 }}>
                                            Registrarme
                                        </LoadingButton>

                                        <Paragraph>
                                            ¿Ya tienes cuenta?
                                            <NavLink to="/session/signin" style={{ color: theme.palette.primary.main, marginLeft: 5 }}>
                                                Login
                                            </NavLink>
                                        </Paragraph>
                                    </form>
                                )}
                            </Formik>
                        </Box>
                    </Grid>
                </Grid>
            </Card>
            <Snackbar open={snack.open} autoHideDuration={2500} onClose={() => setSnack({ ...snack, open: false })}>
                <Alert severity={snack.type} variant="filled">{snack.msg}</Alert>
            </Snackbar>
        </JWTRegister>
    );
};
export default JwtRegister;