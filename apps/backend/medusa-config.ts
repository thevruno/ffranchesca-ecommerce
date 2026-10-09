import { loadEnv, defineConfig } from "@medusajs/framework/utils"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

// Plugin legacy de Mercado Pago (Checkout API + Brick) desregistrado: se usa
// el provider propio Checkout Pro (redirect). Ver src/modules/mercadopago-checkout-pro.
const plugins: any[] = []

const paymentProviders: any[] = [
  {
    resolve: "./src/modules/payment-bank",
    id: "bank-transfer",
  },
  {
    resolve: "./src/modules/payment-pending",
    id: "pending-payment",
  },
  {
    resolve: "./src/modules/payment-pickup",
    id: "manual-pickup",
  },
]

if (process.env.MERCADOPAGO_ACCESS_TOKEN) {
  paymentProviders.push({
    resolve: "./src/modules/mercadopago-checkout-pro",
    id: "checkout-pro",
    options: {
      accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN,
      returnBaseUrl: process.env.MP_RETURN_BASE_URL,
    },
  })
}

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl: process.env.REDIS_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    },
  },
  plugins,
  modules: [
    {
      resolve: "./src/modules/cms",
    },
    {
      resolve: "@medusajs/medusa/event-bus-redis",
      options: {
        redisUrl: process.env.REDIS_URL,
      },
    },
    {
      resolve: "@medusajs/medusa/cache-redis",
      options: {
        redisUrl: process.env.REDIS_URL,
      },
    },
    {
      resolve: "@medusajs/medusa/payment",
      options: {
        providers: paymentProviders,
      },
    },
    {
      resolve: "@medusajs/medusa/notification",
      options: {
        providers: [
          {
            resolve: "./src/modules/notification-resend",
            id: "resend",
            options: {
              apiKey: process.env.RESEND_API_KEY,
              channels: ["email"],
            },
          },
        ],
      },
    },
    {
      resolve: "@medusajs/medusa/fulfillment",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/fulfillment-manual",
            id: "manual",
          },
          {
            resolve: "./src/modules/correo-argentino",
            id: "correo-argentino",
            options: {
              userToken: process.env.CORREO_ARGENTINO_USER_TOKEN,
              passwordToken: process.env.CORREO_ARGENTINO_PASSWORD_TOKEN,
              email: process.env.CORREO_ARGENTINO_EMAIL,
              password: process.env.CORREO_ARGENTINO_PASSWORD,
              postalCodeOrigin: process.env.CORREO_ARGENTINO_POSTAL_CODE_ORIGIN,
              environment: process.env.CORREO_ARGENTINO_ENV || "TEST",
              mock: process.env.CORREO_ARGENTINO_MOCK === "true",
            },
          },
        ],
      },
    },
  ],
})
