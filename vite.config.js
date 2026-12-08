import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' lets the built page work from any sub-folder, e.g. fgiit.com/workshops/nutritionworkshop/
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5174, open: true },
});
