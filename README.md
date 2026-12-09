# Stock Café

App web para el control de stock de la cafetería (productos e insumos, recetas y tandas).
Funciona en el navegador de Android y iPhone, y se puede añadir a la pantalla de inicio.

- Sin claves de Firebase → **modo prueba** (datos solo en ese teléfono).
- Con claves en `firebase-config.js` → **stock compartido en tiempo real** entre los teléfonos.

## Reglas de Firestore (copiar y pegar en Firebase → Firestore → Reglas)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /cafes/{cafeId} {
      allow read, write: if request.auth != null;
    }
    match /cafes/{cafeId}/{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página |
| `app.js` | Toda la lógica |
| `styles.css` | El diseño |
| `firebase-config.js` | **CONFIGURACIÓN**: acá van tus claves de Firebase |
| `sw.js`, `manifest.json`, iconos | Para que abra rápido, sin internet y desde la pantalla de inicio |
