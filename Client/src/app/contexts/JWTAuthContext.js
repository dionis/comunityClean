import React, { createContext, useEffect, useReducer } from 'react'
import { MatxLoading } from 'app/components'

const API = 'http://localhost:8000/api/v1'

const initialState = {
    isAuthenticated: false,
    isInitialised: false,
    user: null,
}

const reducer = (state, action) => {
    switch (action.type) {
        case 'INIT':
            return { ...state, ...action.payload, isInitialised: true }
        case 'LOGIN':
            return { ...state, isAuthenticated: true, user: action.payload.user }
        case 'LOGOUT':
            return { ...state, isAuthenticated: false, user: null }
        case 'REGISTER':
            return { ...state, isAuthenticated: true, user: action.payload.user }
        default:
            return state
    }
}

const AuthContext = createContext({
    ...initialState,
    method: 'JWT',
    login: () => Promise.resolve(),
    logout: () => {},
    register: () => Promise.resolve(),
})

export const AuthProvider = ({ children }) => {
    const [state, dispatch] = useReducer(reducer, initialState)

    const login = async (email, password) => {
        const res = await fetch(`${API}/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        })
        const data = await res.json()

        if (!res.ok || data.error) {
            throw new Error(data.error || 'Credenciales incorrectas')
        }

        localStorage.setItem('accessToken', data.token)
        localStorage.setItem('user', JSON.stringify(data.user))

        dispatch({ type: 'LOGIN', payload: { user: data.user } })
        return data
    }

    const register = async (formData) => {
        const res = await fetch(`${API}/users/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData),
        })
        const data = await res.json()

        if (!res.ok || data.error || data.errors) {
            const msg = data.error || (data.errors && data.errors[0]?.msg) || 'Error al registrar'
            throw new Error(msg)
        }

        const user = {
            id: data.id,
            name: data.name,
            last_name: data.last_name,
            email: data.email,
            username: data.username,
            role: data.role,
        }

        localStorage.setItem('accessToken', 'demo-token-' + data.id)
        localStorage.setItem('user', JSON.stringify(user))

        dispatch({ type: 'REGISTER', payload: { user } })
        return data
    }

    const logout = () => {
        localStorage.removeItem('accessToken')
        localStorage.removeItem('user')
        dispatch({ type: 'LOGOUT' })
    }

    useEffect(() => {
        const token = localStorage.getItem('accessToken')
        const user = localStorage.getItem('user')

        if (token && user) {
            dispatch({
                type: 'INIT',
                payload: { isAuthenticated: true, user: JSON.parse(user) },
            })
        } else {
            dispatch({
                type: 'INIT',
                payload: { isAuthenticated: false, user: null },
            })
        }
    }, [])

    if (!state.isInitialised) {
        return <MatxLoading />
    }

    return (
        <AuthContext.Provider
            value={{ ...state, method: 'JWT', login, logout, register }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export default AuthContext