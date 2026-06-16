import fs from "fs";
import path from "path";

try {
  const filePath = path.join(process.cwd(), "node_modules/whatsapp-rust-bridge/package.json");
  if (fs.existsSync(filePath)) {
    const pkg = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    if (pkg.exports && pkg.exports["."]) {
      let changed = false;
      if (!pkg.exports["."].require) {
        pkg.exports["."].require = "./dist/index.js";
        changed = true;
      }
      if (!pkg.exports["."].default) {
        pkg.exports["."].default = "./dist/index.js";
        changed = true;
      }
      if (changed) {
        fs.writeFileSync(filePath, JSON.stringify(pkg, null, 4), "utf-8");
        console.log("Successfully patched whatsapp-rust-bridge package.json exports to support CJS/default resolution!");
      } else {
        console.log("whatsapp-rust-bridge exports are already fully patched.");
      }
    }
  } else {
    console.log("whatsapp-rust-bridge directory not found. Skipping patch.");
  }
} catch (error) {
  console.error("Error patching whatsapp-rust-bridge package.json:", error);
}
