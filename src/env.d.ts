/// <reference types="astro/client" />

declare module "*.wasm?module" {
  const mod: WebAssembly.Module;
  export default mod;
}

declare module "*.woff?inline" {
  const dataUri: string;
  export default dataUri;
}
