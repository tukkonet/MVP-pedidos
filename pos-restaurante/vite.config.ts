import { networkInterfaces } from 'node:os'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** IP de este computador en la red Wi-Fi (sin contar Docker, VPN, etc.) */
function lanIp() {
  const ips = Object.entries(networkInterfaces())
    .filter(([name]) => !/^(docker|br-|veth|virbr|vmnet|vbox|tailscale|tun|wg|zt)/i.test(name))
    .flatMap(([, list]) => list ?? [])
    .filter((i) => i.family === 'IPv4' && !i.internal)
    .map((i) => i.address)
  return ips.find((ip) => ip.startsWith('192.168.')) ?? ips[0] ?? ''
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  define: {
    // Solo en desarrollo: el QR de pago no puede apuntar a "localhost"
    __LAN_IP__: JSON.stringify(command === 'serve' ? lanIp() : ''),
  },
  server: {
    host: true, // accesible desde el celular en la misma red Wi-Fi
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
}))
