import { cp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const app = fileURLToPath(new URL("../", import.meta.url));
const source = path.resolve(app, "../assets");
const output = path.join(app, "public/assets");
await mkdir(output, { recursive: true });
for (const folder of ["stride-logo", "shared/icons"]) {
  await cp(path.join(source, folder), path.join(output, folder), { recursive: true });
}
await cp(path.join(source, "shared/LICENSE-icons.txt"), path.join(output, "LICENSE-icons.txt"));
const screens = [];
for (const directory of (await readdir(path.join(source, "screens"))).sort()) {
  if (!/^\d{2}-/.test(directory) || directory.endsWith(".zip")) continue;
  const screen = JSON.parse(await readFile(path.join(source, "screens", directory, "assets-manifest.json"), "utf8"));
  const target = path.join(output, "screens", directory);
  await mkdir(target, { recursive: true });
  // Full screenshots stay outside the app. Only reviewed artwork-only reference regions may ship.
  const files = [screen.logo, screen.copy, ...(screen.icons ?? []), ...(screen.ui ?? []),
    ...(screen.images ?? []).filter(image => ["transparent-illustration", "production-reference-illustration"].includes(image.role)).map(image => image.file)];
  for (const file of new Set(files)) {
    const destination = path.join(target, file);
    await mkdir(path.dirname(destination), { recursive: true });
    await cp(path.join(source, "screens", directory, file), destination);
  }
  screens.push({ number: screen.number, id: screen.id, layout: screen.layout, basePath: `/assets/screens/${directory}`,
    logo: screen.logo, copy: screen.copy, icons: screen.icons, ui: screen.ui,
    illustrations: (screen.images ?? []).filter(image => ["transparent-illustration", "production-reference-illustration"].includes(image.role)).map(image => image.file) });
}
await writeFile(path.join(output, "screens.json"), JSON.stringify(screens, null, 2) + "\n");
console.log(`Synced production assets for ${screens.length} screens.`);
