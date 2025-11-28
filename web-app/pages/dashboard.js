import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function Dashboard() {
    const [leds, setLeds] = useState([]);
    const [sensorData, setSensorData] = useState([]);
    const [logs, setLogs] = useState([]);
    const [user, setUser] = useState(null);
    const router = useRouter();

    // ThingSpeak Channel ID - User needs to replace this
    const THINGSPEAK_CHANNEL_ID = 'YOUR_CHANNEL_ID';

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (!userStr) {
            router.push('/login');
            return;
        }
        setUser(JSON.parse(userStr));

        fetchData();

        const interval = setInterval(() => {
            fetchData();
        }, 5000);

        return () => clearInterval(interval);
    }, []);

    const fetchData = () => {
        fetchLeds();
        fetchSensorData();
        fetchLogs();
    };

    const fetchLeds = async () => {
        const res = await fetch('/api/leds');
        const data = await res.json();
        setLeds(data);
    };

    const fetchSensorData = async () => {
        const res = await fetch('/api/sensors');
        const data = await res.json();
        setSensorData(data);
    };

    const fetchLogs = async () => {
        const res = await fetch('/api/logs');
        const data = await res.json();
        setLogs(data);
    };

    const toggleLed = async (ledNumber, currentState) => {
        const newState = !currentState;
        await fetch('/api/leds', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ led_number: ledNumber, is_on: newState, source: 'Web App' }),
        });
        fetchLeds();
        fetchLogs();
    };

    const logout = () => {
        localStorage.removeItem('user');
        router.push('/login');
    };

    return (
        <div className="container">
            <Head>
                <title>Dashboard - IoT Controller</title>
            </Head>

            <header className="header">
                <h1>IoT Dashboard</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span>Welcome, {user?.username}</span>
                    <button className="btn" style={{ backgroundColor: '#ef4444' }} onClick={logout}>Logout</button>
                </div>
            </header>

            <div className="grid">
                {/* LED Controls */}
                <div className="card">
                    <h2>LED Control</h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {[1, 2, 3].map((num) => {
                            const led = leds.find(l => l.led_number === num) || { is_on: false };
                            return (
                                <div key={num} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.5rem' }}>
                                    <span>LED {num}</span>
                                    <label className="switch">
                                        <input
                                            type="checkbox"
                                            checked={!!led.is_on}
                                            onChange={() => toggleLed(num, led.is_on)}
                                        />
                                        <span className="slider"></span>
                                    </label>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Sensor Data */}
                <div className="card">
                    <h2>Live Sensor Data</h2>
                    <div style={{ fontSize: '4rem', fontWeight: 'bold', textAlign: 'center', color: 'var(--success)', margin: '2rem 0' }}>
                        {sensorData[0]?.sensor_value || '--'}
                        <span style={{ fontSize: '1rem', color: '#94a3b8' }}> moisture</span>
                    </div>
                </div>
            </div>

            {/* History Section */}
            <div style={{ marginTop: '2rem' }}>
                <h2>History Logs</h2>
                <div className="card" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border)' }}>
                                <th style={{ padding: '0.5rem' }}>Time</th>
                                <th style={{ padding: '0.5rem' }}>Action</th>
                                <th style={{ padding: '0.5rem' }}>Source</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.map((log) => (
                                <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <td style={{ padding: '0.5rem', color: '#94a3b8' }}>{new Date(log.timestamp).toLocaleString()}</td>
                                    <td style={{ padding: '0.5rem' }}>{log.action}</td>
                                    <td style={{ padding: '0.5rem' }}>{log.source}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ThingSpeak Charts */}
            <div style={{ marginTop: '2rem' }}>
                <h2>ThingSpeak Analytics</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '2rem' }}>
                    {/* Chart 1 */}
                    <div className="card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '0', overflow: 'hidden' }}>
                        <iframe
                            width="100%"
                            height="260"
                            style={{ border: 'none' }}
                            src="https://thingspeak.com/channels/3179409/charts/1?bgcolor=%231e293b&color=%23d62020&dynamic=true&results=60&type=line&update=15&title=Moisture">
                        </iframe>
                    </div>
                    {/* Chart 2 */}
                    <div className="card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '0', overflow: 'hidden' }}>
                        <iframe
                            width="100%"
                            height="260"
                            style={{ border: 'none' }}
                            src="https://thingspeak.com/channels/3179409/charts/2?bgcolor=%231e293b&color=%233b82f6&dynamic=true&results=60&type=column&update=15&title=LED 1 State">
                        </iframe>
                    </div>
                    {/* Chart 3 */}
                    <div className="card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '0', overflow: 'hidden' }}>
                        <iframe
                            width="100%"
                            height="260"
                            style={{ border: 'none' }}
                            src="https://thingspeak.com/channels/3179409/charts/3?bgcolor=%231e293b&color=%2310b981&dynamic=true&results=60&type=column&update=15&title=LED 2 State">
                        </iframe>
                    </div>
                    {/* Chart 4 */}
                    <div className="card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '0', overflow: 'hidden' }}>
                        <iframe
                            width="100%"
                            height="260"
                            style={{ border: 'none' }}
                            src="https://thingspeak.com/channels/3179409/charts/4?bgcolor=%231e293b&color=%23f59e0b&dynamic=true&results=60&type=column&update=15&title=LED 3 State">
                        </iframe>
                    </div>
                </div>
            </div>
        </div>
    );
}
