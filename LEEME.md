# Vuelta a Tinjacá 2026 · Resultados y diplomas

Aplicación web responsiva para consultar los resultados de los 105 deportistas y abrir el diploma correspondiente a cada uno.

## Cómo abrirla

1. Abre `index.html` con doble clic. La app funciona sin conexión y no necesita instalación.
2. Si tu navegador bloquea los enlaces a los PDF o la descarga de imágenes al abrir archivos locales, puedes servir la carpeta con Python:

```powershell
cd app
python -m http.server 8000
```

Luego abre `http://localhost:8000` en el navegador.

> Conserva la carpeta completa `app` al mover o compartir la aplicación: `index.html` carga los estilos, los datos, las imágenes de los diplomas y los PDF de `fuentes/` desde rutas relativas.

## Qué incluye

- Los **105 resultados** de la clasificación por categorías.
- **8 categorías**: DAMAS, ELITE, JUVENIL (13 a 17), MASTER A (30 a 39), MASTER B (40 a 49), MASTER C (50 a 59), MASTER D +60 y TRAVESIA.
- Búsqueda por nombre, placa, ciudad o categoría, sin distinguir mayúsculas ni tildes.
- Filtros por categoría y ciudad, filtro «Solo podios» (top 3 de cada categoría) y cuatro órdenes de clasificación.
- Lista de resultados sin galería general de diplomas; cada diploma se abre individualmente desde la ficha de su deportista.
- Ficha de cada deportista con el diploma original de su página del PDF, posición general, posición por categoría, posición y tiempo de P. Control, tiempo final, diferencia y ciudad.
- Descarga del diploma en imagen y enlace a la página de resultados en `ETAPA POR CATEGORIAS.pdf`.

## Origen de los datos

- `fuentes/ETAPA POR CATEGORIAS.pdf` (3 páginas): puesto por categoría, placa, nombre, ciudad, tiempo de P. Control, tiempo final y diferencia.
- `fuentes/DIPLOMAS.pdf` (105 páginas): nombre, placa, categoría, posición general global y posición de P. Control de cada deportista. Cada página se muestra como imagen en la app.

Los 105 resultados y los 105 diplomas están emparejados por número de placa. Los nombres, tiempos, posiciones, ciudades y categorías se conservan tal como aparecen en los PDF. Cuando el PDF no registra un dato (por ejemplo, una ciudad en blanco o la posición de P. Control marcada como `/-1`), la app muestra «Sin registro».

La posición general y la posición de P. Control se toman del diploma, que puede usar como denominador solo a los deportistas con registro de P. Control (por ejemplo, 4 / 9 para una corredora de DAMAS).

## Estructura

```text
app/
├── index.html
├── styles.css
├── app.js
├── data/
│   ├── athletes.js
│   └── athletes.json
├── assets/
│   ├── diplomas/        # 105 páginas de DIPLOMAS.pdf en WebP
│   └── images/
└── fuentes/             # copias de los dos PDF originales
```
