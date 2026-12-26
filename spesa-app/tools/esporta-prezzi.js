// Scrive data/prezzi.json (quello che l'APK scarica) a partire dai dati dentro index.html.
// Uso: node spesa-app/tools/esporta-prezzi.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const dir = path.join(__dirname, "..");
const s = fs.readFileSync(path.join(dir, "index.html"), "utf8");
const tra = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error("manca " + a); return s.slice(i, j); };
const codice = tra("let DATE=", "// ricetta:") + tra("const FLYERS={", "const dm=") + ";out={version:1,date:DATE,prices:PRICES,flyers:FLYERS}";
const ctx = {}; vm.runInNewContext(codice, ctx);
fs.mkdirSync(path.join(dir, "data"), { recursive: true });
fs.writeFileSync(path.join(dir, "data", "prezzi.json"), JSON.stringify(ctx.out, null, 1) + "\n");
console.log("prezzi.json aggiornato al", ctx.out.date);
