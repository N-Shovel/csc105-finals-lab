/* Loads the site's plain scripts in node and returns CSC. */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
module.exports = files => {
  const win = {};
  const ctx = vm.createContext({ window: win, console, Math, setInterval, clearInterval });
  for (const f of ["js/core.js", ...files]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), ctx, { filename: f });
    ctx.CSC = win.CSC;
  }
  return win.CSC;
};
