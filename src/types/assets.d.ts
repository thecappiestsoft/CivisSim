/** Deklaracje importów zasobów obsługiwanych przez esbuild (CSS, fonty). */
declare module '*.css';
declare module '*.woff' {
  const url: string;
  export default url;
}
