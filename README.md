# WalletApp

WalletApp es un gestor personal de finanzas para registrar ingresos, gastos, cuentas y categorías. Esta primera etapa funciona completamente en el navegador y conserva los datos entre visitas.

## Tecnologías

- React 19 y JavaScript con módulos ES.
- Vite para desarrollo y compilación.
- React Router para navegar entre secciones.
- CSS propio, sin biblioteca de componentes.

Se mantiene JavaScript para continuar con la base Vite existente y limitar configuración adicional. Las entidades y operaciones están separadas por módulos para que la persistencia pueda cambiar más adelante.

## Instalación y uso

Requiere Node.js y npm.

```bash
npm install
npm run dev
```

Vite muestra en la terminal la dirección local para abrir la aplicación. Para generar la versión compilada, ejecutar `npm run build`; `npm run preview` permite verla localmente.

## Funcionalidades

- Resumen de saldo, ingresos, gastos, balance mensual, movimientos recientes y gráficos.
- Alta, edición, eliminación y filtros de movimientos por tipo, categoría, cuenta y fechas.
- Cuentas de banco, efectivo y billeteras digitales con saldo derivado de su saldo inicial y movimientos.
- Categorías de ingresos y gastos administrables por separado.
- Diseño adaptable a pantallas pequeñas y grandes, confirmación al eliminar y avisos de guardado.
- Modo claro y oscuro, con la preferencia recordada en el navegador.
- Conceptos recurrentes mensuales con historial de importes y variación porcentual.
- Registro explícito del movimiento real desde un concepto recurrente, sin generar movimientos automáticos.
- Copia del resumen del mes y los gastos por categoría, listo para pegar en WhatsApp.

La aplicación abre sin datos de ejemplo. Creá primero una cuenta y categorías para comenzar a registrar movimientos.

## Estructura

```text
src/
├── hooks/                 # Estado compartido de la billetera
├── services/              # Repositorios de persistencia
├── utils/                 # Formato de fecha e importes
├── App.jsx                # Rutas y composición de vistas
├── App.css                # Componentes visuales y responsive
└── index.css              # Estilos base
```

## Persistencia y dinero

Las páginas consumen `useWallet`, que obtiene y modifica datos mediante `walletRepository`. El adaptador actual, `src/services/localStorageRepository.js`, implementa operaciones asíncronas de colección y guarda transacciones, cuentas, categorías y conceptos recurrentes en claves versionadas de LocalStorage. El adaptador puede sustituirse por uno HTTP conservando el contrato que usa la interfaz.

Los importes se guardan como enteros en centavos para evitar errores de redondeo de punto flotante. La moneda principal es ARS. Las cuentas y sus movimientos pueden indicar ARS o USD; el resumen principal solo suma cuentas ARS y no convierte monedas.

Los datos permanecen en el almacenamiento local del navegador y no se sincronizan entre dispositivos. Borrar los datos del navegador también los elimina.

## Próximas etapas

La evolución prevista es reemplazar el adaptador local por una API REST, incorporar un backend y PostgreSQL local, y luego migrar la base y desplegar frontend y backend en la nube. La autenticación y los servicios de backend quedan fuera de esta versión.
