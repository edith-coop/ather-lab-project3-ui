import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'https://ather-lab-project3-production.up.railway.app/',
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
