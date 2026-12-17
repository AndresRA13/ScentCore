# 🔥 Configuración de Firebase (Sin Storage)

He actualizado la aplicación para que **no necesite Firebase Storage**. Ahora las fotos de perfil se guardan directamente en la base de datos de Firestore como texto (Base64).

## 1. Habilitar Autenticación

Ve a **Authentication > Sign-in method** y activa:

- **Email/Password**.
- **Google**.

## 2. Reglas de Seguridad (Firestore)

Copia esto en **Firestore Database > Rules**. He eliminado la necesidad de reglas de Storage.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Reglas para las notas
    match /notes/{noteId} {
      allow create: if request.auth != null;
      allow read, update, delete: if request.auth != null && resource.data.userId == request.auth.uid;
    }

    // Reglas para los perfiles de usuario
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## 3. Límites de imagen

Como ahora guardamos la imagen en la base de datos (Firestore), hay un límite de **1MB** por documento. He configurado la app para que te avise si intentas subir una foto mayor a **800KB** para evitar errores.

---

### Beneficios de este cambio:

- ✅ **Totalmente Gratis**: No necesitas activar el plan de pago ni configurar Storage.
- ✅ **Más simple**: Menos servicios de Firebase que configurar.
- ✅ **Funcionamiento idéntico**: El usuario no notará la diferencia.
