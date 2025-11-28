import pool from '../../../lib/db';

export default async function handler(req, res) {
    if (req.method === 'GET') {
        try {
            const [rows] = await pool.execute('SELECT * FROM led_states');
            res.status(200).json(rows);
        } catch (error) {
            res.status(500).json({ message: 'Error fetching LED states', error: error.message });
        }
    } else if (req.method === 'POST') {
        const { led_number, is_on, source } = req.body;
        if (led_number === undefined || is_on === undefined) {
            return res.status(400).json({ message: 'led_number and is_on are required' });
        }
        try {
            // Update State
            await pool.execute(
                'INSERT INTO led_states (led_number, is_on) VALUES (?, ?) ON DUPLICATE KEY UPDATE is_on = ?',
                [led_number, is_on, is_on]
            );

            // Log Action
            const actionText = is_on ? `ENCENDIO LED ${led_number}` : `APAGO LED ${led_number}`;
            const actionSource = source || 'Web App';
            await pool.execute('INSERT INTO device_logs (action, source) VALUES (?, ?)', [actionText, actionSource]);

            res.status(200).json({ message: 'LED state updated' });
        } catch (error) {
            res.status(500).json({ message: 'Error updating LED state', error: error.message });
        }
    } else {
        res.status(405).json({ message: 'Method not allowed' });
    }
}
