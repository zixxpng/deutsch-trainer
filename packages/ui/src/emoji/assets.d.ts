// Vite turns an image import into its URL (a data: URL in the single-file build).
declare module "*.webp" {
  const url: string;
  export default url;
}
