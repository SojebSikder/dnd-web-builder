// tsc emits dist/<entry>/index.d.ts; the "./editor" and "./runtime" exports expect dist/<entry>.d.ts
// next to dist/<entry>.js.
import { existsSync, writeFileSync } from "node:fs";

for (const entry of ["editor", "runtime"]) {
  if (!existsSync(`dist/${entry}/index.d.ts`)) {
    console.error(`postbuild: dist/${entry}/index.d.ts is missing (did tsc run?)`);
    process.exit(1);
  }
  writeFileSync(`dist/${entry}.d.ts`, `export * from "./${entry}/index";\n`);
  console.log(`postbuild: wrote dist/${entry}.d.ts`);
}
