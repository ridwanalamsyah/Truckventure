// The Worker Cloudflare runs: the Next.js site built by OpenNext, plus the database class.
// @ts-ignore: written by `opennextjs-cloudflare build`
import site from "../.open-next/worker.js";

export default { fetch: site.fetch };
export { TruckventureStore } from "./store";
