# Provisión de fondos: presentación

Sitio de apoyo a la exposición de [provision-fondos](https://github.com/Adra642/provision-fondos): los procesos de solicitud y liquidación con su código, las tres partes del código que se revisan, las pruebas, la arquitectura y el proceso de vibe coding.

Publicado en https://adra642.github.io/provision-fondos-docs/

```sh
bun install
bun run dev       # en local
bun run extract   # recopia los fragmentos de código desde ../provision-fondos
bun run count-tests  # recuenta las pruebas (necesita su PostgreSQL local)
bun run build
```

Los fragmentos salen de un commit fijo (ver `scripts/extract.ts`) y cada uno enlaza a sus líneas en GitHub.

Hecho con Astro (`ClientRouter` para las transiciones) y Tailwind. Para trabajar con Claude Code, `.mcp.json` añade la documentación de Astro y `.claude/skills/frontend-design` recoge las reglas de diseño.
