let CopyPlugin = require("copy-webpack-plugin");
let path = require("path");
let webpack = require("webpack");

class WatchRunPlugin {
  apply(compiler) {
    compiler.hooks.watchRun.tap("WatchRun", (comp) => {
      if (comp.modifiedFiles) {
        const changedFiles = Array.from(
          comp.modifiedFiles,
          (file) => `\n  ${file}`
        ).join("");
        console.log("===============================");
        console.log("FILES CHANGED:", changedFiles);
        console.log("===============================");
      }
    });
  }
}

module.exports = {
  plugins: [
    new CopyPlugin({
      patterns: [
        {
          context: path.resolve(__dirname, "assets"),
          from: "**/*",
        },
      ],
    }),
    new WatchRunPlugin(),
    new webpack.NormalModuleReplacementPlugin(/node:/, (resource) => {
      const mod = resource.request.replace(/^node:/, "");
      switch (mod) {
        case "zlib":
          resource.request = "zlib";
          break;
        default:
          throw new Error(`Not found ${mod}`);
      }
    }),
  ],
};
