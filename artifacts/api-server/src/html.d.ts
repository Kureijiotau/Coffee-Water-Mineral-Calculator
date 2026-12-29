// build.mjs bundles .html files as text (the lab tools in src/data/lab).
declare module "*.html" {
  const content: string;
  export default content;
}
