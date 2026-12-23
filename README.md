# Administración de PotroNET

Panel para cuentas con rol de Administración. React 19, Vite 7, TypeScript y Tailwind CSS v4.

```bash
npm install
npm run dev     # http://localhost:5174, necesita la API en el puerto 3000
npm run lint
npm run build
```

Usa la misma marca y los mismos componentes que la app: los colores salen de `src/index.css` y las piezas de `src/components/ui`. Todo dato pasa por la API; Supabase solo guarda la sesión.
