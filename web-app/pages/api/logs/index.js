import pool from '../../../lib/db';

export default async function handler(req, res) {
    if (req.method === 'GET') {
        try {
            const [rows] = await pool.execute('SELECT * FROM device_logs ORDER BY timestamp DESC LIMIT 50');
            res.status(200).json(rows);
        } catch (error) {
            res.status(500).json({ message: 'Error fetching logs', error: error.message });
        }
    } else if (req.method === 'POST') {
        // Allow internal or external systems to post logs
        const { action, source } = req.body;
        if (!action) return res.status(400).json({ message: 'Action required' });

        try {
            await pool.execute('INSERT INTO device_logs (action, source) VALUES (?, ?)', [action, source || 'External']);
            res.status(201).json({ message: 'Log created' });
        } catch (error) {
            res.status(500).json({ message: 'Error creating log', error: error.message });
        }
    } else {
        res.status(405).json({ message: 'Method not allowed' });
    }
}
