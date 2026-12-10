// Copies the full adhan sounds into the iOS app (main bundle), where AlarmKit
// looks for an alarm's sound, and adds the AlarmKit permission text. On
// Android it copies them into res/raw, where the alarm channels find them.
const { IOSConfig, withXcodeProject, withInfoPlist, withDangerousMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

module.exports = function withTazkeerAlarm(config, { sounds = [], usage, androidSounds = {} }) {
  config = withDangerousMod(config, [
    "android",
    (c) => {
      const root = c.modRequest.projectRoot;
      const raw = path.join(c.modRequest.platformProjectRoot, "app", "src", "main", "res", "raw");
      fs.mkdirSync(raw, { recursive: true });
      for (const [name, rel] of Object.entries(androidSounds)) {
        fs.copyFileSync(path.resolve(root, rel), path.join(raw, `${name}${path.extname(rel)}`));
      }
      return c;
    },
  ]);
  config = withInfoPlist(config, (c) => {
    if (usage) c.modResults.NSAlarmKitUsageDescription = usage;
    return c;
  });
  return withXcodeProject(config, (c) => {
    const root = c.modRequest.projectRoot;
    const name = c.modRequest.projectName;
    const dest = IOSConfig.Paths.getSourceRoot(root);
    for (const rel of sounds) {
      const file = path.basename(rel);
      fs.copyFileSync(path.resolve(root, rel), path.resolve(dest, file));
      if (!c.modResults.hasFile(`${name}/${file}`)) {
        c.modResults = IOSConfig.XcodeUtils.addResourceFileToGroup({ filepath: `${name}/${file}`, groupName: name, isBuildFile: true, project: c.modResults });
      }
    }
    return c;
  });
};
