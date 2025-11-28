import pool from '../../../lib/db';

export default async function handler(req, res) {
    if (req.method === 'GET') {
        try {
            const [rows] = await pool.execute('SELECT * FROM sensor_readings ORDER BY reading_time DESC LIMIT 20');
            res.status(200).json(rows);
        } catch (error) {
            res.status(500).json({ message: 'Error fetching data', error: error.message });
        }
    } else if (req.method === 'POST') {
        const { value } = req.body;
        if (value === undefined) {
            return res.status(400).json({ message: 'Value is required' });
        }
        try {
            await pool.execute('INSERT INTO sensor_readings (sensor_value) VALUES (?)', [value]);
            res.status(201).json({ message: 'Data saved' });
        } catch (error) {
            res.status(500).json({ message: 'Error saving data', error: error.message });
        }
    } else {
        res.status(405).json({ message: 'Method not allowed' });
    }
}
