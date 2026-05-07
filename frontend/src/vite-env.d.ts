/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_PAYSTACK_PUBLIC_KEY: string
  readonly VITE_ADMIN_SLUG: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}
