import routeMeta from "./routeMeta";

/** One source for each public page's title and description: the prerendered head and the page's own Helmet must match. */
export const metaFor = (route: string) => {
  const meta = routeMeta.find((m) => m.route === route);
  if (!meta) throw new Error(`No route metadata for ${route}`);
  return meta;
};
