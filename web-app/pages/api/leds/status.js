import pool from '../../../lib/db';

export default async function handler(req, res) {
    try {
        const [rows] = await pool.execute('SELECT led_number, is_on FROM led_states ORDER BY led_number ASC');

        // Create a map of states, defaulting to 0 if missing
        const states = { 1: 0, 2: 0, 3: 0 };
        rows.forEach(row => {
            states[row.led_number] = row.is_on ? 1 : 0;
        });

        // Return as CSV string: "1,0,1"
        const statusString = `${states[1]},${states[2]},${states[3]}`;
        res.status(200).send(statusString);
    } catch (error) {
        res.status(500).send('Error');
    }
}
