import { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [isRegistering, setIsRegistering] = useState(false);
    const router = useRouter();

    const handleSubmit = async (e) => {
        e.preventDefault();
        const endpoint = isRegistering ? '/api/auth/register' : '/api/auth/login';

        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        });

        const data = await res.json();
        if (res.ok) {
            if (isRegistering) {
                setIsRegistering(false);
                alert('Account created! Please login.');
            } else {
                localStorage.setItem('user', JSON.stringify(data.user));
                router.push('/dashboard');
            }
        } else {
            alert(data.message);
        }
    };

    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
            <Head>
                <title>Login - IoT Dashboard</title>
            </Head>
            <div className="card" style={{ width: '400px' }}>
                <h1 style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    {isRegistering ? 'Create Account' : 'Welcome Back'}
                </h1>
                <form onSubmit={handleSubmit}>
                    <input
                        className="input"
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />
                    <input
                        className="input"
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    <button className="btn" style={{ width: '100%' }} type="submit">
                        {isRegistering ? 'Sign Up' : 'Login'}
                    </button>
                </form>
                <p style={{ textAlign: 'center', marginTop: '1rem', color: '#94a3b8', cursor: 'pointer' }} onClick={() => setIsRegistering(!isRegistering)}>
                    {isRegistering ? 'Already have an account? Login' : "Don't have an account? Sign Up"}
                </p>
            </div>
        </div>
    );
}
